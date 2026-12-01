import { contextFromManualInput, extractDomainContext } from '../lib/domain';
import { buildSiteUrl } from '../lib/links';
import { storage } from 'wxt/utils/storage';
import { trackEvent } from '../lib/analytics';
import type { DomainContext } from '../lib/types';

const pendingContextItem = storage.defineItem<DomainContext | null>('session:pending-domain-context', {
  fallback: null,
});

const MENU_ID = 'domain-details-lookup';

export default defineBackground(() => {
  browser.runtime.onInstalled.addListener((details) => {
    void browser.contextMenus.removeAll().then(() => {
      browser.contextMenus.create({
        id: MENU_ID,
        title: 'Research domain with Domain Details',
        contexts: ['page', 'link', 'selection'],
      });
    });
    void trackEvent(details.reason === 'install' ? 'extension_installed' : 'extension_updated', {
      reason: details.reason,
    });
  });

  browser.contextMenus.onClicked.addListener((info, tab) => {
    if (info.menuItemId !== MENU_ID) return;
    const url = info.linkUrl ?? info.pageUrl ?? tab?.url ?? '';
    const context = info.selectionText != null
      ? contextFromManualInput(info.selectionText, 'context_menu') ??
        (tab?.url ? extractDomainContext(tab.url) : null)
      : extractDomainContext(url) ?? contextFromManualInput(url, 'context_menu') ??
        (tab?.url ? extractDomainContext(tab.url) : null) ??
        (info.pageUrl ? extractDomainContext(info.pageUrl) : null);
    if (!context) return;

    void pendingContextItem.setValue(context).then(async () => {
      try {
        if (browser.action.openPopup) {
          await browser.action.openPopup();
          return;
        }
      } catch {
        // Some browsers do not allow programmatic popup opening.
      }
      await browser.tabs.create({ url: buildSiteUrl('results', context.domain, 'context_menu') });
    });
  });
});
