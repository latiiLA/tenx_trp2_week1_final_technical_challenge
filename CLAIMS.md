# CLAIMS.md

Each claim: confidence + file evidence. Do not reach beyond held-out runs.

| # | Claim | Confidence | Evidence |
|---|-------|------------|----------|
| 1 | Policy is separate from engines; floors apply after `suggest` and task text cannot lower a floor | **high** (code) / **untested on HELDOUT paths** | `plugin/src/decide.ts`, `plugin/src/engines/*`, `POLICY.md`, `plugin/test/decide.test.mjs` |
| 2 | Two engines share one interface and swap via `ROUTE_ENGINE` / `best_engine` without editing POLICY rules | **high** (code) | `plugin/index.ts`, `plugin/policy.yaml` |
| 3 | Every model switch is priced (stay vs switch) before it happens; usage is logged after | **high** (code) / **low** (held-out: no switches observed; cache tok often 0) | `plugin/src/switchCost.ts`, `plugin/src/usage.ts`, scored Best `result.json` |
| 4 | Compaction is treated as a cache reset | **high** (code) / **pending** (no compaction event in short HELDOUT loops) | `plugin/index.ts` `session_compact`, `DESIGN.md` |
| 5 | Best routing on the shared held-out set saves money vs A without unacceptable pass-rate loss | **rejected on current evidence** | Best pass 0/3; A not run — cannot claim savings ([RESULTS.md](RESULTS.md), [MEMO.md](MEMO.md)) |

Update confidences only after new held-out artifacts exist. Fabricated numbers disqualify.
