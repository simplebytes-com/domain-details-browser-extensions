# Extension audit remediation — 2026-12-01

## Checkout and ownership

- Repository: `simplebytes-com/domain-details-browser-extensions`, canonical workspace `extension/`.
- Branch: `fix/audit-extension-20261201`, created from freshly fetched `origin/main` at `d1962e259c702194229fb3414bce011d1ca765e2` (2.0.2).
- Implementation milestone: `c14165c18f98131821c2f5c0ee7a8caa743f45f5`.
- No old snapshot imported. No other nested repository or parent index changed. Parent owns push and features PR creation.

## Completed findings / changelog proposal

- **EXT-001:** Every new lookup aborts and invalidates marketplace work. Marketplace requests capture domain/source, controller and generation; stale successes and failures cannot mutate results, loading state or completion analytics. Full-results callbacks use the captured request domain. Same-domain overlapping searches are covered.
- **EXT-002:** Pending lookups immediately clear raw response, method badge, previous history and registration response state. Failures show an explicit raw-data error. Registration request generations prevent superseded success/error/finally work from replacing current state. Delayed history reads also verify lookup generation before rendering.
- **EXT-003:** Background page/link context-menu handling uses existing marketplace-aware URL extraction before manual normalization, including pageUrl with tab URL fallback. Selected text retains manual normalization and the previous fallback to tab extraction for invalid text. Existing `lib/domain.ts` parsing was reused unchanged.
- Repository `CHANGELOG.md` Unreleased now records these changes.

## Verification

- `npm ci`: installed the committed lockfile and regenerated ignored `.wxt` types. The initial test/typecheck attempt was blocked by missing generated types and stale installed dependencies; no tracked dependency files changed.
- `npm test`: **6 files / 36 tests passed** (20 existing + 16 new).
- `npm run typecheck`: passed.
- `npm run build:all`: passed on final implementation for **Chrome, Edge, Firefox and Safari MV3**.
- `git diff --check origin/main..HEAD`: passed at implementation milestone.
- Regression sensitivity: temporarily substituted only original `origin/main` popup/background source, ran the initial 15 new tests, observed **11 failures / 4 passes**, then restored implementation in `finally`. No index changes were made by the probe. Final suite includes one additional delayed-history regression.
- Tests import the actual popup module and submit/click its real DOM event handlers; background tests invoke its real registered context-menu listener. API, analytics, storage and history collaborators are synthetic; new popup tests reject unexpected fetch calls. No DB, customer domains/events or live provider lookups.
- Adversarial review: read committed implementation and test diff against origin/main, traced abort/generation checks through success/error/finally, context selection precedence and captured link callbacks. **No findings.**

## Touched-files manifest (paths relative to extension repository)

| File | Purpose |
| --- | --- |
| `entrypoints/popup/main.ts` | Request ownership, raw/method reset, captured marketplace links, delayed-history guard |
| `entrypoints/background.ts` | Context-menu URL extraction precedence with selected-text behavior retained |
| `tests/popup.test.ts` | Eight real-handler regression scenarios including parameterized success/error races |
| `tests/background.test.ts` | Eight context-menu regression cases |
| `CHANGELOG.md` | Unreleased remediation entries |
| `docs/audit-remediation-2026-12-01-extension.md` | Lane handoff, evidence and manifest |

## Remaining release checks / boundaries

These are local source fixes, not live acceptance. Installed-extension behavior, real provider responses/CORS, native programmatic-popup behavior/fallback and Safari wrapper/device acceptance remain unverified. Four WXT outputs are ignored local artifacts; tracked Safari native resources were not synchronized because canonical `build:all` does not require that step. A future authorized Safari release must explicitly sync and verify wrapper resources before signing/building. No version bump, ZIP packaging, native archive, store access, uploads, deployments, submissions, pushes or PRs were performed.

`npm ci` reported 18 existing dependency audit advisories (3 moderate, 12 high, 3 critical). Dependency remediation was outside EXT-001/002/003; no automatic audit fix or lockfile modification was applied.

## PR review follow-up

Both CodeRabbit functional comments on PR #11 were confirmed and fixed. Non-HTTP link targets now fall back to the tab/page URL. Optional history save/read failures retain the successful overview, raw response and source badge, display a history-specific warning and record lookup completion rather than failure. Four new actual-handler regressions cover link fallback (including no tab URL) and both history failure paths. Final verification: 40 tests, typecheck and Chrome/Edge/Firefox/Safari builds pass. The original source fixes and installed/native release limitations remain unchanged.
