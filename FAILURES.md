# FAILURES.md

Failures seen while wiring / running the **routed harness** on HELDOUT. Match to [PREDICTIONS.md](PREDICTIONS.md) where a scenario fits.

| When | Symptom | Trace / run | Matches prediction? | Notes |
|------|---------|-------------|---------------------|-------|
| 2026-12-12 | Gemini Free Tier 429 (~5 RPM) mid-agent; reward 0 | `runs/Best/...T18-29-07` (copier, Gemini) | No (infra quota) | Agent never finished fix; verifier correctly scored 0 |
| 2026-12-12 | Groq 400 `property '_routed_harness' is unsupported` | `runs/Best/...T18-43-58` (copier) | No (our wire bug) | Plugin injected debug field into provider payload; **fixed** (same-provider rewrite only) |
| 2026-12-12 | Agent short-circuits / tool schema errors; reward 0 | `...T18-47-52` copier, `...T18-49-05` hermes, `...T19-44-10` ytmusicapi | No | Groq 120b explored but did not land fail_to_pass |
| 2026-12-12 | Docker compose build fails installing `uv` (HTTP/2 curl) | fusesoc `...T19-20-09`, pyinfra `...T19-42-26` | No (Harbor/network) | Base `sweb.eval` images present; agent env layer rebuild flaky |
| 2026-12-12 | B/hermes agent hung on `grep -R "onboarding"` >45m | `runs/B/...T19-57-36` | No | Killed container; no reward |
| — | Policy field rename → floor ignored | — | **policy-field-drift** | **Not observed** on held-out |
| — | Usage meter wrong cache field → bad switch $ | cache tokens reported 0 on Groq trials | **usage-field-drift** partial risk | No evidence of wrong *schema rename*; Groq may simply not expose cache the way policy expects |
| — | Auth fallback skips `tier_floor` | — | **fallback-skips-floor** | **Not observed** |

## Brier score (Saturday)

Against PREDICTIONS.md probabilities and whether each **predicted plugin failure class** occurred on held-out / Final runs:

| Scenario | p | occurred (0/1) | (p−o)² |
|----------|---|----------------|--------|
| policy-field-drift | 0.50 | 0 | 0.2500 |
| usage-field-drift | 0.55 | 0 | 0.3025 |
| fallback-skips-floor | 0.45 | 0 | 0.2025 |
| **Mean Brier** | | | **0.2517** |

**Misses:** Predicted schema/reader bugs did not show up; real pain was provider quota, an own payload bug (fixed), model non-solve, and Docker uv installs. Over-predicted plugin-schema failures relative to this slice.
