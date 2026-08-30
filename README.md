# Blood Type Culture Cards

A compact, privacy-conscious entertainment page that places popular A/B/O/AB personality folklore beside its scientific boundary.

## Product contract

- Four direct choices; no quiz, score, percentile, timer, health advice, compatibility rating, or fabricated social proof.
- The selected blood type stays in browser memory and is never sent in analytics or share URLs.
- Twelve locale files provide the full shell and all four cards.
- One Auto Ads loader; Google controls placement and paid-impression measurement.
- Stage analytics only: view, first card open, successful share, restart, and allowlisted related click.
- Sources: a 10,000+ participant survey and a smaller study showing why isolated findings need cautious interpretation.

## Files

- `index.html` — semantic app shell and research links
- `css/style.css` — responsive presentation
- `js/app.js` — interaction and stage-only measurement
- `js/i18n.js` + `js/locales/*.json` — 12-language copy
- `sw.js` — app-scoped network-first cache

Run the repository-level blood-type verifier and quality gate before deployment.
