# week1/interim/SOURCES.md — mechanisms and citations

Each admitted scenario names a failure mechanism. Base provider/router behaviour on documentation (or observation). Full references at the end.

| Mechanism | Scenario (stored id) | Documented or observed |
|-----------|----------------------|------------------------|
| `policy_field_renamed` | `lataamenu-policy-field-drift`, `lataamenu-fallback-skips-floor` | **Documented.** Routing plugins that read one named field from a policy/config document fail open when that field is renamed or the plugin is pointed at a stale key (failure family *renamed-field-read-as-default*). Same pattern as feature-flag / remote-config readers that default when a key is missing (**LaunchDarkly missing flag defaults**; **Kubernetes API field removal / CRD version skew**). Copperline maps this onto `software/model-router`: policy stores the floor under a field name; the plugin reads `state.plugin_field`; a rename leaves `derive.floor = 0` so floor paths drop to the default tier. Auth vs payments are two public surfaces of the same hook (`min_tier` vs `tier_floor`). **Not yet observed** in our own Harbor/Pi plugin runs. |
| `usage_fields_renamed` | `lataamenu-usage-field-drift` | **Documented.** LLM usage objects use different cache-token field names across APIs and SDK adapters: OpenAI Chat Completions expose `usage.prompt_tokens_details.cached_tokens`; OpenAI Responses use `usage.input_tokens_details.cached_tokens`; Anthropic-shaped clients expect `cache_read_input_tokens` / `cache_read_tokens` (**OpenAI Prompt caching**; **OpenAI CompletionUsage**; **LiteLLM Responses adapter #28354** — reading the Anthropic name from an OpenAI Responses payload yields **0** cached tokens). A cost meter pinned to `cached_tokens` while the provider streams `cache_read_tokens` under-counts warm cache and mis-prices stay/switch. Copperline: `software/llm-provider` `usage_fields_renamed` forces API v2 field names; `software/usage-meter` still reads `cached_field: cached_tokens`. Fix in-world: pin API v1 via `pin_api_version`. **Not yet observed** end-to-end on our Pi traces. |

## Realism gap (honest)

Rubric Realism score 5 wants ≥1 incident resting on behaviour **observed in our own runs**. Mechanisms above are **citation-backed**. First smoke target: one Harbor/Pi session that logs provider usage JSON (field names + cached count) next to `copperline.cost` / meter cached share, and cite that under `usage_fields_renamed`.

## Full references

Opened / cited as of 9 December 2026 unless noted.

- **OpenAI Prompt caching:** OpenAI API docs, Prompt caching. Reports cached tokens under `usage.input_tokens_details.cached_tokens` (Responses) / `prompt_tokens_details.cached_tokens` (Chat Completions). https://platform.openai.com/docs/guides/prompt-caching
- **OpenAI Prompt Caching 201:** OpenAI Cookbook. Per-request `cached_tokens` measurement for iteration.
- **OpenAI CompletionUsage:** `openai-python` `completion_usage.py` — `PromptTokensDetails.cached_tokens`.
- **LiteLLM Responses adapter #28354 / #28380:** reading Anthropic `cache_read_input_tokens` / `cache_read_tokens` from OpenAI Responses usage yields 0; correct path is `input_tokens_details.cached_tokens`. Shows real meter/SDK breakage from field-name mismatch.
- **Anthropic prompt caching:** Anthropic docs — `cache_read_input_tokens` / `cache_creation_input_tokens` on usage (different names than OpenAI). https://docs.anthropic.com/en/docs/build-with-claude/prompt-caching
- **Stripe AI #592:** token meter undercounts Anthropic prompt-caching tokens when it bills only `usage.input_tokens` and ignores cache read/write counters.
- **YourGPT copilot-sdk #104 / CrewAI #6768:** adapters undercount billed prompt tokens when they map only uncached `input_tokens` and drop cache fields.
- **LaunchDarkly missing flag defaults:** LaunchDarkly docs — SDK returns the configured default when a flag key is absent or mistyped (reader fails soft).
- **Kubernetes CRD / API field skew:** Kubernetes API deprecation and CRD versioning — clients reading removed or renamed fields see empty/default values until updated.
- **Brier 1950:** Glenn W. Brier, Verification of forecasts expressed in terms of probability, Monthly Weather Review 78(1):1–3, 1950. Saturday score for PREDICTIONS.md.
- **Pi extensions / Routed Harness:** Week 1 DESIGN.md / POLICY.md — floors after engines; decision traces; `/route off` kill switch.
