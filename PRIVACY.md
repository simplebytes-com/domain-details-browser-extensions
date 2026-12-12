# Browser Extension Privacy Notes

Effective August 3, 2026.

The public privacy policy is `https://domaindetails.com/legal/privacy`. Section 8 identifies the Chrome item by ID and is the controlling disclosure for the Domain Details browser extensions.

## Activation and permissions

Domain Details activates only after a toolbar or context-menu action. It does not run an always-on content script or request access to every website.

- `activeTab` reads the active tab URL after the user opens the extension so it can identify a domain candidate.
- `scripting` reads limited page metadata only when a marketplace URL does not identify the offered domain.
- `contextMenus` provides an explicit right-click lookup command.
- `storage` saves preferences, pseudonymous identifiers, a short-lived gateway token, and observed lookup summaries in browser-managed extension storage.

## Data collection and handling

When a user requests a registration lookup, the researched domain and a random request/rate-limit identifier are sent over HTTPS to `ext.domaindetails.com`. This independent Cloudflare Worker sends the domain to the relevant public RDAP operator or WHOIS server and returns the result. The Worker has no KV, D1, analytics dataset, or application database and does not store lookup results.

When a user requests a marketplace search, the researched domain, random request identifier, and any current short-lived signed gateway token are sent over HTTPS to `api.domaindetails.com`. Domain Details queries supported marketplace providers and returns the result summary.

The extension may read a canonical URL, Open Graph URL, heading, or title locally to identify the offered domain on a marketplace page. It does not transmit the raw metadata, complete source page URL, title, or page contents to Domain Details or analytics.

Service infrastructure and processors may temporarily process an IP address, user agent, request time, and Cloudflare request identifiers for delivery, security, rate limiting, and troubleshooting.

## Anonymous usage analytics

The first-run screen presents anonymous usage sharing before any optional analytics event is sent. It is enabled by default on supported stores, but users can turn it off before continuing or later in the popup. Firefox also applies its built-in technical-and-interaction data collection permission.

When enabled, namespaced allowlisted events are sent to PostHog EU through the first-party proxy at `f.domaindetails.com`. They may contain:

- browser, manifest, and extension version;
- feature used and success or failure state;
- the general detection method, such as current site or marketplace path;
- coarse result counts and request duration;
- a random extension installation identifier that is not linked to a Domain Details account.

Usage events never include searched domains, marketplace provider names, complete source URLs, page titles, raw lookup data, registration contact data, locally observed history, or account identifiers. PostHog person profiles are disabled for these events.

## Optional listing click reporting

Version 2.0.3 disables referral reporting. In builds that support it, a separate unchecked setting allows Domain Details to count marketplace referrals. With this enabled, opening a listing sends its domain, marketplace, the extension surface and an independent random identifier to the first-party API. The identifier rotates after 30 days and is cleared on opt-out. The API hashes the identifier and prunes records older than 32 days on the next accepted click. No account credentials or page URL are sent. The extension respects Global Privacy Control and Do Not Track for these reports. This setting is independent of PostHog usage sharing.

## Storage and retention

Browser-managed extension storage keeps:

- up to 20 changed summary snapshots per researched domain, including the domain, lookup time, lookup method, availability, and changed registration fields;
- the analytics preference and whether the first-run choice was completed;
- a random analytics identifier when analytics is enabled;
- a separate random request/rate-limit identifier;
- a short-lived signed gateway token until it expires or is replaced;
- a temporary context-menu domain candidate for the current browser session.

Observed history remains until the user clears it for that domain or removes the extension. Removing the extension deletes browser-managed extension storage.

Registration lookup results are not stored by the extension Worker. Its rate-limit state is ephemeral, although Cloudflare may temporarily retain infrastructure security logs under its operational practices.

Marketplace service analytics store the requested domain, TLD, result summary, timestamp, traffic classification, and a pseudonymous client-key hash in the Domain Details application database. The record is not linked to a Domain Details account and is retained only while needed for service analytics, reliability, and abuse prevention, after which it is deleted or aggregated.

PostHog stores allowlisted usage events under the configured analytics retention controls. Turning analytics off stops future events but does not automatically delete events already received.

## Data sharing

Extension data is disclosed only as needed to provide, secure, and improve a requested feature:

- Cloudflare processes first-party requests, security metadata, and ephemeral rate-limit state;
- public RDAP operators and WHOIS servers receive the requested domain to return registration data;
- supported marketplace providers receive the requested domain as necessary to search their listings;
- PostHog receives allowlisted pseudonymous usage events only when analytics are enabled.

Domain Details does not sell extension data, use it for targeted advertising, disclose it to data brokers, or use it for credit decisions. The extension does not collect authentication information, financial information, personal communications, precise location, or a user's complete browsing history.

## User controls

Users can disable analytics before continuing through first run or later in the popup's Privacy control. They can clear locally observed history for each domain in the popup. Privacy access or deletion requests can be sent to `privacy@domaindetails.com`.
