# Week 1 Final — status checklist

Due **Saturday 20:00 UTC** (70%). Interview with Parrot after submit.

| # | Deliverable | Path | Status |
|---|-------------|------|--------|
| 1 | Plugin + install/run commands | `plugin/`, root `README.md` | **Done** (7/7 unit tests); Harbor Pi via `skip_install` + Linux bundle |
| 2 | Policy | `POLICY.md`, `plugin/policy.yaml` | **Done** (Gemini + Groq pool) |
| 3 | Design ≤2p | `DESIGN.md` | **Done** |
| 4 | Held-out ids | `HELDOUT.md` | **Done** — 5 shared leaderboard ids |
| 5 | Run outputs A/B/Best | `runs/` | **Partial** — Best 3 scored (0 pass) + 2 env exceptions; **A/B not run** |
| 6 | Decision records | `traces/` | **Thin** — smoke JSONL; Best agent loops short |
| 7 | Results table | `RESULTS.md` | **Filled from Best artifacts**; A/B marked not run |
| 8 | Failures + Brier | `FAILURES.md` | **Filled** — mean Brier ≈ 0.25 |
| 9 | Claims + gaps | `CLAIMS.md`, `KNOWN_GAPS.md` | **Updated** |
| 10 | Memo | `MEMO.md` | **Done** — kill-switch / no “routing pays” claim |
| — | Predictions (frozen at interim) | `PREDICTIONS.md` | **Frozen** — do not edit |
| — | GitHub | `tenx_trp2_week1_final_technical_challenge` | **Pushed** Final-only tree |

## Still open

1. Run **A** then **B** on all 5 HELDOUT ids (or document permanent blocker).
2. Stabilize Harbor agent image build (`uv` curl) for fusesoc + pyinfra.
3. Optional: longer Best retries if pass rate must be demonstrated (not required to invent wins).
