# Security policy

## Reporting

Email **hello@kalby.eu**. Please don't open a public issue for a
vulnerability. We'll acknowledge within two business days.

## Scope

A bookmarklet runs with the privileges of the page it is clicked on, so the
question is whether *our* code can be made to do something the person did not
ask for.

**In scope**
- Cross-site scripting through page content we render into the panel — widget
  text, vendor names, anything read from the host page must be escaped
- Any network request made by the bookmarklet. The test suite asserts zero;
  a way to make it send data anywhere is a vulnerability
- The `Copy result` payload containing more than the documented fields
- A landing page (`index.html`) that embeds code different from `src/` — CI
  checks this, but a bypass would be serious

**Out of scope**
- Vulnerabilities in the site the person runs the check on
- Wrong verdicts and missing phrasings — those are issues, not vulnerabilities
- The inherent fact that a bookmarklet is code the person chose to run on their
  own page; that is what a bookmarklet is, and the page says so

## For people hosting a copy

Serve `index.html` over HTTPS. The bookmarklet is embedded, so there is no
external script to pin; what a person drags is exactly what is in the file.
