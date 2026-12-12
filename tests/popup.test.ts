import { fakeBrowser } from 'wxt/testing';
import { readFileSync } from 'node:fs';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { LookupResponse, MarketplaceResponse } from '../lib/types';

const mocks = vi.hoisted(() => ({
  history: vi.fn(), saveHistory: vi.fn(), lookup: vi.fn(), marketplace: vi.fn(), track: vi.fn(), tabs: vi.fn(),
}));
vi.mock('../lib/api', () => ({
  lookupDomain: mocks.lookup, searchMarketplaces: mocks.marketplace, getEdgeToken: vi.fn(),
}));
vi.mock('../lib/analytics', () => ({
  isAnalyticsEnabled: async () => false, isAnalyticsConsentCompleted: async () => true,
  setAnalyticsEnabled: vi.fn(), trackEvent: mocks.track,
}));
vi.mock('../lib/history', () => ({
  clearHistory: vi.fn(), diffSnapshots: () => [], getHistory: mocks.history, saveHistorySnapshot: mocks.saveHistory,
}));
vi.mock('wxt/utils/storage', () => ({
  storage: { defineItem: () => ({ getValue: async () => null, setValue: vi.fn() }) },
}));

function deferred<T>() {
  let resolve!: (value: T) => void;
  let reject!: (reason: Error) => void;
  const promise = new Promise<T>((res, rej) => { resolve = res; reject = rej; });
  return { promise, resolve, reject };
}
const registration = (domain: string): LookupResponse => ({
  domain, method: 'RDAP', fields: [], rawData: `SYNTHETIC RAW ${domain}`, lookedUpAt: '2026-12-01T00:00:00Z',
});
const listings = (name: string): MarketplaceResponse => ({
  checked: [name], listings: [{ marketplace: name, found: true, price: 1234, currency: 'USD' }], raw: {},
});
const element = (id: string) => document.getElementById(id)!;
function lookup(domain: string) {
  (element('domain-input') as HTMLInputElement).value = domain;
  element('lookup-form').dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
}
const search = () => element('marketplace-button').click();
const flush = async () => { for (let i = 0; i < 20; i++) await Promise.resolve(); };

beforeEach(async () => {
  vi.resetModules();
  vi.clearAllMocks();
  mocks.lookup.mockReset().mockImplementation(async (domain: string) => registration(domain));
  mocks.marketplace.mockReset();
  mocks.history.mockReset().mockResolvedValue([]);
  mocks.saveHistory.mockReset().mockResolvedValue(undefined);
  vi.stubGlobal('fetch', vi.fn(() => { throw new Error('Unexpected network request'); }));
  fakeBrowser.reset();
  vi.spyOn(fakeBrowser.tabs, 'query').mockResolvedValue([]);
  vi.spyOn(fakeBrowser.tabs, 'create').mockImplementation(mocks.tabs);
  document.documentElement.innerHTML = readFileSync('entrypoints/popup/index.html', 'utf8');
  await import('../entrypoints/popup/main');
  await flush();
  lookup('example.com');
  await flush();
});

afterEach(() => { vi.restoreAllMocks(); vi.unstubAllGlobals(); });

