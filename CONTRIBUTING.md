# Contributing

## What helps most, in order

1. **Phrasings in your language.** The check recognises disclosure wording in
   24 languages, and real widgets phrase things in ways we haven't seen. Open
   a "Missing disclosure phrasing" issue — say whether each phrase is a clear
   disclosure (goes in `STRONG`) or a product-name hint (goes in `WEAK`).
2. **A site where the verdict was wrong.** Real pages beat fixtures. Open a
   "Wrong or unhelpful verdict" issue with the vendor and, if public, the URL.
3. **A chat vendor we don't fingerprint.** Add it to `VENDORS` with a regex
   that matches its script or frame URL, and mark it `hosted: true` if it
   renders in a cross-origin frame (almost all do).
4. **Bug fixes.** Small and focused.

## The scope rule

This does one thing: tell a site owner whether their own page shows the
Article 50 notice. It will stay a single ES5 file, make no network requests,
and have no backend. Proposals for a server, telemetry, scanning other
people's sites, or a browser extension will be declined here — the last one
is a real upgrade path, but it is a different project with different
obligations.

## Setup

```bash
npm install
npx playwright install chromium
npm run build && npm test
```

## Before you open a PR

- `npm run lint` passes — ES5 only in `src/`: no arrows, `const`/`let`,
  template literals, spread, classes, `async`/`await`, `?.` or `??`
- you ran `npm run build` and committed the updated `index.html`
  (`npm run check` is what CI runs; it fails on drift)
- `npm test` passes, including the zero-network assertion
- if you changed a verdict, add or update a fixture in `test/fixtures/`
- no runtime dependency

## Releasing (maintainers)

1. Bump the version in `package.json`, the banner comment and `VERSION` in
   `src/kalby-check.js` (the build refuses to run if they disagree).
2. `npm run build`, commit.
3. Add a `CHANGELOG.md` entry.
4. Create a GitHub release with tag `vX.Y.Z` and attach `dist/kalby-check.min.js`.
