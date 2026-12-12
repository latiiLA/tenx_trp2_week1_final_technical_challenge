# week1/PREDICTIONS.md

Probabilities (0–1) that **our own plugin / platform wiring causes each admitted scenario’s failure mode** during this week’s tuning and held-out runs. Scored Saturday against observed failures with a Brier score (**Brier 1950**).

**Do not edit after Wednesday 20:00 UTC.**

Reasons cite [POLICY.md](POLICY.md) / [DESIGN.md](DESIGN.md) and [interim/SOURCES.md](interim/SOURCES.md).

| Scenario id (sent / stored) | P(we cause this class of failure this week) | Reasons |
|-----------------------------|-----------------------------------------------|---------|
| `policy-field-drift` (`lataamenu-policy-field-drift`) | **0.50** | DESIGN.md floors live in a policy document the routing plugin reads by field name. POLICY.md lists path floors for `payments/` / `auth/`. A plugin upgrade or policy schema rename that leaves the reader on a stale key is the same class as `policy_field_renamed` (SOURCES.md). Easy to ship incompletely while iterating config. |
| `usage-field-drift` (`lataamenu-usage-field-drift`) | **0.55** | DESIGN.md switch-cost model needs provider cached vs uncached tokens. OpenAI vs Anthropic usage field names differ (`cached_tokens` vs `cache_read_input_tokens`); meters that pin one name under-count warm cache (SOURCES.md: LiteLLM #28380, Stripe AI #592). Highest early risk while we wire FinOps. |
| `fallback-skips-floor` (`lataamenu-fallback-skips-floor`) | **0.45** | Same underlying reader/policy-field class as policy-field-drift, but on the auth surface (`tier_floor`). Slightly lower than payments drift only because auth paths are fewer in our first Harbor load; still likely if one schema rename lands midday. |

## Spread note

Not equal by design: usage field mapping (0.55) is the most likely early bookkeeping bug; policy-field rename on payments (0.50) next; auth-floor retarget (0.45) shares the mechanism but less traffic.
