# Publishing runbook

Version 2.0.0 packages, listing copy, release notes, reviewer notes, privacy declarations, and screenshots are prepared in this repository. Store submission is intentionally manual-dispatch only; pushing a branch or tag does not submit a build for review.

## Local release check

```sh
npm ci
npm run typecheck
npm test
npm run build:all
npm run zip:all
npm run store:lint:firefox
shasum -a 256 .output/*.zip
```

## Chrome Web Store

The existing Chrome item ID is `ceoknmdcolcpjnadklohkhjgoghnafmm`. Chrome requires its listing and privacy tabs to be completed in the Developer Dashboard before the first API publication.

Create an OAuth client for the Chrome Web Store API, obtain a refresh token with the `https://www.googleapis.com/auth/chromewebstore` scope, then configure these GitHub Actions secrets:

- `CHROME_WEBSTORE_CLIENT_ID`
- `CHROME_WEBSTORE_CLIENT_SECRET`
- `CHROME_WEBSTORE_REFRESH_TOKEN`
- `CHROME_WEBSTORE_PUBLISHER_ID`
- `CHROME_WEBSTORE_EXTENSION_ID`

Upload a draft with `npm run store:publish:chrome`. Add `-- --submit` to submit it for review.

## Microsoft Edge Add-ons

The first listing and all listing metadata must be created in Partner Center. After the product exists, enable Publish API v1.1 and configure:

- `EDGE_PRODUCT_ID`
- `EDGE_CLIENT_ID`
- `EDGE_API_KEY`

Upload a draft with `npm run store:publish:edge`. Add `-- --submit` to submit it for certification.

## Firefox Add-ons

Create AMO API credentials and configure:

- `AMO_JWT_ISSUER`
- `AMO_JWT_SECRET`

The first listed submission uses `store-metadata/firefox-metadata.json`. Run `npm run store:publish:firefox`. AMO listed uploads are review submissions; there is no separate draft upload in this workflow.

## Safari / App Store Connect

The universal bundle identifier `com.simplebytes.domaindetails.extension` and the App Store Connect record exist in the Simple Bytes Apple team:

- Name: `Domain Details for Safari`
- Primary language: English (U.S.)
- Bundle ID: `com.simplebytes.domaindetails.extension`
- SKU: `DD-BROWSER-EXT-2026`
- Platforms: iOS and macOS

The App Store Connect Apple ID is `6790454010`. Upload the `fastlane/metadata/en-US` fields and the screenshots from `store-graphics/app-store-iphone-6-9`, `store-graphics/app-store-ipad-13`, and the macOS screenshot set. Set `WXT_PUBLIC_POSTHOG_KEY`, then run `npm run safari:sync` before archiving so the Xcode wrapper contains the same current WXT build as the browser packages. The sync fails closed when analytics configuration is missing. Safari builds use the App Store-compatible manifest name and description limits automatically.

Prepare Fastlane's screenshot directories with `npm run store:prepare:apple`. Then set `APP_STORE_CONNECT_KEY_ID`, `APP_STORE_CONNECT_ISSUER_ID`, and `APP_STORE_CONNECT_KEY_FILEPATH`. Run `fastlane ios profiles` and `fastlane mac profiles` to create or download the app and Safari extension provisioning profiles. The lanes also create the extension bundle ID once if it does not exist. Run `fastlane ios metadata` followed by `fastlane mac metadata` to upload listing material only; the metadata lanes never submit for review. Archive, validate, and upload both signed targets from `safari/Domain Details/Domain Details.xcodeproj`.

## GitHub Actions

Run **Publish browser store builds** manually. Choose one store or all stores. Leave **submit_for_review** off to stage Chrome/Edge drafts; Firefox is skipped because a listed AMO upload submits immediately. Turn it on only when the listing and privacy declarations have been checked.
