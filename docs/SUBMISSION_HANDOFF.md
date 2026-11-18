# Version 2.0.0 submission handoff

Prepared July 13, 2026.

## Upload packages

| Store | Package |
| --- | --- |
| Chrome Web Store | `.output/domain-details-browser-extension-2.0.0-chrome.zip` |
| Microsoft Edge Add-ons | `.output/domain-details-browser-extension-2.0.0-edge.zip` |
| Firefox Add-ons | `.output/domain-details-browser-extension-2.0.0-firefox.zip` |
| Firefox source | `.output/domain-details-browser-extension-2.0.0-sources.zip` |
| Safari wrapper input | `.output/domain-details-browser-extension-2.0.0-safari.zip` and `safari/Domain Details/Domain Details.xcodeproj` |

Generate final SHA-256 checksums after the last package build; the source archive cannot contain its own stable checksum.

## Listing material

- Full and short descriptions, permission explanations, and reviewer notes: `docs/STORE_LISTINGS.md`
- Release notes: `docs/RELEASE_NOTES_2.0.0.md`
- Public privacy language: `PRIVACY.md` and `https://domaindetails.com/legal/privacy`
- Screenshots: `store-graphics/*-1280x800.png`
- Screenshot contact sheet: `store-graphics/contact-sheets/all-screenshots.png`
- App Store iPhone screenshots: `store-graphics/app-store-iphone-6-9/*.png`
- App Store iPad screenshots: `store-graphics/app-store-ipad-13/*.png`
- Repeatable publishing commands and required secrets: `docs/PUBLISHING.md`

## Privacy declarations

- Search terms/domain names: collected only when the user explicitly requests a registration or marketplace lookup and used to provide that feature.
- Website content: basic marketplace page metadata may be read only after the user opens the popup and only when the URL does not identify the offered domain. Complete page URLs, titles, and contents are not transmitted to analytics.
- User activity / product interaction: anonymous technical and interaction analytics are presented before collection, enabled by default on supported stores, and can be disabled before continuing or later from the collapsed Privacy control.
- Analytics exclusions: domains, page URLs, page titles, marketplace/provider names, raw RDAP/WHOIS data, locally observed history, registration contact data, and account identifiers.
- Sale of data, advertising, credit, health, financial, precise location, authentication, and personal communications: none.

## Production services

- Registration lookup: `https://ext.domaindetails.com/v1/lookup` (POST only)
- Marketplace search: `https://api.domaindetails.com/api/marketplace/search`
- Analytics: `https://f.domaindetails.com/i/v0/e/`
- PostHog dashboard: `https://eu.posthog.com/project/37905/dashboard/815070`

## Remaining authenticated store actions

1. Deploy the updated DomainDetails.com privacy, extension landing, and changelog pages before submitting packages.
2. In each store, upload the matching archive, apply `STORE_LISTINGS.md`, upload the five screenshots, and use `RELEASE_NOTES_2.0.0.md`.
3. Complete the privacy declarations exactly as described above and link `https://domaindetails.com/legal/privacy`.
4. For Firefox, submit both the Firefox package and source archive and verify the `searchTerms` required / `technicalAndInteraction` optional consent display.
5. In App Store Connect, create the `Domain Details for Safari` app record using the already-created universal bundle ID `com.simplebytes.domaindetails.extension`. Then archive signed macOS and iOS builds with the Simple Bytes Apple team, upload them, apply `fastlane/metadata/en-US`, and complete review submission.
6. Test each store-delivered build after review, including `https://www.afternic.com/forsale/seocourse.com`.
