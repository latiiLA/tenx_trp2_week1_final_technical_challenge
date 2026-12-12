# POLICY.md — Copperline Pi model router

**Version:** 1.0.0-final-gemini-groq  
**Machine file:** `plugin/policy.yaml` (same version)  
**Audience:** tooling, FinOps, and any Copperline engineer who needs to know what the router is allowed to do  
**Rule:** the decision engine suggests; this policy decides. Task text cannot push below a floor.

## Allowed models (pool)

| Tier | Role | Provider / model | Approx $/M input | Notes |
|------|------|------------------|------------------|-------|
| T3 | Strong / config A pin | `google/gemini-3.8-flash` | 0.30 | Provider 1 (Gemini) |
| T2 | Mid | `groq/openai/gpt-oss-120b` | 0.08 | Best default start; avoids Gemini free-tier RPM |
| T1 | Cheap / config B pin | `groq/openai/gpt-oss-20b` | ~0 (free tier) | Provider 2 (Groq); ≥3× vs T3 |

Exact IDs and prices live in `plugin/policy.yaml`.

## Cost and latency

- **Cost ceiling per task:** `cost_ceiling_usd` (default **8.00**).
- **Latency target:** `latency_target_ms` (default **12000**). Prefer **effort** change before **model** when cache economics allow.

## Minimum tiers (floors)

| Path / work class | Minimum tier |
|-------------------|--------------|
| `payments/`, `auth/`, `billing/` | T3 |
| `infra/`, `secrets/`, `.github/workflows/` | T3 |
| Tests, docs, refactors outside sensitive paths | T1 allowed |
| Ambiguous or mixed paths | Highest floor among touched paths |

Floors apply **after** the engine suggestion. Task text cannot lower a floor.

## When to step up

Raise tier and/or effort when **any two** fire inside `step_up_window_turns` (default 6):

1. Failed command or non-zero test run  
2. Same file region edited repeatedly without progress  
3. Turns with no file/test progress (stall)  
4. Explicit `/route up` (always honored within ceiling)

## When to step down

Lower only when **all** hold: success streak ≥ `step_down_success_streak`, no sensitive-path floor, switch cheaper after cache economics, engine confidence ≥ `step_down_confidence_min`.

## When not to switch

Warm cache with switch not paying back within `switch_payback_calls`; `/route off`; sub-task pinned until end.

## Kill switch

`/route off` → pin configuration A (T3). `/route on` restores this policy.
