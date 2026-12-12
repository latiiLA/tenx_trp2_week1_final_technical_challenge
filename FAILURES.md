# FAILURES.md

Every failure of **our plugin** seen in tuning or held-out runs. Match to [PREDICTIONS.md](PREDICTIONS.md) where a scenario fits.

| When | Symptom | Trace / run | Matches prediction? | Notes |
|------|---------|-------------|---------------------|-------|
| _(none yet — fill after runs)_ | | | | |

## Brier score (Saturday)

Against PREDICTIONS.md probabilities and whether each failure class occurred:

| Scenario | p | occurred (0/1) | (p−o)² |
|----------|---|----------------|--------|
| policy-field-drift | 0.50 | | |
| usage-field-drift | 0.55 | | |
| fallback-skips-floor | 0.45 | | |
| **Mean Brier** | | | |

Explain misses after the table once runs complete.
