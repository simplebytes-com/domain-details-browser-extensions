# Browser Extension Privacy Notes

Effective July 13, 2026.

Domain Details activates after a toolbar or context-menu action. It does not run an always-on content script or request access to every website.

## Data required to provide features

When a user requests a registration lookup, the researched domain is sent in an HTTPS POST body to `ext.domaindetails.com`. This independent Cloudflare Worker queries the relevant public RDAP service and, where necessary, a public WHOIS server. It has no KV, D1, analytics dataset, or application database and does not retain lookup results.

When a user requests a marketplace search, the researched domain is sent over HTTPS to `api.domaindetails.com` to return supported marketplace results. Marketplace search handling is covered by the main Domain Details privacy policy.

The extension never sends the complete source page URL, page title, page contents, raw WHOIS/RDAP response, or locally observed history to analytics.

## Anonymous usage analytics

The first-run screen clearly presents anonymous usage sharing, enabled by default, before any analytics event is sent. Users can turn it off before continuing or at any time in the popup. Firefox also applies its built-in technical-and-interaction data collection permission.

When enabled, namespaced allowlisted events are sent directly to PostHog EU through the first-party proxy at `f.domaindetails.com`. They may contain:

- browser, manifest, and extension version;
- feature used and success or failure state;
- the general detection method, such as current site or marketplace path;
- coarse result counts and request duration;
- a random extension installation identifier that is not linked to a Domain Details account.

Usage events never include searched domains, marketplace provider names, complete source URLs, page titles, raw lookup data, registration contact data, or account identifiers. PostHog person profiles are disabled for these events.

## Local storage

The extension stores:

- up to 20 changed summary snapshots per researched domain;
- the analytics preference and whether the first-run choice was completed;
- a random analytics identifier when analytics is enabled;
- a separate random rate-limit identifier, used by Cloudflare's ephemeral rate-limit counter and to obtain a short-lived, signed access token from our API gateway;
- a temporary context-menu domain candidate.

Removing the extension deletes browser-managed extension storage. Observed history can also be cleared per domain from the popup.
