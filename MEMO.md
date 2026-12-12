# MEMO — to Copperline VP of Engineering

**Recommendation:** _Pending held-out RESULTS — do not ship a “routing pays” claim until A/B/Best numbers exist. Default stance: keep the router behind a kill switch and treat savings as unproven._

## What we built

A Pi plugin (`routed-harness`) that separates a readable policy (`POLICY.md` / `plugin/policy.yaml`) from swappable decision engines. Every switch is priced against the warm cache before it happens. Engineers get `/route` explanations, end-of-task receipts, and `/route off` to pin configuration A.

## What routing saved and cost (held-out)

| | Pass rate | Cost / pass | Switches |
|--|-----------|-------------|----------|
| A (strong pin) | _TBD_ | _TBD_ | 0 |
| B (cheap pin) | _TBD_ | _TBD_ | 0 |
| Best (plugin) | _TBD_ | _TBD_ | _TBD_ |

Fill only from `RESULTS.md` after Saturday runs. If Best does not beat A on cost at acceptable quality, the honest answer is that routing does not pay on this slice — say that.

## What an engineer will see

- `/route` — latest decisions in plain words (engine advice, policy rule, stay vs switch $)
- Receipt — model mix, cost, cache hit rate, estimated cost if pinned to A (**estimate**)
- JSONL under `traces/` for audit

## How to turn it off

`/route off` — returns Pi to configuration A (strongest pool model, default effort). Remains off until `/route on`.
