# Changelog

## 1.0.0 — 2026-09-03

First public release.

- Five verdicts: disclosure found, none found, unclear, sealed cross-origin
  widget, no widget on this page — plus recognition of an installed
  kalby.disclose (by the `window.KalbyDisclose` object, so self-hosted copies
  under any filename are detected).
- Disclosure phrasings in all 24 official EU languages; weak "virtual
  assistant" / "powered by AI" phrasings route to *unclear*, never *found*.
- Fingerprints for Intercom, Zendesk, Tidio, Crisp, HubSpot, Drift, LiveChat,
  Tawk.to, Botpress, Voiceflow, Chatbase.
- Panel in the kalby. identity, following the system light/dark preference.
- The free fix points at the published widget:
  `cdn.jsdelivr.net/gh/kalbydot/kalby.disclose@1.0.0/src/kalby-disclose.js`.
- Landing page embeds the built bookmarklet; `npm run check` fails CI when the
  page drifts from the source.
- Scenario suite runs the shipped bookmarklet against one fixture per verdict
  and fails on any network request.

Known limitations: hosted widgets in cross-origin frames cannot be read (by
design of the browser); the check names the vendor and defers to the person.
