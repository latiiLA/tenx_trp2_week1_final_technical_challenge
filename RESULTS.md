# RESULTS.md

Figures for configurations **A**, **B**, and **Best** on every id in [HELDOUT.md](HELDOUT.md) only. Every number must follow from `runs/` and `traces/`.

**Pinned platform:** Pi `@earendil-works/pi-coding-agent@1.9.1` · Harbor `0.28.0` · adapter `pi_harbor_adapter:PiAgent` (local checkout `tools/pi-harbor-adapter`)  
**Best engine:** `rules` (`ROUTE_ENGINE=rules`, `ROUTE_START_TIER=T2`)  
**Pool:** A = `google/gemini-3.8-flash` · B = `groq/openai/gpt-oss-20b` · Best = `groq/openai/gpt-oss-120b` (two providers)  
**Dataset:** Harbor Hub `swe-rebench` tasks (leaderboard)  
**As of:** 2026-12-12 (updated) — Best 3/5 scored; **B started** (copier scored); A not run

| task_id | config | passed | cost_usd (trial) | cache_hit_rate | wall_clock_s | switches | run_path |
|---------|--------|--------|------------------|----------------|--------------|----------|----------|
| nesquena__hermes-webui-330_interface | A | — | — | — | — | — | _not run_ |
| nesquena__hermes-webui-330_interface | B | hung | — | — | ~2700+ (killed) | — | `runs/B/B-nesquena__hermes-webui-330_interface-2026-12-12T19-57-36` (agent stuck on `grep -R`; killed) |
| nesquena__hermes-webui-330_interface | Best | 0 | 0.000599 | 0 (0/1725 cache tok) | 69 | 0* | `runs/Best/Best-nesquena__hermes-webui-330_interface-2026-12-12T18-49-05` |
| pyinfra-dev__pyinfra-1679_interface | A | — | — | — | — | — | _not run_ |
| pyinfra-dev__pyinfra-1679_interface | B | — | — | — | — | — | _not run_ |
| pyinfra-dev__pyinfra-1679_interface | Best | exception | — | — | 88 | — | `runs/Best/Best-pyinfra-dev__pyinfra-1679_interface-2026-12-12T19-42-26` (Docker `uv` install failed) |
| copier-org__copier-2646 | A | — | — | — | — | — | _not run_ |
| copier-org__copier-2646 | B | 0 | ~0 (tool-JSON parse fail; 0 tok billed in result) | 0 | 35 | 0 | `runs/B/B-copier-org__copier-2646-2026-12-12T19-56-44` |
| copier-org__copier-2646 | Best | 0 | 0.001774 | 0 (0/3781 cache tok) | 63 | 0* | `runs/Best/Best-copier-org__copier-2646-2026-12-12T18-47-52` |
| olofk__fusesoc-776_interface | A | — | — | — | — | — | _not run_ |
| olofk__fusesoc-776_interface | B | — | — | — | — | — | _not run_ |
| olofk__fusesoc-776_interface | Best | exception | — | — | 1325 | — | `runs/Best/Best-olofk__fusesoc-776_interface-2026-12-12T19-20-09` (Docker `uv` install failed) |
| sigma67__ytmusicapi-909_interface | A | — | — | — | — | — | _not run_ |
| sigma67__ytmusicapi-909_interface | B | — | — | — | — | — | _not run_ |
| sigma67__ytmusicapi-909_interface | Best | 0 | 0.001435 | 0 (0/1687 cache tok) | 193 | 0* | `runs/Best/Best-sigma67__ytmusicapi-909_interface-2026-12-12T19-44-10` |

\*Best started on T2 (Groq 120b); no cross-tier switch observed in these short failed/incomplete agent loops. `cost_per_pass` is undefined when `passed=0`.

## Summary (Best only)

| Metric | Value | Evidence |
|--------|-------|----------|
| Scored trials | 3 / 5 | reward.txt present |
| Pass rate (scored) | 0 / 3 | all `fail_to_pass_ok=false`, `pass_to_pass_ok=true` |
| Env exceptions | 2 / 5 | fusesoc, pyinfra — Harbor agent image build (`curl` uv 0.7.13) |
| A/B | 0 / 10 | not started |

## Notes

- Earlier Gemini Best/copier hit free-tier **5 RPM 429**; those runs are superseded by Groq Best paths above for scoring claims.
- First Groq attempt aborted with `property '_routed_harness' is unsupported` — fixed in `plugin/index.ts` before the scored Groq trials listed here.
- Do not invent A/B numbers. Fill those rows only after Harbor artifacts exist.
