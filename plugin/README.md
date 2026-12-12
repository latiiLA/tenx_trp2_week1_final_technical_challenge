# routed-harness (Pi plugin)

Copperline Week 1 Final — model router inside Pi.

## Ours vs credit

| Piece | Source |
|-------|--------|
| Policy / floors / no-switch / switch-cost / dual engines / JSONL / `/route` | **Ours** (`src/`, `policy.yaml`) |
| Session-level Jev pin pattern (reference only) | [pi-jev-router](https://www.npmjs.com/package/pi-jev-router) MIT — not copied |
| Per-call `before_provider_request` model rewrite idea | Open Pi extension examples (e.g. plan-stepdown) — adapted |

## Install into pinned Pi

Pinned Pi: `@earendil-works/pi-coding-agent@1.9.1` (Node ≥ 22.19).

From the technical-challenge root (parent of this folder):

```bash
# Container / clean machine recommended — plugins have full access
pi install ./plugin
# or from plugin dir:
# pi install .
```

Then `/reload` in Pi. Confirm with `/route status` (should show `routed-harness 1.0.0-final`).

## Engines

- `ROUTE_ENGINE=rules` — no LLM (default Best)
- `ROUTE_ENGINE=llm` — hosted judge if `ROUTE_LLM_URL` + `AI_GATEWAY_API_KEY`; else falls back to rules
