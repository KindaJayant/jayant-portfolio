# Jayant Singh Bisht

[Portfolio](https://jayantsinghbisht.vercel.app/) · [Résumé](https://jayantsinghbisht.vercel.app/Jayant_Singh_Bisht_Resume.pdf)

Four studies on financial AI, support operations and evaluation. Articles use native HTML disclosure controls. Old URLs redirect to the relevant expanded article.

## Development

Serve the repository root with `python3 -m http.server 4300 --bind 127.0.0.1`. Open http://127.0.0.1:4300 and run `node qa.cjs` with Node 22+ for the homepage and résumé checks.

Check direct article links, tab order, focus, theme, zoom, mobile widths, print and every PDF after edits. The simulated checks do not cover browser layout. Update résumé copy and corresponding PDFs together. Keep confidential analytics outside the repository.

## Featured projects

- [Indian Banking Observatory](projects/indian-banking-observatory/) compares banks by payment task. [Switch between volume and cases per million customers](https://jayantsinghbisht.vercel.app/projects/indian-banking-observatory/#base) for the five banks with matched FY26 figures.
- [The SIP Calendar](projects/sip-calendar/) compares nine funds using 30,757 daily NAVs. [Check annualised returns, reference funds and inflation scenarios](https://jayantsinghbisht.vercel.app/projects/sip-calendar/#reliability).

The portfolio also serves three browser demos at /projects/ with matching stateless POST functions under /api/. Each repository has a standalone Node server, input fixture and regression tests. DataBridge stores its demo ledger in local browser storage. Incident Atlas and EvalForge keep edits in memory.

- [DataBridge](https://github.com/KindaJayant/databridge)
- [Incident Atlas](https://github.com/KindaJayant/incident-atlas)
- [EvalForge](https://github.com/KindaJayant/evalforge)

For updates, copy the browser files from the corresponding project and adjust the API import to its portfolio engine path. Keep the demos synthetic and rerun node qa.cjs.

## Browser regression tests

From qa/ run npm ci, npx playwright install --with-deps chromium firefox webkit and npm test. The suite runs against a local copy of the site with external resources blocked. It exercises the portfolio and demos at 320, 768 and 1440 pixels, keyboard controls, PDF routes, saved theme, ledger persistence and model release decisions. Local navigation timings are diagnostic only. WebKit coverage does not establish physical iOS compatibility.
