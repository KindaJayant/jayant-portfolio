# Jayant Singh Bisht

[Portfolio](https://jayantsinghbisht.vercel.app/) · [Résumé](https://jayantsinghbisht.vercel.app/Jayant_Singh_Bisht_Resume.pdf)

Four studies on financial AI, support operations and evaluation. Articles use native HTML disclosure controls. Old URLs redirect to the relevant expanded article.

## Engineering demos

- Import reconciliation handles three unquoted columns, validates INR in integer paise and stages a batch atomically in memory. Stage the corrected batch twice and undo.
- A release gate compares two synthetic suite snapshots. A critical miss blocks release even at 90% accuracy.
- The evidence check validates a fictional revenue claim against structured data without an external financial service.

All three use local state, which resets on refresh. Use fictional examples only.

## Development

Serve the repository root with `python3 -m http.server 4300 --bind 127.0.0.1`. Open http://127.0.0.1:4300 and run `node qa.cjs` with Node 22+ for the logic checks and simulated interaction suite.

Check direct article links, tab order, focus, theme, zoom, mobile widths, print and every PDF after edits. The simulated checks do not cover browser layout. Update résumé copy and corresponding PDFs together. Keep confidential analytics outside the repository.
