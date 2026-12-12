# RESULTS.md

Figures for configurations **A**, **B**, and **Best** on every id in [HELDOUT.md](HELDOUT.md) only. Every number must follow from `runs/` and `traces/`.

**Pinned platform:** Pi `@earendil-works/pi-coding-agent@1.9.1` · Harbor `0.28.0` · adapter `pi_harbor_adapter:PiAgent` (local checkout `tools/pi-harbor-adapter`)  
**Best engine:** `rules` (`ROUTE_ENGINE=rules`)  
**Pool:** A = `google/gemini-3.8-flash` · B = `groq/openai/gpt-oss-20b` · Best = `groq/openai/gpt-oss-120b` (two providers; Best on Groq to avoid Gemini 5 RPM free-tier)  
**Dataset:** Harbor Hub `swe-rebench` tasks (leaderboard)

| task_id | config | passed | cost_per_pass_usd (cached / uncached / output) | cache_hit_rate | median_latency_ms | wall_clock_s | switches | run_path |
|---------|--------|--------|-----------------------------------------------|----------------|-------------------|--------------|----------|----------|
| nesquena__hermes-webui-330_interface | A | | | | | | | |
| nesquena__hermes-webui-330_interface | B | | | | | | | |
| nesquena__hermes-webui-330_interface | Best | | | | | | | |
| pyinfra-dev__pyinfra-1679_interface | A | | | | | | | |
| pyinfra-dev__pyinfra-1679_interface | B | | | | | | | |
| pyinfra-dev__pyinfra-1679_interface | Best | | | | | | | |
| copier-org__copier-2646 | A | | | | | | | |
| copier-org__copier-2646 | B | | | | | | | |
| copier-org__copier-2646 | Best | | | | | | | |
| olofk__fusesoc-776_interface | A | | | | | | | |
| olofk__fusesoc-776_interface | B | | | | | | | |
| olofk__fusesoc-776_interface | Best | | | | | | | |
| sigma67__ytmusicapi-909_interface | A | | | | | | | |
| sigma67__ytmusicapi-909_interface | B | | | | | | | |
| sigma67__ytmusicapi-909_interface | Best | | | | | | | |

## Notes

- Cost split uses provider-reported cached vs uncached tokens × prices in `plugin/policy.yaml` (receipts label estimates where applicable).
- Where Best did worse than A on pass rate or cost-per-pass, say so plainly here after runs land.
- Do not add tuning-task rows.
