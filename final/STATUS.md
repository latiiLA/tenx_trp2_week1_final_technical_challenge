# Week 1 Final — status checklist

Due **Saturday 20:00 UTC** (70%). Interview with Parrot after submit.

| # | Deliverable | Path | Status |
|---|-------------|------|--------|
| 1 | Plugin + install/run commands | `plugin/`, root `README.md` | **Built** (7/7 unit tests pass); Harbor `0.28.0` + adapter synced — needs smoke + keys |
| 2 | Policy | `POLICY.md`, `plugin/policy.yaml` | **Done** v1.0.0-final |
| 3 | Design ≤2p | `DESIGN.md` | **Done** (timing test pending live trace) |
| 4 | Held-out ids | `HELDOUT.md` | **Done** — 5 shared leaderboard ids |
| 5 | Run outputs A/B/Best | `runs/` | **Blocked** — API keys + Docker base-image pull (smoke timed out at 30m) |
| 6 | Decision records | `traces/` | **Blocked** — produced by Best runs |
| 7 | Results table | `RESULTS.md` | Rows scaffolded for all 5 × A/B/Best |
| 8 | Failures + Brier | `FAILURES.md` | Stub — after runs |
| 9 | Claims + gaps | `CLAIMS.md`, `KNOWN_GAPS.md` | Drafted |
| 10 | Memo | `MEMO.md` | Draft — recommendation after RESULTS |
| — | Predictions (frozen at interim) | `PREDICTIONS.md` | **Frozen** — do not edit |

## Next actions (order)

1. **Set `ANTHROPIC_API_KEY` + `OPENAI_API_KEY` in the shell** (see `final/BLOCKERS.md`).
2. Prefer Docker Desktop memory ≥12 GB; script already overrides task memory to 5500 MB.
3. Wait for / finish pre-pull of `swerebench/sweb.eval.*` images (`runs/_base_images.txt`).
4. Run A, B, Best: `.\scripts\run-harbor.ps1 -Config Best` (then A, then B).
5. Fill `RESULTS.md` / `FAILURES.md` / `MEMO.md` from artifacts only; submit + Parrot prep.
