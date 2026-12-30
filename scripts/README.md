# Monthly research refresh

Run `python3 scripts/refresh.py /tmp/new-study-snapshot` with Python 3.9+, curl and a new destination. The monthly GitHub Actions run stages nine MFapi histories and Payments Report’s top 50 sending and receiving banks plus six monthly trend series. Its downloadable artifact includes source hashes, periods, row counts, revisions to existing prices and percentage discrepancies. It never changes the published analysis.

Before publication, compare the archive against the prior month. Investigate revised NAVs and banks whose displayed categories differ from 100% by more than 0.02 percentage points. Never fill the residual with an invented failure category. Review the dated narrative, study limits, historical cohort, downstream tests and charts before changing the release cutoff. Bank complaint, ATM and brokerage data have separate release calendars and require separate reviews.

## Usability sessions

Invite volunteers through the feedback links. Keep scheduling replies private. Get consent before taking anonymised notes. Do not record screens, collect account details or request financial records.

1. Ask when the participant last encountered a similar decision. Use sample data only.
2. Banking task — choose a bank for sending money and then for receiving it. Ask which evidence changed their decision. Check whether they distinguish typical declines from the worst month.
3. SIP task — compare two funds using the same monthly budget and horizon. Ask them to find a losing start and explain what overlapping periods mean.
4. Record unassisted completion, time, first wrong turn and one paraphrased observation per task. Separate assisted attempts and withdrawals. Ask which information they still need.
5. Prioritise repeated errors and single high-consequence misunderstandings. Retest the change with new volunteers. Report counts with denominators and selection limits. Keep email addresses and raw notes out of Git.

## Traffic measurement

The portfolio and the three main study pages use Vercel Web Analytics on the production hostname. The loader skips browser automation, Global Privacy Control and Do Not Track, removes URL queries and fragments and sends no custom events. The vendored module comes from @vercel/analytics 2.0.1 (dist/index.mjs without its source map comment). Page views include repeat visits and may include manual QA. A visit does not establish completion or usefulness. Compare visits and voluntary feedback separately.
