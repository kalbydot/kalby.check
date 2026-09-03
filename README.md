# kalby.check

**Is your AI notice there?** A bookmarklet that checks your own website for the
EU AI Act Article 50 disclosure — in your own browser, on your own page.
No server, no account, no network requests.

**→ Get it: https://kalbydot.github.io/kalby.check/**

## What it does

Article 50(1) of the AI Act says people must be told when they are interacting
with an AI system, unless that is already obvious. Most sites that need the
notice have a chat widget. kalby.check finds the widget on the page you are
looking at, reads its greeting where the browser allows, and gives you one of
five verdicts:

| Verdict | Meaning |
|---|---|
| Disclosure found | The widget says visitors are talking to an AI, in any of the 24 official EU languages |
| No disclosure found | A widget is present and its visible text contains no such statement |
| Unclear disclosure | Words like "virtual assistant" or "powered by AI" — a product name, not a disclosure |
| Widget found, but its text is sealed off | A hosted widget in a cross-origin frame; the check names the vendor and asks you to look yourself |
| No chat widget found on this page | Try the page where your assistant actually lives |

If [kalby.disclose](https://github.com/kalbydot/kalby.disclose) is already
installed, the check says so and stops. If a notice is missing, the panel offers
that widget as the free fix.

## Use it

1. Open https://kalbydot.github.io/kalby.check/ and drag the button to your
   bookmarks bar (or follow the manual-install section on a phone).
2. Go to your own website, on the page with the chat.
3. Click the bookmark. Click it again to close the panel.

## The honest limitation

Hosted widgets — Intercom, Zendesk, Tidio, Crisp, HubSpot, Drift, LiveChat,
Tawk.to and the AI chatbot platforms — render inside a **cross-origin iframe**.
The browser's same-origin policy prevents any script on the page from reading
inside it. That is the browser protecting you, not a bug, and no client-side
tool can get around it. For those setups the check identifies the vendor,
tells you plainly that it could not read the text, and asks you to open the
chat and read the first message yourself.

It is a helper for your own assessment, not a certificate of compliance, and
not legal advice.

## Privacy

Nothing leaves the browser. The scenario suite launches the shipped
bookmarklet and **fails if it makes a single network request**. The only way
anything gets out is the *Copy result* button, which puts a short text summary
on your own clipboard — and you press it.

## Repository layout

```
src/kalby-check.js      readable source (ES5, one file, no dependencies)
index.html              the landing page; the built bookmarklet is embedded in it
scripts/build.mjs       minify -> javascript: URL -> embed into index.html  (--check verifies)
scripts/check-es5.mjs   syntax guard, comment-aware
test/scenarios.mjs      Playwright suite: one fixture per verdict + zero-network assertion
test/fixtures/          the fixture pages
```

## Develop

```bash
npm install
npx playwright install chromium   # once
npm run build                     # rebuild the bookmarklet and re-embed it in index.html
npm test                          # run the shipped bookmarklet against the fixtures
npm run check                     # CI: fail if index.html doesn't match src/
```

The page embeds the built code, so **every change to `src/` must be followed by
`npm run build`** and the resulting `index.html` committed. CI refuses a page
that has drifted from its source.

## Hosting your own copy

`index.html` is the whole deployment. Put it on any static host. If you serve it
under a different brand, see [TRADEMARKS.md](TRADEMARKS.md).

## Licence

MIT — see [LICENSE](LICENSE). The Kalby name and wordmark are not part of the
licence; [TRADEMARKS.md](TRADEMARKS.md) explains what we ask of forks.
Contributions: [CONTRIBUTING.md](CONTRIBUTING.md). Security:
[SECURITY.md](SECURITY.md).
