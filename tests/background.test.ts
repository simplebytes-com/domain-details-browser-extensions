import { fakeBrowser } from 'wxt/testing';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({ setValue: vi.fn(), clicked: vi.fn(), openPopup: vi.fn() }));
vi.mock('wxt/utils/storage', () => ({
  storage: { defineItem: () => ({ setValue: mocks.setValue }) },
}));
vi.mock('../lib/analytics', () => ({ trackEvent: vi.fn() }));

beforeEach(async () => {
  vi.resetModules();
  vi.clearAllMocks();
  mocks.setValue.mockResolvedValue(undefined);
  fakeBrowser.reset();
  vi.spyOn(fakeBrowser.contextMenus.onClicked, 'addListener').mockImplementation(mocks.clicked);
  vi.spyOn(fakeBrowser.action, 'openPopup').mockImplementation(mocks.openPopup);
  const { default: background } = await import('../entrypoints/background');
  background.main();
});

afterEach(() => { vi.restoreAllMocks(); vi.unstubAllGlobals(); });

it.each([
  [{ pageUrl: 'https://www.afternic.com/forsale/example.com' }, 'example.com', 'marketplace_path'],
  [{ linkUrl: 'https://sedo.com/search?domain=example.org' }, 'example.org', 'marketplace_query'],
  [{ pageUrl: 'https://docs.example.org/help' }, 'example.org', 'current_site'],
  [{ linkUrl: 'javascript:void(0)' }, 'example.net', 'current_site'],
  [{}, 'example.net', 'current_site'],
  [{ selectionText: 'Example.com', linkUrl: 'https://sedo.com/search?domain=example.org' }, 'example.com', 'context_menu'],
  [{ selectionText: 'https://afternic.com/forsale/example.com' }, 'afternic.com', 'context_menu'],
  [{ pageUrl: 'https://afternic.com/forsale/' }, 'afternic.com', 'context_menu'],
])('resolves context-menu input %j with URL extraction before manual fallback', async (info, domain, source) => {
  const handler = mocks.clicked.mock.calls[0]![0];
  handler({ menuItemId: 'domain-details-lookup', ...info }, { url: 'https://example.net' });
  await Promise.resolve();
  expect(mocks.setValue).toHaveBeenCalledWith(expect.objectContaining({ domain, source }));
  expect(mocks.openPopup).toHaveBeenCalledOnce();
});

it('preserves the page fallback for invalid selected text', () => {
  mocks.clicked.mock.calls[0]![0]({ menuItemId: 'domain-details-lookup', selectionText: 'no domain' }, { url: 'https://example.net' });
  expect(mocks.setValue).toHaveBeenCalledWith(expect.objectContaining({ domain: 'example.net', source: 'current_site' }));
});

it('uses the supplied page URL for an unusable link when no tab URL is available', () => {
  mocks.clicked.mock.calls[0]![0]({ menuItemId: 'domain-details-lookup', linkUrl: 'javascript:void(0)', pageUrl: 'https://example.org/help' }, {});
  expect(mocks.setValue).toHaveBeenCalledWith(expect.objectContaining({ domain: 'example.org', source: 'current_site' }));
});
