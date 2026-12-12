# Store Submission Checklist

## Every release

Keep WXT_PUBLIC_ENABLE_REFERRALS unset for 2.0.3. Before enabling it in a future release, verify the production outbound API from each browser, publish the referral disclosures, and confirm store consent and data declarations.

1. Run `npm ci`, `npm run typecheck`, `npm test`, and `npm run build:all`.
   Ensure `WXT_PUBLIC_POSTHOG_KEY` is set locally and as a GitHub Actions repository secret; missing values safely disable analytics in that build.
2. Inspect each generated `manifest.json` under `.output/`.
3. Test toolbar detection, manual lookup, marketplace search, observed history, context menu, attributed links, first-run analytics choice, and later opt-out.
4. Test the current Afternic fixture: `https://www.afternic.com/forsale/seocourse.com?...` must select `seocourse.com`.
5. Run `npm run zip:all` and archive the source commit used for the build.
6. Update screenshots, release notes, permission explanations, and privacy disclosures when behavior changes.

Before enabling referral reporting, also check the following items.

- Test extension origins against the Core route, including Firefox. Verify receipt after the popup closes and move delivery to a background worker if needed.
- Confirm Firefox data categories for a domain and rotating ID. Clear saved referral consent and ID after permission revocation. Explain DNT and GPC suppression in the controls.
- Update the Chrome data-use declaration and store listing to cover domain, marketplace, identifier, retention and withdrawal.

## Chrome Web Store

- Disclose domain/search-term transmission required for lookup functionality.
- Disclose default-on anonymous technical and interaction analytics, the pre-collection first-run choice, and the persistent opt-out.
- Link `https://domaindetails.com/legal/privacy` and verify that Section 8 names Chrome item `ceoknmdcolcpjnadklohkhjgoghnafmm` and explicitly covers collection, handling, storage, retention, sharing, exclusions, and user controls.
- Disclose that marketplace service analytics store the requested domain and result summary in the Domain Details application database; do not describe all lookup history as local-only.
- Disclose Cloudflare, public RDAP/WHOIS operators, supported marketplace providers, and PostHog as the extension's data recipients/processors. State that data is not sold or used for targeted advertising.
- Explain `activeTab`, `scripting`, `contextMenus`, `storage`, and each of the three first-party host permissions.
- For a privacy-policy rejection, use `docs/CHROME_RESUBMISSION_PURPLE_NICKEL.md` to verify the live page and prepare the reviewer note before resubmitting.

## Firefox Add-ons

- Submit the Firefox MV3 archive and WXT source archive.
- Keep `browser_specific_settings.gecko.data_collection_permissions` aligned with actual behavior.
- Verify the optional technical-and-interaction permission prompt when analytics is enabled.

## Edge Add-ons

- The Chrome archive can be reused unless Edge-specific code is introduced.
- Maintain a separate Edge listing and screenshots.

## Safari

- Refresh the checked-in wrapper with `xcrun safari-web-extension-packager --rebuild-project "$PWD/safari/Domain Details/Domain Details.xcodeproj" --copy-resources --no-open --no-prompt "$PWD/.output/safari-mv3"`.
- Review converter warnings, then build and archive the macOS and iOS app targets in Xcode.
- Build and sign the containing macOS/iOS app with the Simple Bytes Apple Developer team.
- Safari distribution is not automated by WXT.
