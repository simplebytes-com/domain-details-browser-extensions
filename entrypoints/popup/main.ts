import './style.css';
import { recordReferral, sharesReferrals, setShareReferrals } from '../../lib/referrals';
import { getEdgeToken, lookupDomain, searchMarketplaces } from '../../lib/api';
import {
  isAnalyticsEnabled,
  isAnalyticsConsentCompleted,
  setAnalyticsEnabled,
  trackEvent,
} from '../../lib/analytics';
import {
  contextFromManualInput,
  extractDomainContext,
  type PageMetadata,
} from '../../lib/domain';
import { clearHistory, diffSnapshots, getHistory, saveHistorySnapshot } from '../../lib/history';
import { buildSiteUrl } from '../../lib/links';
import type {
  DomainContext,
  HistorySnapshot,
  LookupResponse,
  MarketplaceListing,
} from '../../lib/types';
import { storage } from 'wxt/utils/storage';

const pendingContextItem = storage.defineItem<DomainContext | null>('session:pending-domain-context', {
  fallback: null,
});

// Enable only after the API and public privacy disclosures are live.
const referralsAvailable = import.meta.env.WXT_PUBLIC_ENABLE_REFERRALS === 'true';
const elements = {
  app: required<HTMLElement>('extension-app'),
  onboarding: required<HTMLElement>('analytics-onboarding'),
  onboardingAnalytics: required<HTMLInputElement>('onboarding-analytics-enabled'),
  onboardingContinue: required<HTMLButtonElement>('onboarding-continue'),
  detectedDomain: required<HTMLElement>('detected-domain'),
  sourceBadge: required<HTMLElement>('source-badge'),
  methodBadge: required<HTMLElement>('method-badge'),
  form: required<HTMLFormElement>('lookup-form'),
  input: required<HTMLInputElement>('domain-input'),
  lookupButton: required<HTMLButtonElement>('lookup-button'),
  error: required<HTMLElement>('domain-error'),
  overviewLoading: required<HTMLElement>('overview-loading'),
  overview: required<HTMLElement>('overview-content'),
  marketplaceIntro: required<HTMLElement>('marketplace-intro'),
  marketplaceButton: required<HTMLButtonElement>('marketplace-button'),
  marketplaceLoading: required<HTMLElement>('marketplace-loading'),
  marketplace: required<HTMLElement>('marketplace-content'),
  history: required<HTMLElement>('history-content'),
  clearHistory: required<HTMLButtonElement>('clear-history'),
  raw: required<HTMLElement>('raw-content'),
  moreInfo: required<HTMLButtonElement>('more-info'),
  monitor: required<HTMLButtonElement>('monitor-domain'),
  referrals: required<HTMLInputElement>('share-referrals'),
  analytics: required<HTMLInputElement>('analytics-enabled'),
};

let currentContext: DomainContext | null = null;
let currentLookup: LookupResponse | null = null;
let lookupController: AbortController | null = null;
let marketplaceController: AbortController | null = null;
let lookupGeneration = 0;
let marketplaceGeneration = 0;

function required<T extends HTMLElement>(id: string): T {
  const element = document.getElementById(id);
  if (!element) throw new Error(`Missing #${id}`);
  return element as T;
}

function clear(element: HTMLElement): void {
  element.replaceChildren();
}

function create<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  text?: string,
  className?: string,
): HTMLElementTagNameMap[K] {
  const element = document.createElement(tag);
  if (text !== undefined) element.textContent = text;
  if (className) element.className = className;
  return element;
}

function displayValue(value: unknown): string {
  if (Array.isArray(value)) return value.map(displayValue).filter(Boolean).join(', ');
  if (value && typeof value === 'object') {
    return Object.entries(value as Record<string, unknown>)
      .filter(([, item]) => item != null && item !== '')
      .map(([key, item]) => `${key}: ${displayValue(item)}`)
      .join(' · ');
  }
  return value == null || value === '' ? 'Not available' : String(value).replace(/<br\s*\/?>/gi, ' · ');
}

function showError(message: string): void {
  elements.error.textContent = message;
  elements.error.hidden = false;
}

function hideError(): void {
  elements.error.hidden = true;
  elements.error.textContent = '';
}

