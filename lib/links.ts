import { SITE_ORIGIN, UTM } from './config';

export type Destination = 'results' | 'marketplace' | 'monitoring';

const destinations: Record<Destination, { path: string; campaign: string }> = {
  results: { path: '/results', campaign: 'domain_lookup' },
  marketplace: { path: '/marketplace/results', campaign: 'marketplace_search' },
  monitoring: { path: '/pro/monitor/view', campaign: 'observed_history' },
};

export function buildSiteUrl(
  destination: Destination,
  domain: string,
  content: string,
  browser = import.meta.env.BROWSER,
): string {
  const config = destinations[destination];
  const url = new URL(config.path, SITE_ORIGIN);
  url.searchParams.set('domain', domain);
  url.searchParams.set('utm_source', UTM.source);
  url.searchParams.set('utm_medium', UTM.medium);
  url.searchParams.set('utm_campaign', config.campaign);
  url.searchParams.set('utm_content', content);
  url.searchParams.set('extension_browser', browser);
  url.searchParams.set('extension_version', browserRuntimeVersion());
  return url.toString();
}

function browserRuntimeVersion(): string {
  try {
    return browser.runtime.getManifest().version;
  } catch {
    return 'unknown';
  }
}
