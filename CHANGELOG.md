# Domain Details Browser Extension - Changelog

## Unreleased · 2026-12-14

- Display unverified RFC 10023 DNS prices separately from marketplace results in the popup.

## Browser extension 2.0.3 (2026-12-12)

- Treat contradictory provider results as unverified. Verify shared availability fixtures and typecheck clean extension installs.
- Refresh build and test dependencies, including the Firefox profile ZIP reader.
- Select Chrome and Edge packages using the current package version and exclude local signing artifacts from the Firefox source archive.
- Keep listing click reporting disabled in release builds pending API rollout and updated public disclosures.

- Preserve positive marketplace results without prices or URLs and recheck consent after loading the referral identifier.

- Refresh the packaged Safari browser resources for the new popup controls.

- Show saved registration summaries during refresh and distinguish unavailable providers from verified absences. Show marketplace check times and prepare separate opt-in controls for first-party listing click reporting.

- Keep the current-page context fallback for non-HTTP link targets and preserve successful registration results when local history saving or reading fails; add four review regressions.

- Cancel and discard stale marketplace responses and errors when lookup context changes; keep full-results links bound to the domain that produced the listing.
- Clear raw registration data and the RDAP/WHOIS badge while a new lookup is pending, show an explicit raw-data error on failure, and ignore superseded registration/history completions.
- Detect the listed domain in marketplace page and link context-menu lookups before manual URL normalization, preserving selected-text parsing and its page fallback.
- Add synthetic popup and background-handler regressions for request races, errors, link attribution, and context-menu detection.

## Browser extension 2.0.2 (2026-08-03)

- Expanded the public and repository privacy disclosures for Chrome Web Store review to state exactly what extension data is collected, handled, stored, retained, and shared, including marketplace query records and the Cloudflare, RDAP/WHOIS, marketplace, and PostHog data flows. No extension permissions or runtime behavior changed.
- Prepared a new Chrome 2.0.2 package so the rejected 2.0.1 revision can be replaced and reviewed against the corrected live privacy policy.

## Safari app 2.0.2 (2026-07-30)

- App Store submission of the 2.0.1 extension code. The Safari app version was
  bumped to 2.0.2 (build 3) because iOS had already shipped a 2.0.1 on the App
  Store while the repo was still on 2.0.0; iOS and macOS are now aligned on the
  same version string.

## Version 2.0.1 (2026-07-30)

- Marketplace searches now authenticate to the API gateway with a signed edge
  token (minted from the existing rate-limit client UUID, cached locally,
  auto-refreshed). Lookups degrade gracefully to tokenless requests if the
  token service is unreachable. No new permissions.

## Version 2.0.0 (2026-07-13)

- Rebuilt with WXT and TypeScript 7 for Chrome, Edge, Firefox, Safari, and Chromium browsers.
- Added current-site, manual, context-menu, and marketplace-lander domain detection, including Afternic `/forsale/<domain>` URLs.
- Added on-demand marketplace search and up to 20 locally observed RDAP/WHOIS snapshots per domain.
- Moved registration lookups to an independent Cloudflare Worker with RDAP and direct WHOIS fallback.
- Added prefilled DomainDetails.com links with stable UTM, browser, extension-version, and placement attribution.
- Added disclosed anonymous product analytics through the first-party PostHog EU proxy, with a first-run choice and persistent popup control.
- Removed broad host access, remote fonts, network-controlled HTML rendering, and analytics transmission of domains, URLs, page titles, marketplace names, or raw lookup data.

---

## Version 1.2.0 (2025-10-25)

### Major Improvements

#### 🌐 IANA RDAP Bootstrap Integration
- Implemented official IANA RDAP bootstrap service for universal TLD support
- Three-tier lookup strategy:
  1. **Hardcoded servers** for top 25 TLDs (instant lookup)
  2. **Cached IANA data** for previously queried TLDs (fast lookup)
  3. **Dynamic IANA fetch** for new TLDs (comprehensive coverage)

#### 📦 Smart Caching System
- IANA bootstrap data cached in localStorage for 7 days
- Automatic cache refresh when expired
- Reduces network requests and improves performance
- ~1,500+ TLDs supported automatically

#### 🚀 Performance Optimizations
- Top 25 most popular TLDs hardcoded for zero-latency lookups:
  - Generic: `.com`, `.net`, `.org`, `.info`, `.biz`
  - New gTLDs: `.io`, `.ai`, `.co`, `.me`, `.xyz`, `.online`, `.dev`, `.app`, `.cloud`, `.tech`
  - Country codes: `.uk`, `.de`, `.cn`, `.nl`, `.fr`, `.au`, `.ca`, `.jp`, `.br`, `.it`, `.es`, `.ru`, `.in`
