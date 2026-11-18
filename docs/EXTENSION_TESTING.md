# Extension release testing

The popup source is shared by Chrome, Edge, Firefox, Safari, the standalone Safari app, and the Safari extension embedded in the main DomainDetails iOS app.

## Automated release gate

Run:

```bash
npm run typecheck
npm test
npm run verify:builds
```

`verify:builds` creates all four production browser builds and checks every generated popup for:

- responsive width and horizontal-overflow protection;
- no duplicated in-popup product header;
- a collapsed Privacy control instead of a permanently visible analytics toggle;
- the marketplace extension identity header.

## iPhone test matrix

Test the store-delivered build on at least:

- a 320-point-wide iPhone simulator or physical device, such as iPhone SE;
- a current standard-width iPhone;
- light and dark appearance.

For both the main app's Safari extension and the standalone Safari app:

1. Enable the extension in Settings → Apps → Safari → Extensions.
2. Open `https://example.com`, invoke Domain Details, and confirm there is no horizontal movement at any scroll position.
3. Confirm the popup starts at “Detected domain” and does not repeat the logo, product name, or tagline already supplied by Safari.
4. Expand Privacy, toggle anonymous usage off and on, close the popup, reopen it, and confirm the preference persists.
5. Run Overview, Marketplace, History, and Raw.
6. In Marketplace, confirm the search returns results or a genuine short capacity message—not the global minute-limit error during ordinary use.
7. Test a long domain and an Afternic lander such as `https://www.afternic.com/forsale/seocourse.com`.

## Desktop browser matrix

Load each generated build from `.output/<browser>-mv3` and repeat:

- current-site and manual domain lookup;
- marketplace search;
- local history and clearing history;
- raw response wrapping;
- More info and Monitor changes links;
- first-run analytics consent and the later collapsed Privacy control.

Chrome, Edge, Firefox, and Safari must all pass because store packages are generated from the same popup source, but each generated artifact is checked independently by `verify:builds`.

## Apple release isolation

- Main app: `com.simplebytes.domaindetails`.
- Standalone Safari app: `com.simplebytes.domaindetails.extension`.

Never replace or edit a build already attached to an in-flight App Review submission. Prepare fixes under a higher marketing version and build number, upload only after the current review completes, then create and stage the next App Store version.
