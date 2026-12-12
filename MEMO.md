# MEMO — to Copperline VP of Engineering

**Recommendation:** Keep the router behind `/route off` (kill switch). On this HELDOUT slice, **Best has not demonstrated savings or pass-rate wins vs a strong pin** — A/B were not completed, and scored Best trials are **0/3 pass**. Do not ship a “routing pays” claim from these numbers.

## What we built

A Pi plugin (`routed-harness`) that separates readable policy (`POLICY.md` / `plugin/policy.yaml`) from swappable engines. Switch-cost is estimated before model changes; `/route` explains decisions; JSONL traces + receipts support audit. Pool uses **Google Gemini (A/T3)** and **Groq (B/T1 + Best/T2)** for ≥2 providers and ≥3× published input price.

## What routing saved and cost (held-out)

| | Pass rate | Cost / scored trial (usd) | Switches |
|--|-----------|---------------------------|----------|
| A (strong pin) | _not run_ | _not run_ | — |
| B (cheap pin) | _not run_ | _not run_ | — |
| Best (plugin) | **0 / 3** scored (2 env exceptions) | ~0.0006–0.0018 | 0 observed |

Source: [RESULTS.md](RESULTS.md). Cost-per-pass is undefined at 0 passes. Honest reading: **routing did not pay on this incomplete slice**.

## What broke outside the model

- Gemini free-tier RPM killed long agent loops.
- Our `_routed_harness` debug field broke Groq (fixed).
- Harbor agent image builds flaked on `uv` download for 2/5 tasks.

## What an engineer will see

- `/route` — latest decisions (engine advice, policy rule, stay vs switch $)
- Receipt — model mix, cost, cache hit rate, estimated cost if pinned to A (**estimate**)
- JSONL under `traces/` when Best produces them

## How to turn it off

`/route off` — pins configuration A until `/route on`.