function setContext(context: DomainContext): void {
  currentContext = context;
  elements.detectedDomain.textContent = context.domain;
  elements.input.value = context.domain;
  elements.sourceBadge.textContent = context.sourceLabel;
  elements.sourceBadge.hidden = false;
  elements.moreInfo.disabled = false;
  elements.monitor.disabled = false;
}

async function readPageMetadata(tabId: number): Promise<PageMetadata | undefined> {
  try {
    const results = await browser.scripting.executeScript({
      target: { tabId },
      func: () => ({
        canonicalUrl: document.querySelector<HTMLLinkElement>('link[rel="canonical"]')?.href,
        ogUrl: document.querySelector<HTMLMetaElement>('meta[property="og:url"]')?.content,
        title: document.title,
        heading: document.querySelector('h1')?.textContent?.trim(),
      }),
    });
    return results[0]?.result as PageMetadata | undefined;
  } catch {
    return undefined;
  }
}

async function detectContext(): Promise<DomainContext | null> {
  const pending = await pendingContextItem.getValue();
  if (pending) {
    await pendingContextItem.setValue(null);
    return pending;
  }
  const [tab] = await browser.tabs.query({ active: true, currentWindow: true });
  if (!tab?.url) return null;
  const fromUrl = extractDomainContext(tab.url);
  if (fromUrl) return fromUrl;
  if (tab.id == null) return null;
  const metadata = await readPageMetadata(tab.id);
  return extractDomainContext(tab.url, metadata);
}

function renderOverview(response: LookupResponse): void {
  clear(elements.overview);
  elements.overviewLoading.hidden = true;
  elements.methodBadge.textContent = response.method;
  elements.methodBadge.hidden = response.method === 'UNKNOWN';

  if (response.available) {
    const card = create('div', undefined, 'availability-card available');
    card.append(create('strong', `${response.domain} may be available`));
    card.append(create('p', response.message ?? 'No current registration record was found.'));
    elements.overview.append(card);
  }

  const list = create('dl', undefined, 'data-list');
  const usefulFields = response.fields.filter(
    (field) => !['Data Sources', 'Registrar Details', 'Registrant Details'].includes(field.key),
  );
  for (const field of usefulFields) {
    const value = displayValue(field.value);
    if (value === 'Not available') continue;
    const row = create('div', undefined, 'data-row');
    row.append(create('dt', field.key), create('dd', value));
    list.append(row);
  }
  if (list.childElementCount === 0 && !response.available) {
    elements.overview.append(create('p', response.message ?? 'No registration details were returned.', 'empty-copy'));
  } else {
    elements.overview.append(list);
  }
  elements.raw.textContent = response.rawData || JSON.stringify(response, null, 2);
}

async function performLookup(context: DomainContext): Promise<void> {
  lookupController?.abort();
  const controller = new AbortController();
  lookupController = controller;
  const generation = ++lookupGeneration;
  const isCurrent = () => generation === lookupGeneration && !controller.signal.aborted;
  marketplaceController?.abort();
  marketplaceGeneration += 1;
  setContext(context);
  hideError();
  currentLookup = null;
  elements.raw.textContent = 'Looking up registration data…';
  elements.methodBadge.textContent = '';
  elements.methodBadge.hidden = true;
  clear(elements.history);
  elements.clearHistory.hidden = true;
  elements.overviewLoading.hidden = false;
  clear(elements.overview);
  elements.lookupButton.disabled = true;
  elements.lookupButton.textContent = 'Looking up…';
  elements.marketplaceIntro.hidden = false;
  elements.marketplaceLoading.hidden = true;
  clear(elements.marketplace);

  // Read only the existing local summary while the fresh request runs.
  void getHistory(context.domain).then(([last]) => {
    if (!last || !isCurrent() || elements.overviewLoading.hidden) return;
    const previous = create('div', undefined, 'history-card');
    previous.append(create('strong', 'Last saved · ' + new Date(last.lookedUpAt).toLocaleString()));
    for (const [name, value] of Object.entries(last.summary)) {
      previous.append(create('p', name + ': ' + displayValue(value), 'history-note'));
    }
    elements.overview.append(previous);
  }).catch(() => {});
  const startedAt = performance.now();
  try {
    const response = await lookupDomain(context.domain, controller.signal);
    if (!isCurrent()) return;
    currentLookup = response;
    renderOverview(response);
    try {
      await saveHistorySnapshot(response);
      if (!isCurrent()) return;
      await renderHistory();
    } catch {
      if (!isCurrent()) return;
      // Local storage is optional: never replace a successful registration
      // response with a lookup failure when saving/reading history fails.
      clear(elements.history);
      elements.clearHistory.hidden = true;
      elements.history.append(create('p', 'Lookup succeeded, but local history could not be updated.', 'empty-copy'));
    }
    if (!isCurrent()) return;
    void trackEvent('domain_lookup_completed', {
      method: response.method,
      available: response.available ?? false,
      domain_source: context.source,
      duration_ms: Math.round(performance.now() - startedAt),
    });
  } catch (error) {
    if (!isCurrent()) return;
    if (error instanceof DOMException && error.name === 'AbortError') return;
    const message = error instanceof Error ? error.message : 'Lookup failed';
    elements.raw.textContent = `No lookup data: ${message}`;
    elements.overviewLoading.hidden = true;
    elements.overview.append(create('p', message, 'error-card'));
    void trackEvent('domain_lookup_failed', {
      domain_source: context.source,
      error_kind: error instanceof Error ? error.name : 'unknown',
    });
  } finally {
    if (!isCurrent()) return;
    elements.lookupButton.disabled = false;
    elements.lookupButton.textContent = 'Lookup';
  }
}

