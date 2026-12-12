# Week 1 — The Routed Harness

Pi **model router** plugin + evaluation on SWE-rebench via Harbor.

| Gate | Due | Weight | Artifact |
|------|-----|--------|----------|
| Interim | Wed 20:00 UTC | 30% | Sim Hours world — see `interim/` |
| **Final** | **Sat 20:00 UTC** | **70%** | This repo: plugin + A/B/Best on held-out ids |

Repo: https://github.com/latiiLA/tenx-tpr2.git  
Final checklist: [final/STATUS.md](final/STATUS.md)

## Pinned platform

| Piece | Pin |
|-------|-----|
| Pi | `@earendil-works/pi-coding-agent@1.9.1` |
| Harbor | `0.28.0` (`uv tool install harbor`) |
| Agent adapter | `pi_harbor_adapter:PiAgent` — local `tools/pi-harbor-adapter` |
| Dataset | `swe-rebench/swe-rebench-leaderboard` (held-out ids only in RESULTS) |

## Install the plugin

```bash
# Inside a container / dedicated machine (Pi plugins have full access)
cd "week1/technical challenge"
pi install ./plugin
# In Pi: /reload   then   /route status
```

## Run configurations through Harbor

```powershell
$env:Path = "C:\Users\lataa\.local\bin;$env:Path"
$env:ADAPTER_DIR = "$PWD\tools\pi-harbor-adapter"
# After HELDOUT.md has the Friday ids:
.\scripts\run-harbor.ps1 -Config A    -TaskIdsFile .\HELDOUT.md
.\scripts\run-harbor.ps1 -Config B    -TaskIdsFile .\HELDOUT.md
.\scripts\run-harbor.ps1 -Config Best -TaskIdsFile .\HELDOUT.md
```

- **A** — Pi pinned to strongest pool model (T3), routing forced off  
- **B** — Pi pinned to cheapest pool model (T1), routing forced off  
- **Best** — plugin on, engine `rules` (no LLM)

## Final deliverables

| File | Role |
|------|------|
| [POLICY.md](POLICY.md) + [plugin/policy.yaml](plugin/policy.yaml) | Readable policy + machine file |
| [DESIGN.md](DESIGN.md) | Engines, levels, switch-cost, compaction, timing |
| [HELDOUT.md](HELDOUT.md) | Shared task ids (unchanged) |
| [runs/](runs/) | Harbor outputs A/B/Best + receipts |
| [traces/](traces/) | JSONL decision records (Best) |
| [RESULTS.md](RESULTS.md) | Figures for held-out only |
| [FAILURES.md](FAILURES.md) | Plugin failures ↔ predictions |
| [CLAIMS.md](CLAIMS.md) / [KNOWN_GAPS.md](KNOWN_GAPS.md) | Calibrated claims |
| [MEMO.md](MEMO.md) | One-page VP recommendation |
| [PREDICTIONS.md](PREDICTIONS.md) | Frozen at interim — do not edit |

## Credit

See [plugin/README.md](plugin/README.md). Inspired by `pi-jev-router` (session Jev pin); switch-cost, floors, dual engines, traces, and `/route` are ours.

## Interim (done)

World + scenarios under [interim/](interim/). Predictions frozen in [PREDICTIONS.md](PREDICTIONS.md).
