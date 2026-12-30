# The SIP Calendar

[Read the study](https://jayantsinghbisht.vercel.app/projects/sip-calendar/)

Should a fund app highlight the calendar date that produced the most wealth in the previous interval? The app evaluates that choice out of sample. An investor selects a fund, a benchmark date and a horizon. Each bar is one start month. The ledger shows the actual observation dates used for hypothetical purchases.

## Replicate

Run `node projects/sip-calendar/test.mjs` from the repository root. Serve the root over HTTP to run the explorer. No keys, customer records or model calls are required. The nine daily CSV files are pinned MFapi observations for scheme IDs 120716, 120684, 119132, 118778, 118955, 118989, 119598, 119707 and 119063 from January 2013 through November 2026. Run `python3 build.py` here to fetch again. Inspect differences before updating because historical corrections can change results.

Every month uses the first available price on or after the target day, from 1 through 25. The model rejects incomplete schedules. Buy fractional units with ₹5,000 each month and value them at the final monthly close. For a horizon H, compare all 25 dates over H months and keep the earliest maximiser. Start again from zero for the next H months. The effect is 100 × (selected ending balance / benchmark ending balance − 1). These are balance differences, not annualised returns.

At 36 months versus day 5, the UTI Nifty 50 pick wins 38 of 96 windows, HDFC Gold wins 81, ICICI Prudential Nifty Next 50 wins 63 and Nippon India Small Cap wins 53. Windows overlap. No independent trial count, forecasts or realised customer outcomes are implied. See the study for product implications, limitations and external links.

## Fund comparison

The dashboard uses 30,757 unique within-scheme dated observations over 167 months. It compares a common investment window, rolling nominal loss counts and monthly closing NAV drawdown. Skipped contributions stay in zero-interest cash. Run test.mjs to reproduce all five horizons and check that changing the instalment does not change the loss frequency.

### Annualised performance

The returns panel solves the dated cash-flow equation using bounded Newton steps with a bisection fallback with actual days / 365. A second calculation discounts the flows back to the first purchase and checks that net present value is within ₹0.001 of zero for every day-five window across nine funds and five horizons. Reference funds are investable proxies with their own fees and NAV calendars. Inflation is a user-selected scenario. Real return = (1 + XIRR) / (1 + inflation) − 1. Windows overlap and the benchmark comparison excludes ties from wins.

Run `node test.mjs` to reproduce the checks.

### How consistent was the difference?

The information ratio compares monthly NAV returns with the selected reference fund. Annualised active return is 12 times the mean monthly difference. Tracking error is the sample standard deviation of those differences times √12. Zero tracking error leaves the ratio undefined. This measures fund behaviour independently of contribution timing. The reference is another fund, not a total-return index.

```mermaid
flowchart LR
  NAV[Matched NAV dates] --> R[Monthly returns]
  R --> D[Fund minus reference]
  D --> IR[Information ratio]
  NAV --> C[Dated cash flows]
  C --> X[Investor XIRR]
```
