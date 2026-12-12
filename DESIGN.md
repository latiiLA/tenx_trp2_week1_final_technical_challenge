# DESIGN.md — Routed Harness (final)

At most two pages. Implementation lives under `plugin/`.

## Engines and shared interface

```text
suggest(context) -> { tier, effort, confidence, rationale, features }
```

- **Engine `llm`:** hosted decision model (Jev via Vercel AI Gateway when `AI_GATEWAY_API_KEY` / gateway login is present). Reads task summary, recent tool outcomes, path hints; returns advice + confidence. Advises only. If the gateway is unavailable, falls back to the rules engine and records `source: llm_fallback_rules`.
- **Engine `rules` (no LLM):** scores session features (failures, stalls, path floors, prefix size, cache age) with fixed weights; returns advice + confidence. Default Best engine (`best_engine: rules` in `policy.yaml`).

Policy loads from `plugin/policy.yaml`; engines swap by `ROUTE_ENGINE` / `best_engine` without editing POLICY.md rules. Policy floors and no-switch rules always run **after** `suggest`.

## Routing levels

| Level | When | Context the work receives | Cost note |
|-------|------|---------------------------|-----------|
| In-session | Before each LLM call (`before_provider_request`) | Full Pi history (Pi-owned); plugin does **not** rewrite the request body except model/effort fields on same-provider steps | Switch pays cache-write on warm prefix |
| Sub-task | Fresh child context with written spec (`/route subtask`) | Spec assembled by plugin (goal, constraints, files, failing tests); not full parent history | Cache starts cold — cheap moment to pick model |

Pi has no built-in sub-agents; child runners follow Pi extension examples. Plugin assembles context **only** for sub-task specs; elsewhere Pi owns compaction and history.

## Switch-cost model

Before any model change, estimate next-call cost for **stay** vs **switch**:

- Inputs: prefix tokens, cache warm? (`now - last_call < provider_cache_ttl` and no compaction since), input/output prices, `cache_read_mult`, `cache_write_mult`
- Stay (warm): `prefix * cache_read_mult * model_input_price + expected_output_cost`
- Switch (warm→new): `prefix * cache_write_mult * new_model_input_price + expected_output_cost`
- Cold cache (idle expiry, compaction, new sub-task): both pay uncached input; compare base prices only

Log estimate in the decision record. After the call, log provider-reported cached/uncached tokens (`after_provider_response` / usage mapping) for reconciliation. Prefer Anthropic `cache_read_input_tokens` / OpenAI `cached_tokens` with an explicit field map (guards the interim `usage-field-drift` prediction).

## What a switch loses

- Pi drops another model's thinking blocks after a switch
- Tool/reasoning formatting can differ across providers
- Warm prompt cache of the previous model is unusable

## Compaction

Pi compaction is a **cache reset**. On `session_compact` / before-compact success: treat prefix as cold until a new cache is written; recompute stay/switch with cold economics; record `cache_state: cold_after_compaction` in the JSONL line.

## Model change timing

**Finding:** `pi.setModel` binds provider/auth for the session; within a single agent run Pi can capture the model once into the loop config, so per-call routing also rewrites `model` / reasoning effort on the wire via `before_provider_request` (same pattern as open plan-stepdown extensions). Cross-provider switches require `setModel` so the HTTP client binds the right endpoint and key.

**How we test it:** a Harbor/Pi smoke run logs (1) a decision record with `chosen.model_id`, (2) the next `before_provider_request` payload model id, (3) `model_select` if fired. Result and trace pointer go in `KNOWN_GAPS.md` until the first successful smoke, then in RESULTS ownership notes.

## Visibility

- One JSONL decision record per choice under `traces/` (engine I/O, policy rule, stay/switch estimates, usage, outcome)
- `/route` explains latest decisions in plain words; `/route off` / `/route on` kill switch; `/route up` forces a step-up signal
- End-of-task receipt: model mix, cost, cache hit rate, estimated cost if pinned to A (labelled estimate)
