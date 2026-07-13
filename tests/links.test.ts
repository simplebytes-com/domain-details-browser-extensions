import { describe, expect, it, vi } from 'vitest';
import { buildSiteUrl } from '../lib/links';

describe('attributed site links', () => {
  it('prefills results and includes stable attribution parameters', () => {
    vi.spyOn(browser.runtime, 'getManifest').mockReturnValue(
      { version: '2.0.0' } as ReturnType<typeof browser.runtime.getManifest>,
    );
    const url = new URL(buildSiteUrl('results', 'example.com', 'popup_more_info', 'firefox'));

    expect(url.origin + url.pathname).toBe('https://domaindetails.com/results');
    expect(Object.fromEntries(url.searchParams)).toMatchObject({
      domain: 'example.com',
      utm_source: 'browser_extension',
      utm_medium: 'extension',
      utm_campaign: 'domain_lookup',
      utm_content: 'popup_more_info',
      extension_browser: 'firefox',
      extension_version: '2.0.0',
    });
  });
});
