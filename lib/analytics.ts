import { storage } from 'wxt/utils/storage';
import { ANALYTICS_ORIGIN } from './config';

export type AnalyticsEvent =
  | 'extension_installed'
  | 'extension_updated'
  | 'popup_opened'
  | 'domain_detected'
  | 'domain_lookup_completed'
  | 'domain_lookup_failed'
  | 'marketplace_search_completed'
  | 'marketplace_search_failed'
  | 'history_viewed'
  | 'more_info_clicked'
  | 'analytics_preference_changed';

const analyticsEnabledItem = storage.defineItem<boolean>('local:analytics-enabled', {
  fallback: false,
});

const analyticsConsentCompletedItem = storage.defineItem<boolean>('local:analytics-consent-completed', {
  fallback: false,
});

const installationIdItem = storage.defineItem<string>('local:analytics-installation-id', {
  init: () => crypto.randomUUID(),
});

export async function isAnalyticsEnabled(): Promise<boolean> {
  return analyticsEnabledItem.getValue();
}

export async function isAnalyticsConsentCompleted(): Promise<boolean> {
  return analyticsConsentCompletedItem.getValue();
}

export async function setAnalyticsEnabled(enabled: boolean, completeConsent = false): Promise<void> {
  const wasEnabled = await analyticsEnabledItem.getValue();
  if (wasEnabled && !enabled) {
    await trackEvent('analytics_preference_changed', { enabled: false }, true);
  }
  await analyticsEnabledItem.setValue(enabled);
  if (completeConsent) await analyticsConsentCompletedItem.setValue(true);
  if (enabled) {
    await trackEvent('analytics_preference_changed', { enabled: true }, true);
  }
}

function sanitizedProperties(properties: Record<string, unknown>): Record<string, unknown> {
  return Object.fromEntries(
    Object.entries(properties).filter(([key, value]) => {
      if (['domain', 'url', 'raw_data', 'page_title'].includes(key)) return false;
      return ['string', 'number', 'boolean'].includes(typeof value) || value == null;
    }),
  );
}

export async function trackEvent(
  event: AnalyticsEvent,
  properties: Record<string, unknown> = {},
  force = false,
): Promise<void> {
  try {
    if (!force && !(await isAnalyticsEnabled())) return;
    const posthogKey = import.meta.env.WXT_PUBLIC_POSTHOG_KEY;
    if (!posthogKey) return;
    const installationId = await installationIdItem.getValue();
    await fetch(`${ANALYTICS_ORIGIN}/i/v0/e/`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        api_key: posthogKey,
        event: `browser_extension_${event}`,
        properties: {
          distinct_id: installationId,
          $process_person_profile: false,
          product: 'browser_extension',
          ...sanitizedProperties(properties),
          browser: import.meta.env.BROWSER,
          manifest_version: import.meta.env.MANIFEST_VERSION,
          extension_version: browser.runtime.getManifest().version,
        },
      }),
    });
  } catch {
    // Analytics is deliberately best-effort and can never break a lookup.
  }
}
