# Indian Banking Observatory

[Explore the study](https://jayantsinghbisht.vercel.app/projects/indian-banking-observatory/)

The decision is which bank to shortlist for a particular task. This analysis does not combine service sentiment, ATM counts and payment outcomes into a composite score.

## Reproduce the snapshot

Serve the portfolio root with a static HTTP server. Open /projects/indian-banking-observatory/. The client joins context.json with the November 2026 sending and receiving tables in ../second-attempt/banks.csv. It takes the midpoint of the sixth and seventh sorted monthly technical decline rates from ../second-attempt/trends.csv and converts percentage points into declines per 10,000 attempts. The 83-month analysis and selection logic are in ../second-attempt/history.csv and ../second-attempt/backtest.mjs.

All nine senders have 83 months of history. On 30 December 2026 I added the three missing histories. Axis displaced HDFC for the median monthly decline rate. The original six were the largest November senders. Axis, ICICI and Kotak are additional private banks selected for comparison. This selection can bias historical results. One month of receiving data cannot establish a durable lead.

### Source ledger, 29 December 2026

- [Payments Report, NPCI bank series](https://payments.report/data/upi/banks.json) — remitter, beneficiary and td_trend. Published percentages rounded to two decimals.
- [RBI cash infrastructure via Payments Report](https://payments.report/data/csv/atms-and-pos-by-bank-latest-month.csv) — atm_total and atm_offsite, November 2026. The latest file rolls forward. Use context.json for the snapshot.
- [NPCI downtime series via Payments Report](https://payments.report/data/extra/t_upi_dt.json) — append YYYY-MM.json to the returned directory for each month from December 2025 to November 2026. Match names case-insensitively after stripping Ltd. Exclude credit card variants. Null means absent from that month's table. The hours array is chronological.
- These RBI and NPCI extracts via [Payments Report](https://payments.report/data) are adapted under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Changes include bank name normalization, selection of fields, period filters and rates per 10,000.
- [RBI Ombudsman report, Appendix 1.5](https://rbi.org.in/scripts/PublicationsView.aspx?id=24129) — complaints against banks only, not all regulated entities. The chart uses mobile/electronic counts and their published share of all bank complaints.
- [Bank annual report comparison](https://emicalculator.app/banks/india/complaints/) — escalations in FY25 and FY26. Missing Union Bank coverage stays null. Counts are not normalized for customer base.
- voices.json links every paraphrase to the relevant public thread or article. These accounts illustrate problems, not prevalence. A thread can contain opposing views. No review text was used to score banks.

The study proposes an experiment. No checkout conversion, complaint reduction or live service status is inferred from these data.

## Broker complaints

The separate SCORES 2.0 view transcribes NSE member pages for 2516, 397, 2513 and 346. Each link is in the export. The visible extract did not expose calendar headings. P1 to P6 use continuity of opening and pending counts. brokers.mjs rejects broken chains and inconsistent balances. No inference about customer prevalence or resolution quality is possible.

### Size adjustment

At #base, switch between FY26 ombudsman escalations and cases per million reported customers at March 31, 2026. Five banks have matched inputs in this study. Each bank name links to the underlying customer figure. The annual flow divided by a rounded year-end stock is descriptive. HDFC and PNB denominators are lower bounds. Coverage, active status and the count of unique complainants vary or are unknown.

Run `node render.mjs` here after updating the bank snapshot to regenerate the opening comparison. Run `node render.mjs --check` to verify it matches the data.

### Does one unusual month change the comparison?

Pair each bank with the other in the same calendar month. Count lower technical declines and ties separately. Remove one month at a time and check the sign of the difference between the two bank medians across all twelve omissions. This checks sensitivity to a single month. Rounded published rates can conceal small differences and the twelve months do not establish future performance.

```mermaid
flowchart LR
  A[NPCI monthly rates] --> B[Match sender banks by month]
  B --> C[Lower rate or tie]
  B --> D[12 leave-one-out samples]
  D --> E[Compare median directions]
```
