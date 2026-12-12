# KNOWN_GAPS.md

Gaps we know about. Undisclosed gaps found in grading cap rows at 3.

| Gap | Impact | Mitigation / plan |
|-----|--------|-------------------|
| _(cleared)_ HELDOUT.md now has the five shared ids | — | — |
| Keys pasted into chat (Gemini + Groq) | Rotate both after submit | Never commit keys; host env only |
| Gemini Free Tier ~5 RPM — Best/copier agent hit 429 mid-task; reward 0.0 is correct (fail_to_pass not fixed) | Low pass rate on Gemini (A) runs | Best → Groq 120b (`ROUTE_START_TIER=T2`); A stays Gemini; B stays Groq 20b |
| Groq 400 `property '_routed_harness' is unsupported` — plugin debug field on wire payload | Best Groq trials aborted with reward 0 | Removed `_routed_harness` from `before_provider_request` rewrite; same-provider-only model rewrite |
| Earlier Best×5 failed NVM/TLS / compose before Pi bundle+skip_install | Mitigated | `tools/pi-linux-bundle` + fake nvm + `skip_install` |
| Docker Desktop RAM ~7.7 GiB vs task.toml 8 G | Environment start can hang/fail | Script uses `--override-memory 5500 --memory ignore`; prefer raising Docker memory to 12 GB+ |
| First Harbor smoke hit `EnvironmentStartTimeoutError` after 1800 s (image pull/build) | No trial completed yet | Pre-pull `swerebench/sweb.eval.*` images; use `--environment-build-timeout-multiplier 4` |
| Model-change timing not yet proven on a live Harbor trace | DESIGN claim partially unverified | After first Best run, cite decision → payload model in `traces/` |
| LLM engine requires `ROUTE_LLM_URL`; without it Best uses rules | Hosted engine path untested in Best | Documented fallback `llm_fallback_rules`; Best defaults to `rules` |
| Receipt “pinned A” cost is an estimate from decision economics, not a parallel A replay of the same tokens | Memo/receipt must label estimate | Already labelled `estimate` in receipt schema |
| Cross-provider `before_provider_request` model rewrite cannot rebind HTTP client; relies on `setModel` | Same-run cross-provider step may lag one call | Prefer effort/same-provider steps; cold moments for provider changes |
| Unit tests import `.ts` via Node strip-types; need Node ≥22.19 | CI must match Pi engine | Documented in README |
| A and B HELDOUT configs not run | Cannot compare Best vs pins in RESULTS | Run `gen-job.mjs` A/B after env builds stable |
| Harbor agent Dockerfile `uv` curl fails (HTTP/2) on fusesoc/pyinfra rebuilds | 2/5 Best tasks exception, no reward | `scripts/patch-hub-uv-http11.ps1` + prebuild; Docker layer cache after success |
| Groq `gpt-oss-20b` (B) emits invalid tool-call JSON | Immediate agent_end; reward 0 | Observed on B/copier; document as model/harness limit |
| Best scored pass rate 0/3 on HELDOUT | No quality win to claim | Honest MEMO; optional longer retries — do not invent passes |
| Deadline Sat 20:00 UTC already past at fill time | Late submit / interview risk | Push honest partial artifacts; finish A/B if still allowed |
