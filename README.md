# Blood Type Culture Cards

A compact, privacy-conscious entertainment page that places popular A/B/O/AB personality folklore beside its scientific boundary.

## Product contract

- Four direct choices open a culture card. No percentile, timer, health advice, compatibility rating, or fabricated social proof.
- Label-free play: twelve folklore lines in one fixed mixed order, three per blood type story, picked as "me / not me", then an optional blood type. The result shows real counts (such as 2 of 3), the exact lines picked and missed, what the combination says, and why broad lines fit many people. It always says a match does not confirm blood type theory.
- `read()` in `js/play.js` is a pure function: the same picks always give the same texts. No randomness.
- The selected blood type and every pick stay in browser memory and are never sent in analytics, stored, or added to share text or URLs.
- Twelve locale files provide the full shell, all four cards and every play text.
- One Auto Ads loader; Google controls placement and paid-impression measurement.
- Stage analytics only: view, first card open, successful share, restart, allowlisted related click, plus `test_start` and `test_complete` without any picks.
- Sources: a 10,000+ participant survey and a smaller study showing why isolated findings need cautious interpretation.

## Files

- `index.html` — semantic app shell and research links
- `css/style.css` — responsive presentation
- `js/app.js` — cards, sharing and stage-only measurement
- `js/play.js` — label-free play: lines, reading and screens
- `js/i18n.js` + `js/locales/*.json` — 12-language copy
- `sw.js` — app-scoped network-first cache

Run the repository-level blood-type verifier and quality gate before deployment.
