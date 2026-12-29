# The SIP Calendar

[Read the study](https://jayantsinghbisht.vercel.app/projects/sip-calendar/)

Should a fund app highlight the calendar date that produced the most wealth in the previous interval? The app evaluates that choice out of sample. An investor selects a fund, a benchmark date and a horizon. Each bar is one start month. The ledger shows the actual observation dates used for hypothetical purchases.

## Replicate

Run `node projects/sip-calendar/test.mjs` from the repository root. Serve the root over HTTP to run the explorer. No keys, customer records or model calls are required. The four daily CSV files are pinned MFapi observations for scheme IDs 120716, 120684, 119132 and 118778 from January 2013 through November 2026. Run `python3 build.py` here to fetch again. Inspect differences before updating because historical corrections can change results.

Every month uses the first available price on or after the target day, from 1 through 25. The model rejects incomplete schedules. Buy fractional units with ₹5,000 each month and value them at the final monthly close. For a horizon H, compare all 25 dates over H months and keep the earliest maximiser. Start again from zero for the next H months. The effect is 100 × (selected ending balance / benchmark ending balance − 1). These are balance differences, not annualised returns.

At 36 months versus day 5, the UTI Nifty 50 pick wins 38 of 96 windows, HDFC Gold wins 81, ICICI Prudential Nifty Next 50 wins 63 and Nippon India Small Cap wins 53. Windows overlap. No independent trial count, forecasts or realised customer outcomes are implied. See the study for product implications, limitations and external links.