describe('popup request ownership', () => {
  it.each(['save', 'read'] as const)('preserves successful results after a local history %s failure', async (step) => {
    mocks.track.mockClear();
    if (step === 'save') mocks.saveHistory.mockRejectedValueOnce(new Error('Synthetic storage quota failure'));
    else mocks.history.mockResolvedValueOnce([]).mockRejectedValueOnce(new Error('Synthetic history read failure'));
    lookup('example.org');
    await flush();
    expect(element('raw-content').textContent).toBe('SYNTHETIC RAW example.org');
    expect(element('method-badge').textContent).toBe('RDAP');
    expect(element('method-badge').hidden).toBe(false);
    expect(element('overview-content').textContent).not.toContain('failure');
    expect(element('history-content').textContent).toBe('Lookup succeeded, but local history could not be updated.');
    expect((element('lookup-button') as HTMLButtonElement).disabled).toBe(false);
    expect(mocks.track.mock.calls.filter(([name]) => name === 'domain_lookup_completed')).toHaveLength(1);
    expect(mocks.track.mock.calls.filter(([name]) => name === 'domain_lookup_failed')).toHaveLength(0);
  });
  it.each(['success', 'failure'] as const)('ignores stale marketplace %s after context change', async (outcome) => {
    const old = deferred<MarketplaceResponse>();
    const fresh = deferred<MarketplaceResponse>();
    mocks.marketplace.mockReturnValueOnce(old.promise).mockReturnValueOnce(fresh.promise);
    search();
    const signal = mocks.marketplace.mock.calls[0]![1] as AbortSignal;
    lookup('example.org');
    expect(signal.aborted).toBe(true);
    await flush();
    search();
    if (outcome === 'success') old.resolve(listings('stale-market'));
    else old.reject(new Error('stale error'));
    await flush();
    expect(element('detected-domain').textContent).toBe('example.org');
    expect(element('marketplace-content').textContent).toBe('');
    expect(element('marketplace-loading').hidden).toBe(false);
    fresh.resolve(listings('fresh-market'));
    await flush();
    expect(element('marketplace-content').textContent).toContain('fresh-market');
    expect(mocks.track.mock.calls.filter(([name]) => name.startsWith('marketplace_search_'))).toHaveLength(1);
  });

  it('rejects older searches for the same domain and binds links to their rendered response', async () => {
    const old = deferred<MarketplaceResponse>();
    mocks.marketplace.mockReturnValueOnce(old.promise).mockResolvedValueOnce(listings('latest'));
    search();
    search();
    await flush();
    const resultsButton = element('marketplace-content').querySelector('button')!;
    old.resolve(listings('stale'));
    await flush();
    expect(element('marketplace-content').textContent).not.toContain('stale');
    lookup('example.org');
    resultsButton.click(); // Even a retained callback belongs to the domain it rendered.
    expect(new URL(mocks.tabs.mock.calls[0]![0].url).searchParams.get('domain')).toBe('example.com');
    await flush();
  });

  it('clears raw data and method during a new lookup and keeps an explicit failure state', async () => {
    expect(element('raw-content').textContent).toBe('SYNTHETIC RAW example.com');
    expect(element('method-badge').hidden).toBe(false);
    const pending = deferred<LookupResponse>();
    mocks.lookup.mockReturnValueOnce(pending.promise);
    lookup('example.org');
    expect(element('raw-content').textContent).toBe('Looking up registration data…');
    expect(element('method-badge').hidden).toBe(true);
    expect(element('method-badge').textContent).toBe('');
    pending.reject(new Error('Synthetic lookup failure'));
    await flush();
    expect(element('raw-content').textContent).toBe('No lookup data: Synthetic lookup failure');
    expect(element('method-badge').hidden).toBe(true);
    expect(element('overview-content').textContent).toBe('Synthetic lookup failure');
  });

  it.each(['success', 'failure'] as const)('ignores stale registration %s while the new lookup is pending', async (outcome) => {
    const old = deferred<LookupResponse>();
    const fresh = deferred<LookupResponse>();
    mocks.lookup.mockReturnValueOnce(old.promise).mockReturnValueOnce(fresh.promise);
    lookup('example.net');
    lookup('example.org');
    if (outcome === 'success') old.resolve(registration('example.net'));
    else old.reject(new Error('stale lookup failure'));
    await flush();
    expect(element('raw-content').textContent).toBe('Looking up registration data…');
    expect((element('lookup-button') as HTMLButtonElement).disabled).toBe(true);
    expect(element('overview-content').textContent).toBe('');
    fresh.resolve(registration('example.org'));
    await flush();
    expect(element('raw-content').textContent).toBe('SYNTHETIC RAW example.org');
    expect((element('lookup-button') as HTMLButtonElement).disabled).toBe(false);
  });

  it('ignores a delayed history read after another lookup changes context', async () => {
    const old = deferred<unknown[]>();
    mocks.history.mockResolvedValueOnce([]).mockReturnValueOnce(old.promise);
    lookup('example.net');
    await flush();
    lookup('example.org');
    await flush();
    old.resolve([{
      domain: 'example.net', method: 'RDAP', lookedUpAt: '2026-12-01T00:00:00Z',
      fingerprint: 'synthetic', summary: {},
    }]);
    await flush();
    expect(element('history-content').textContent).toContain('No snapshots yet.');
    expect(element('raw-content').textContent).toBe('SYNTHETIC RAW example.org');
  });

  it('renders a current marketplace failure', async () => {
    mocks.marketplace.mockRejectedValueOnce(new Error('Synthetic marketplace failure'));
    search();
    await flush();
    expect(element('marketplace-loading').hidden).toBe(true);
    expect(element('marketplace-content').textContent).toBe('Synthetic marketplace failure');
  });
});

it('keeps referral controls hidden in default release builds', () => {
  expect(element('share-referrals').closest('label')?.hidden).toBe(true);
});
