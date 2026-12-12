# Store listing copy — version 2.0.3

## Release notes

Registration summaries stay visible during refresh. Marketplace results distinguish unverified checks from confirmed absences. The popup adds a link to monitor the selected domain. This release does not report listing clicks.

## Name

Domain Details — RDAP, WHOIS & Marketplace Search

## Short description

Research the current domain or a domain on a marketplace lander. View RDAP/WHOIS data, sale listings, and local history.

## Full description

Domain Details brings practical domain research into your browser.

Open the toolbar popup to research the current website, enter a domain manually, or use the right-click menu on selected text and links. On marketplace landing pages, the extension extracts the actual domain being offered — for example, `seocourse.com` from an Afternic `/forsale/seocourse.com` URL — rather than looking up the marketplace itself.

Features:

- RDAP registration details with direct WHOIS fallback
- Marketplace search from the popup
- Marketplace-lander domain detection
- Up to 20 changed registration snapshots per domain, stored locally
- Field-level comparison between locally observed snapshots
- Raw RDAP/WHOIS response view
- Context-menu research for selected text and links
- Prefilled DomainDetails.com result and monitoring links
- Chrome, Edge, Firefox, Safari, and Chromium builds from one WXT codebase

Privacy:

The extension activates only after a toolbar or context-menu action. Registration lookups send the requested domain to an independent Cloudflare Worker; marketplace searches send it to the Domain Details API. Marketplace service analytics store the requested domain and result summary for reliability, service analytics, and abuse prevention as described in the privacy policy. Anonymous usage analytics are presented on first run, enabled by default, and can be turned off before continuing or later in the popup. Analytics never include searched domains, complete page URLs, page titles, marketplace names, WHOIS/RDAP content, local history, or account information. Extension data is not sold or used for targeted advertising.

No Domain Details account is required for core lookup features.

## Permission explanations

- `activeTab`: read the current tab URL only after the user opens the extension.
- `scripting`: inspect basic page metadata when a marketplace URL does not contain the offered domain.
- `contextMenus`: add the explicit right-click research action.
- `storage`: keep preferences and observed snapshots in browser-managed local storage.
- `ext.domaindetails.com`: perform requested independent RDAP/WHOIS lookups.
- `api.domaindetails.com`: perform requested marketplace searches.
- `f.domaindetails.com`: send anonymous usage events only while analytics is enabled.

## Reviewer notes

Use `https://www.afternic.com/forsale/seocourse.com` to test marketplace-lander extraction. Open the popup and confirm the detected domain is `seocourse.com`. The first popup opening shows the analytics choice before any event is sent. Uncheck it and continue to verify analytics-disabled behavior. No account or paid feature is required.

Firefox declares `searchTerms` as required data collection because requested domains are necessary to perform lookups. `technicalAndInteraction` is optional and synchronized with the analytics control. The source archive is the WXT/TypeScript project used to create the submitted MV3 package.

For source verification, set `WXT_PUBLIC_POSTHOG_KEY` to the public Domain Details PostHog project key before running `npm run build:firefox`. If omitted, the code and lookup features build normally with analytics disabled. The reviewer may compare the public key embedded in the submitted package or request it from the developer contact.
