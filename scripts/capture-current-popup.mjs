import { mkdtemp, mkdir } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const { chromium } = require(process.env.PLAYWRIGHT_PACKAGE ?? 'playwright');

const extensionPath = resolve('.output/chrome-mv3');
const outputPath = resolve('store-screenshots-current');
await mkdir(outputPath, { recursive: true });

const userDataDir = await mkdtemp(join(tmpdir(), 'domain-details-store-'));
const context = await chromium.launchPersistentContext(userDataDir, {
  channel: 'chromium',
  headless: true,
  args: [
    `--disable-extensions-except=${extensionPath}`,
    `--load-extension=${extensionPath}`,
  ],
});

let serviceWorker = context.serviceWorkers()[0];
if (!serviceWorker) serviceWorker = await context.waitForEvent('serviceworker');
const extensionId = new URL(serviceWorker.url()).host;

const site = await context.newPage();
await site.goto('https://example.com', { waitUntil: 'domcontentloaded' });

const popup = await context.newPage();
await popup.setViewportSize({ width: 420, height: 860 });
await popup.goto(`chrome-extension://${extensionId}/popup.html`, { waitUntil: 'domcontentloaded' });
await popup.waitForTimeout(1000);
await popup.screenshot({ path: join(outputPath, '01-current-popup.png'), fullPage: true });

await popup.locator('#onboarding-continue').click();
await popup.locator('#domain-input').fill('example.com');
await popup.locator('#lookup-button').click();
await popup.waitForTimeout(3500);
await popup.screenshot({ path: join(outputPath, '02-current-overview.png'), fullPage: true });

await popup.locator('[data-tab="marketplace"]').click();
await popup.screenshot({ path: join(outputPath, '03-current-marketplace.png'), fullPage: true });

await popup.locator('[data-tab="history"]').click();
await popup.screenshot({ path: join(outputPath, '04-current-history.png'), fullPage: true });

await popup.locator('summary').filter({ hasText: 'Privacy' }).click();
await popup.screenshot({ path: join(outputPath, '05-current-privacy.png'), fullPage: true });

await context.close();