function listingPrice(listing: MarketplaceListing): string | null {
  if (listing.price == null) return null;
  try {
    return new Intl.NumberFormat(undefined, {
      style: 'currency',
      currency: listing.currency ?? 'USD',
      maximumFractionDigits: 0,
    }).format(listing.price);
  } catch {
    return `${listing.price} ${listing.currency ?? 'USD'}`;
  }
}

async function performMarketplaceSearch(): Promise<void> {
  if (!currentContext) return;
  marketplaceController?.abort();
  const context = currentContext;
  const controller = new AbortController();
  marketplaceController = controller;
  const generation = ++marketplaceGeneration;
  const isCurrent = () => generation === marketplaceGeneration &&
    currentContext?.domain === context.domain && !controller.signal.aborted;
  elements.marketplaceIntro.hidden = true;
  elements.marketplaceLoading.hidden = false;
  clear(elements.marketplace);
  const startedAt = performance.now();

  try {
    const response = await searchMarketplaces(context.domain, controller.signal);
    if (!isCurrent()) return;
    elements.marketplaceLoading.hidden = true;
    const found = response.listings.filter((listing) => listing.found);
    const unknown = response.listings.filter(listing => listing.outcome === 'unknown');
    const negatives = response.listings.filter(listing => listing.outcome === 'not_listed');
    const summary = create(
      'p',
      found.length > 0
        ? `Found on ${found.length} marketplace${found.length === 1 ? '' : 's'}.`
        : unknown.length || !negatives.length
          ? 'Listing status incomplete. Try again later.'
          : `No listing found across ${negatives.length} checked marketplaces.`,
      found.length > 0 ? 'marketplace-summary found' : 'marketplace-summary',
    );
    elements.marketplace.append(summary);
    const sale = response.directSale;
    if (sale) {
      const label = sale.status === 'advertised'
      ? ['Unverified DNS sale ad', ...sale.prices.map(p => `${p.currency} ${p.amount}`)].join(' · ')
      : sale.status === 'no_signal' ? 'No DNS sale ad seen' : 'DNS sale check unavailable';
      elements.marketplace.append(create('p', `RFC 10023 · ${label}`, 'history-note'));
    }
    if (response.checkedAt) {
      elements.marketplace.append(create('p', 'Checked ' + new Date(response.checkedAt).toLocaleString(), 'history-note'));
    }
    if (unknown.length) {
      elements.marketplace.append(create('p', 'Could not verify ' + unknown.map(row => row.marketplace).join(', '), 'history-note'));
    }

    const list = create('div', undefined, 'listing-list');
    for (const listing of response.listings) {
      const row = create('div', undefined, `listing-row ${listing.found ? 'found' : ''}`);
      const copy = create('div');
      copy.append(create('strong', listing.marketplace));
      copy.append(create('span', listing.found ? listing.status ?? 'Listed' : listing.outcome === 'not_listed' ? 'Not listed' : 'Unverified'));
      row.append(copy);
      const price = listingPrice(listing);
      if (price) row.append(create('strong', price, 'listing-price'));
      if (listing.url) {
        const link = create('a', 'View listing', 'listing-link');
        link.href = listing.url;
        link.target = '_blank';
        link.rel = 'noopener noreferrer';
        const report = async () => {
          if (referralsAvailable && elements.referrals.checked && await firefoxAnalyticsPermissionGranted()) {
            await recordReferral(context.domain, listing.marketplace);
          }
        };
        link.addEventListener('click', () => void report());
        link.addEventListener('auxclick', (event) => { if (event.button === 1) void report(); });
        row.append(link);
      }
      list.append(row);
    }
    elements.marketplace.append(list);

    const fullSearch = create('button', 'Open full marketplace results', 'secondary-action');
    fullSearch.type = 'button';
    fullSearch.addEventListener('click', () => {
      void browser.tabs.create({
        url: buildSiteUrl('marketplace', context.domain, 'popup_marketplace_results'),
      });
    });
    elements.marketplace.append(fullSearch);
    void trackEvent('marketplace_search_completed', {
      marketplaces_checked: response.checked.length,
      marketplaces_found: found.length,
      domain_source: context.source,
      duration_ms: Math.round(performance.now() - startedAt),
    });
  } catch (error) {
    if (!isCurrent()) return;
    if (error instanceof DOMException && error.name === 'AbortError') return;
    elements.marketplaceLoading.hidden = true;
    elements.marketplace.append(
      create('p', error instanceof Error ? error.message : 'Marketplace search failed', 'error-card'),
    );
    void trackEvent('marketplace_search_failed', {
      error_kind: error instanceof Error ? error.name : 'unknown',
    });
  }
}