- RDAP servers selected based on official IANA registry
- Console logging for debugging and transparency

### Technical Details

#### RDAP Lookup Priority
```
1. Check hardcoded bootstrap (instant)
   ↓ if not found
2. Check IANA cache (fast)
   ↓ if not found or expired
3. Fetch IANA bootstrap (comprehensive)
   ↓ if still not found
4. Fallback to WHOIS API
```

#### What Changed
- **RegistryDetector**: Now queries IANA's official RDAP bootstrap service
- **RdapClient**: Updated to use async RDAP URL resolution
- **Lookup Logic**: Properly awaits RDAP support checks before routing
- **Error Handling**: Improved fallback chain with better logging

### Why This Matters
- **Universal Coverage**: Supports virtually all TLDs with RDAP servers
- **Always Up-to-Date**: IANA registry is the authoritative source
- **Better Privacy**: More lookups use RDAP (faster, more private than WHOIS)
- **Reliability**: Smart fallback ensures lookups always work

---

## Version 1.1.0 (2025-10-20)

### New Features

#### 🎯 Smart Subdomain Detection
- Automatically detects when you're on a subdomain (e.g., `blog.example.com`)
- Visual indicator showing subdomain in blue and root domain in black
- One-click toggle button to switch between subdomain and root domain lookups

#### 🔄 URL Normalization
- Intelligent URL parsing that handles:
  - Full URLs with protocols (`https://example.com`, `http://example.com`)
  - URLs with `www.` prefix (automatically removed)
  - URLs with ports (`:8080`, `:3000`)
  - URLs with paths, query parameters, and fragments
  - Complex URLs with subdomains

#### 🌍 Multi-Level TLD Support
- Proper handling of country-specific TLDs:
  - UK domains: `.co.uk`, `.org.uk`, `.me.uk`, `.ltd.uk`, `.plc.uk`, `.net.uk`, `.ac.uk`
  - Australian domains: `.com.au`, `.net.au`, `.org.au`, `.edu.au`, `.gov.au`
  - New Zealand domains: `.co.nz`, `.net.nz`, `.org.nz`, `.govt.nz`
  - South African domains: `.co.za`, `.org.za`, `.net.za`
  - And many more!

### How to Use

#### Subdomain Lookups
1. Visit any website with a subdomain (e.g., `mail.google.com`, `support.github.com`)
2. Click the Domain Details extension icon
3. You'll see the domain displayed as: **mail.**google.com
   - Blue text = subdomain part
   - Black text = root domain
4. Click the "Switch to google.com" button to lookup the root domain instead
5. Click again to switch back to the full subdomain lookup

#### Examples

**Example 1: Blog subdomain**
- Visit `https://blog.medium.com`
- Extension shows: **blog.**medium.com
- Toggle to lookup `medium.com` instead

**Example 2: UK domain with subdomain**
- Visit `https://shop.example.co.uk`
- Extension shows: **shop.**example.co.uk
- Toggle to lookup `example.co.uk` (correctly identifies as root)

**Example 3: Complex URL**
- Visit `https://www.support.example.com:8080/help?id=123`
- Extension normalizes to: **support.**example.com
- All unnecessary parts removed automatically

### Technical Improvements

- Added `DomainNormalizer` class with static utility methods
- Improved domain parsing algorithm
- Better handling of edge cases
- More robust subdomain detection
- Enhanced CSS for subdomain UI elements

### Bug Fixes

- Fixed issue where `www.` wasn't being removed consistently
- Fixed incorrect domain extraction for complex URLs
- Improved handling of URLs with ports

---

## Version 1.0.0 (2025-07-21)

### Initial Release

- RDAP and WHOIS domain lookups
- Auto-detection of current tab domain
- Comprehensive domain information display
- Raw data view
- Privacy-focused design
- Fast RDAP-first approach with WHOIS fallback
# Version 2.0.0 (2026-07-13)

### New Features
- Rebuilt on WXT and TypeScript 7 for Chrome, Edge, Firefox, and Safari builds.
- Added marketplace-lander domain extraction, including Afternic `/forsale/<domain>` URLs.
- Added on-demand marketplace search and local observed WHOIS/RDAP history.
- Added prefilled, UTM-attributed DomainDetails result and monitoring links.
- Added privacy-conscious, opt-in anonymous PostHog usage analytics.
- Added context-menu lookup and automated parser/API/history/link tests.

### Security and Privacy
- Removed blanket HTTP/HTTPS host access in favor of the DomainDetails API origin.
- Replaced network-controlled `innerHTML` rendering with safe DOM text rendering.
- Removed remote Google Fonts from the extension popup.
