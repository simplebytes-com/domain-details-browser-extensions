# Contributing

## Setup

```bash
npm install
npm run dev
# or
npm run dev:firefox
```

WXT opens a development browser with hot reload.

## Required checks

```bash
npm run typecheck
npm test
npm run build:all
```

Add Vitest coverage for domain parsing, marketplace-lander adapters, API normalization, history, or attributed links when changing those areas. Test Chrome and Firefox manually. Safari-facing changes must also be tested in the generated Xcode wrapper.

Do not introduce always-on content scripts, blanket site permissions, remote executable code, or analytics fields containing domains, full page URLs, page titles, or lookup responses.

## Release

1. Update `version` in `package.json` and run `npm install --package-lock-only`.
2. Add release notes to `CHANGELOG.md`.
3. Run all required checks and `npm run zip:all`.
4. Inspect generated manifests and complete [docs/STORE_SUBMISSION.md](docs/STORE_SUBMISSION.md).
5. Commit, tag `vX.Y.Z`, and push the tag. The release workflow attaches the browser archives to a GitHub release.

Use conventional commits such as `feat:`, `fix:`, `test:`, `docs:`, and `chore:`.
