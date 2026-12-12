# CLAIMS.md

Each claim: confidence + file evidence. Do not reach beyond held-out runs.

| # | Claim | Confidence | Evidence |
|---|-------|------------|----------|
| 1 | Policy is separate from engines; floors apply after `suggest` and task text cannot lower a floor | **high** (code) / **pending** (held-out) | `plugin/src/decide.ts`, `plugin/src/engines/*`, `POLICY.md`, unit tests in `plugin/test/decide.test.mjs` |
| 2 | Two engines share one interface and swap via `ROUTE_ENGINE` / `best_engine` without editing POLICY rules | **high** (code) | `plugin/index.ts`, `plugin/policy.yaml` |
| 3 | Every model switch is priced (stay vs switch) before it happens; usage is logged after | **high** (code) / **pending** (traces vs provider) | `plugin/src/switchCost.ts`, `plugin/src/usage.ts`, `traces/` |
| 4 | Compaction is treated as a cache reset | **high** (code) / **pending** (trace) | `plugin/index.ts` `session_compact`, `DESIGN.md` |
| 5 | Best routing on the shared held-out set saves money vs A without unacceptable pass-rate loss | **none until RESULTS** | `RESULTS.md`, `runs/`, `traces/` |

Update confidences only after held-out evidence exists. Fabricated numbers disqualify.
