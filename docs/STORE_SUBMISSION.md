# Store Submission Checklist

## Every release

1. Run `npm ci`, `npm run typecheck`, `npm test`, and `npm run verify:builds`.
   Ensure `WXT_PUBLIC_POSTHOG_KEY` is set locally and as a GitHub Actions repository secret; missing values safely disable analytics in that build.
2. Inspect each generated `manifest.json` under `.output/`.
3. Follow `docs/EXTENSION_TESTING.md`, including narrow iPhone widths, toolbar detection, manual lookup, marketplace search, observed history, context menu, attributed links, first-run analytics choice, and the later opt-out under Privacy.
4. Test the current Afternic fixture: `https://www.afternic.com/forsale/seocourse.com?...` must select `seocourse.com`.
5. Run `npm run zip:all` and archive the source commit used for the build.
6. Update screenshots, release notes, permission explanations, and privacy disclosures when behavior changes.

## Chrome Web Store

- Disclose domain/search-term transmission required for lookup functionality.
- Disclose default-on anonymous technical and interaction analytics, the pre-collection first-run choice, and the persistent opt-out available under Privacy.
- Link the public extension privacy policy.
- Explain `activeTab`, `scripting`, `contextMenus`, `storage`, and each of the three first-party host permissions.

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
