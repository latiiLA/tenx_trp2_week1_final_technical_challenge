# week1/interim/ADMISSION.md

Each scenario’s Sim Hours **Admission** result and the **date it passed**.

Project submitted **2026-12-09T12:49:46Z** (attempt 1, on time). World: `software/lataamenu-my-world`.

| Scenario id (stored) | Sent id | Admission | Date passed (UTC) | Notes |
|----------------------|---------|-----------|-------------------|-------|
| `lataamenu-policy-field-drift` | `policy-field-drift` | **PASSED** | 2026-12-09T09:10:17Z | `policy_field_renamed` → `set_plugin_field` (`min_tier`) |
| `lataamenu-usage-field-drift` | `usage-field-drift` | **PASSED** | 2026-12-09T11:54:40Z | `usage_fields_renamed` → `pin_api_version` (`v1`) |
| `lataamenu-fallback-skips-floor` | `fallback-skips-floor` | **PASSED** | 2026-12-09T12:39:59Z | Auth-path `policy_field_renamed` (`tier_floor`) |

Gate: three admitted scenarios with sealed halves. First submit id `86e6fb75-5ff0-4b77-8f9d-a788fa28e258`.

**2026-12-09 later:** enriched drafts saved (multi-step oracles + concrete evidence). Re-checks queued — **do not submit** until checks pass and you ask to submit.

### Package

Local package: `week1/interim/world/package/` (world.yaml + three scenarios).
