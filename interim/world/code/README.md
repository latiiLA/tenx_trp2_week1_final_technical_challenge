# Copperline world — code package

Typed source of truth for the Sim Hours world + incidents.

## Edit here

| File | Role |
|------|------|
| `types.ts` | World / incident shapes (public vs sealed) |
| `world.ts` | Copperline platform entities |
| `incidents.ts` | Three routing-failure incidents |
| `emit.ts` | Writes JSON under `../dist/` for Import & check |

## Build

```bash
cd week1/interim/world/code
npm run build
```

Outputs:

- `../dist/world.package.json` — full package
- `../dist/world.json` — world only
- `../dist/incidents/<id>.json` — full incident
- `../dist/incidents/<id>.public.json` — play-visible half
- `../dist/incidents/<id>.sealed.json` — sealed half

When Sim Hours Author is available, import these (or paste via the authoring skill). If Author expects different field names, adapt `emit.ts` only — keep `world.ts` / `incidents.ts` as the narrative source.