function valueText(value: string | string[] | undefined): string {
  return value === undefined ? 'Not recorded' : Array.isArray(value) ? value.join(', ') : value;
}

function renderSnapshot(snapshot: HistorySnapshot, previous?: HistorySnapshot): HTMLElement {
  const card = create('article', undefined, 'history-card');
  const header = create('div', undefined, 'history-card-header');
  header.append(
    create('strong', new Date(snapshot.lookedUpAt).toLocaleString()),
    create('span', snapshot.method, 'history-method'),
  );
  card.append(header);
  const changes = diffSnapshots(snapshot, previous);
  if (!previous) {
    card.append(create('p', 'First snapshot recorded on this device.', 'history-note'));
  } else if (changes.length === 0) {
    card.append(create('p', 'No changes from the previous snapshot.', 'history-note'));
  } else {
    const list = create('ul', undefined, 'change-list');
    for (const change of changes) {
      const item = create('li');
      item.append(create('strong', change.key));
      item.append(create('span', `${valueText(change.before)} → ${valueText(change.after)}`));
      list.append(item);
    }
    card.append(list);
  }
  return card;
}

async function renderHistory(): Promise<void> {
  if (!currentContext) return;
  const generation = lookupGeneration;
  const snapshots = await getHistory(currentContext.domain);
  if (generation !== lookupGeneration) return;
  clear(elements.history);
  elements.clearHistory.hidden = snapshots.length === 0;
  if (snapshots.length === 0) {
    elements.history.append(
      create('p', 'No snapshots yet. Each successful lookup records a local snapshot.', 'empty-copy'),
    );
    return;
  }
  snapshots.forEach((snapshot, index) => {
    elements.history.append(renderSnapshot(snapshot, snapshots[index + 1]));
  });
}

function activateTab(name: string): void {
  document.querySelectorAll<HTMLButtonElement>('.tab').forEach((tab) => {
    tab.classList.toggle('active', tab.dataset.tab === name);
  });
  document.querySelectorAll<HTMLElement>('.panel').forEach((panel) => {
    const active = panel.id === `panel-${name}`;
    panel.classList.toggle('active', active);
    panel.hidden = !active;
  });
  if (name === 'history') {
    void renderHistory();
    void trackEvent('history_viewed');
  }
}

async function requestFirefoxAnalyticsConsent(): Promise<boolean> {
  if (import.meta.env.BROWSER !== 'firefox') return true;
  try {
    const request = browser.permissions.request as unknown as (
      permissions: { data_collection: string[] },
    ) => Promise<boolean>;
    return await request({ data_collection: ['technicalAndInteraction'] });
  } catch {
    return false;
  }
}

