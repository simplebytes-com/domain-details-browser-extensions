import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

const html = readFileSync(resolve('entrypoints/popup/index.html'), 'utf8');
const css = readFileSync(resolve('entrypoints/popup/style.css'), 'utf8');

describe('popup layout regression checks', () => {
  it('does not repeat browser-provided branding inside the popup', () => {
    expect(html).not.toContain('Domain research where you browse');
    expect(html).not.toContain('class="header"');
  });

  it('keeps analytics available without showing the toggle constantly', () => {
    expect(html).toContain('<details class="privacy-settings">');
    expect(html).toContain('<summary>Privacy</summary>');
    const privacySettings = html.slice(html.indexOf('<details class="privacy-settings">'));
    expect(privacySettings).toContain('<span>Share anonymous usage</span>');
  });

  it('fits narrow mobile extension hosts without horizontal scrolling', () => {
    expect(css).not.toContain('min-width: 420px');
    expect(css).toContain('width: min(420px, 100vw)');
    expect(css).toContain('min-width: 0');
    expect(css).toContain('overflow-x: hidden');
    expect(css).toContain('@media (max-width: 360px)');
  });
});
