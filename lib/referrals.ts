import { storage } from 'wxt/utils/storage';
import { API_ORIGIN } from './config';

const consent = storage.defineItem<boolean>('local:referral-consent', { fallback: false });
const key = storage.defineItem<{ id: string; expires: number } | null>('local:referral-key', { fallback: null });

export function sharesReferrals() {
  return consent.getValue();
}

export async function setShareReferrals(enabled: boolean) {
  await consent.setValue(enabled);
  if (!enabled) await key.setValue(null);
}

export async function recordReferral(domain: string, marketplace: string) {
  try {
    if (navigator.doNotTrack === '1' || (navigator as Navigator & { globalPrivacyControl?: boolean }).globalPrivacyControl
      || !await sharesReferrals()) return;
    let browser = await key.getValue();
    if (!browser || browser.expires <= Date.now()) {
      browser = { id: crypto.randomUUID(), expires: Date.now() + 30 * 86400_000 };
      await key.setValue(browser);
    }
    // Withdrawal may have cleared storage while the identifier was loading.
    if (!await sharesReferrals()) {
      await key.setValue(null);
      return;
    }
    await fetch(API_ORIGIN + '/api/marketplace/outbound', {
      method: 'POST', credentials: 'omit', keepalive: true, referrerPolicy: 'no-referrer',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ browser: browser.id, domain, marketplace, surface: 'extension' }),
    });
  } catch {
    // Following the link must work offline or with storage blocked.
  }
}