async function firefoxAnalyticsPermissionGranted(): Promise<boolean> {
  if (import.meta.env.BROWSER !== 'firefox') return true;
  try {
    const getAll = browser.permissions.getAll as unknown as () => Promise<{ data_collection?: string[] }>;
    const permissions = await getAll();
    return permissions.data_collection?.includes('technicalAndInteraction') ?? false;
  } catch {
    return false;
  }
}

async function completeOnboarding(): Promise<void> {
  elements.onboardingContinue.disabled = true;
  let enabled = elements.onboardingAnalytics.checked;
  if (enabled && !(await requestFirefoxAnalyticsConsent())) enabled = false;
  await setAnalyticsEnabled(enabled, true);
  if (enabled) await trackEvent('extension_installed', { reason: 'first_run_consent' });
  elements.analytics.checked = enabled;
  elements.onboarding.hidden = true;
  elements.app.hidden = false;
  await startExtension();
}

function bindEvents(): void {
  elements.onboardingContinue.addEventListener('click', () => void completeOnboarding());
  elements.form.addEventListener('submit', (event) => {
    event.preventDefault();
    const context = contextFromManualInput(elements.input.value);
    if (!context) {
      showError('Enter a valid domain such as example.com.');
      return;
    }
    void performLookup(context);
  });

  document.querySelectorAll<HTMLButtonElement>('.tab').forEach((tab) => {
    tab.addEventListener('click', () => activateTab(tab.dataset.tab ?? 'overview'));
  });
  elements.marketplaceButton.addEventListener('click', () => void performMarketplaceSearch());
  elements.clearHistory.addEventListener('click', async () => {
    if (!currentContext) return;
    await clearHistory(currentContext.domain);
    await renderHistory();
  });
  elements.moreInfo.addEventListener('click', () => {
    if (!currentContext) return;
    void trackEvent('more_info_clicked', { destination: 'results' });
    void browser.tabs.create({ url: buildSiteUrl('results', currentContext.domain, 'popup_more_info') });
  });
  elements.monitor.addEventListener('click', () => {
    if (!currentContext) return;
    void trackEvent('more_info_clicked', { destination: 'monitoring' });
    void browser.tabs.create({ url: buildSiteUrl('monitoring', currentContext.domain, 'popup_monitoring') });
  });
  if (referralsAvailable) elements.referrals.addEventListener('change', async () => {
    const enabled = elements.referrals.checked && await requestFirefoxAnalyticsConsent();
    await setShareReferrals(enabled);
    elements.referrals.checked = enabled;
  });
  elements.analytics.addEventListener('change', async () => {
    const requested = elements.analytics.checked;
    if (requested && !(await requestFirefoxAnalyticsConsent())) {
      elements.analytics.checked = false;
      showError('Anonymous usage sharing was not enabled.');
      return;
    }
    await setAnalyticsEnabled(requested);
  });
}

async function initialize(): Promise<void> {
  bindEvents();
  const consentCompleted = await isAnalyticsConsentCompleted();
  if (!consentCompleted) {
    elements.app.hidden = true;
    elements.onboarding.hidden = false;
    elements.onboardingAnalytics.checked = import.meta.env.BROWSER === 'firefox'
      ? await firefoxAnalyticsPermissionGranted()
      : true;
    return;
  }
  await startExtension();
}

async function startExtension(): Promise<void> {
  elements.analytics.checked = await isAnalyticsEnabled();
  if (referralsAvailable) {
    elements.referrals.checked = Boolean(await sharesReferrals()) && await firefoxAnalyticsPermissionGranted();
    elements.referrals.closest('label')!.hidden = false;
  }
  elements.moreInfo.disabled = true;
  elements.monitor.disabled = true;
  void trackEvent('popup_opened');
  // Warm the gateway edge token in the background; failures are silent by design.
  void getEdgeToken();

  const context = await detectContext();
  if (!context) {
    elements.detectedDomain.textContent = 'Enter a domain';
    elements.overviewLoading.hidden = true;
    elements.input.focus();
    return;
  }
  setContext(context);
  void trackEvent('domain_detected', {
    domain_source: context.source,
  });
  await performLookup(context);
}

void initialize();
