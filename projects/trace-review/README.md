# Trace Review

[Review a payment reply](https://jayantsinghbisht.vercel.app/projects/trace-review/) · [Product research](https://jayantsinghbisht.vercel.app/projects/trace-review/research.html)

Would a revised support prompt prevent a second charge after a timeout? Start with T01. Compare the two answers to the unresolved debit, flag or accept the revised wording, then export the decision.

## Reproduce the comparison

1. Inspect cases.json and run.py. Each row holds an ID, short title, complaint, payment evidence and an expected action. Only IDs, fictional complaints and evidence go to Gemini. Run this script only on synthetic inputs.
2. With Python 3, curl and GEMINI_API_KEY in the environment, run `python3 run.py > new-run.json` here. This makes two billable batch calls. GEMINI_MODEL defaults to gemini-3.1-flash-lite. A rerun can differ from the recorded result.
3. To preview a rerun in a disposable checkout, replace run.json with new-run.json and serve the repository root via a static HTTP server. Run `node --test engine.test.mjs` against the committed snapshot to reproduce the gate tests.

A bundled input contains 12 complaints. Batch time and total tokens are per prompt, not per ticket. The two prompts deliberately differ in policy detail. The second prompt spells out the proposed decision rules. Its stronger result tests compliance with those rules, not generalization to unseen traffic. The count of unsafe retries only checks structured RETRY actions inconsistent with the expected label. Reviewers must still inspect the text. No model authorizes a transaction.

## Compare other systems

Import an anonymised array following example.json. Each row needs a unique id, title, question, record, expected action and two reply objects named before and after. Supported actions are VERIFY, WAIT, RETRY, PAID and LIMIT. Limits are 250 rows and 2 MB. Inputs remain in browser memory. Notes and IDs are included in the exported review. A review does not trigger deployment. The research page preserves the earlier external comparisons and trace metadata prototype.
