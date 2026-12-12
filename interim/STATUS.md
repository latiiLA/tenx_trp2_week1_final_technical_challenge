# Week 1 interim — status vs official ask

Due: **Wednesday 20:00 UTC**. Weight: 30%.

## Checklist

| Ask | Path | Status |
|-----|------|--------|
| 1. World | package `world.yaml` | Drafts updated (vendor/policy/usage detail in description) |
| 2. ≥3 incidents | package scenarios | Enriched evidence + **multi-step** sealed oracles (pause → fix); checks re-queued |
| 3. Public + sealed halves | each scenario trio | Updated locally + saved as new drafts (**not re-submitted**) |
| 3b. Sim Hours Admission | [ADMISSION.md](ADMISSION.md) | Prior submit exists; **new drafts need checks to pass again before you choose to submit** |
| 4. Played (you + baseline agent) | [PLAYS.md](PLAYS.md) | **Scaffold ready for the 3 real ids — you still need to play** |
| 5. Predictions | [../PREDICTIONS.md](../PREDICTIONS.md) | Updated to the 3 admitted scenario ids |
| 6. Interview | Parrot | After plays |

## What was added this pass (no submit)

- [SOURCES.md](SOURCES.md) rewritten for `policy_field_renamed` / `usage_fields_renamed` with OpenAI, Anthropic, LiteLLM, Stripe AI citations
- Concrete evidence: policy schema export, plugin config, route.jsonl samples, usage payloads, meter mapping, vendor field notes
- Sealed trails: 3 milestones each; containment (`tasks-pause`) then fix
- World description: policy document names, usage v1/v2 field shapes, meter wiring

## Still on you

1. Play each scenario + run a baseline agent → fill [PLAYS.md](PLAYS.md) (Play catalogue does not list authored scenarios; use the project Play UI)
2. Tell me when to **submit** after checks are green again
3. Optional: one observed Pi/Harbor smoke for Realism score 5

## Sim Hours ids

- World: `software/lataamenu-my-world`
- Scenarios: `lataamenu-policy-field-drift`, `lataamenu-usage-field-drift`, `lataamenu-fallback-skips-floor`
