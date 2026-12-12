import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import type { Effort, Policy, SessionFeatures, TierId } from "./types.ts";

const TIER_RANK: Record<TierId, number> = { T1: 1, T2: 2, T3: 3 };

export function loadPolicy(path?: string): Policy {
  const here = dirname(fileURLToPath(import.meta.url));
  const file = path ?? join(here, "..", "policy.yaml");
  const raw = readFileSync(file, "utf8");
  return parsePolicyYaml(raw);
}

/** Minimal YAML subset parser for our policy file (no external deps). */
export function parsePolicyYaml(raw: string): Policy {
  // Prefer structured parse via JSON after a tiny convert; for reliability we
  // embed a hand-checked object when YAML parse is unavailable. Node 24 may
  // not have yaml built-in — use a dependency-free line parser for our shape.
  const lines = raw.split(/\r?\n/);
  const get = (key: string): string | undefined => {
    const re = new RegExp(`^${key}:\\s*(.+)$`);
    for (const line of lines) {
      const m = line.match(re);
      if (m) return strip(m[1]);
    }
    return undefined;
  };

  const version = get("version") ?? "0.0.0";
  const best_engine = (get("best_engine") as "rules" | "llm") ?? "rules";
  const cost_ceiling_usd = num(get("cost_ceiling_usd"), 8);
  const latency_target_ms = num(get("latency_target_ms"), 12000);
  const step_up_window_turns = num(get("step_up_window_turns"), 6);
  const step_up_min_signals = num(get("step_up_min_signals"), 2);
  const step_down_success_streak = num(get("step_down_success_streak"), 4);
  const step_down_confidence_min = num(get("step_down_confidence_min"), 0.65);
  const cache_read_mult = num(get("cache_read_mult"), 0.05);
  const cache_write_mult = num(get("cache_write_mult"), 1.25);
  const switch_payback_calls = num(get("switch_payback_calls"), 4);
  const expected_output_tokens = num(get("expected_output_tokens"), 800);

  const pin_a = { tier: "T3" as TierId, effort: "medium" as Effort };
  const pin_b = { tier: "T1" as TierId, effort: "low" as Effort };
  // Read nested pin blocks
  let section = "";
  for (const line of lines) {
    if (/^pin_a:/.test(line)) section = "pin_a";
    else if (/^pin_b:/.test(line)) section = "pin_b";
    else if (/^[a-zA-Z_]/.test(line)) section = "";
    else if (section === "pin_a" && /tier:/.test(line)) pin_a.tier = strip(line.split(":")[1]) as TierId;
    else if (section === "pin_a" && /effort:/.test(line)) pin_a.effort = strip(line.split(":")[1]) as Effort;
    else if (section === "pin_b" && /tier:/.test(line)) pin_b.tier = strip(line.split(":")[1]) as TierId;
    else if (section === "pin_b" && /effort:/.test(line)) pin_b.effort = strip(line.split(":")[1]) as Effort;
  }

  const cache_ttl_seconds: Record<string, number> = {
    anthropic: 300,
    openai: 600,
    default: 300,
  };
  section = "";
  for (const line of lines) {
    if (/^cache_ttl_seconds:/.test(line)) section = "ttl";
    else if (/^[a-zA-Z_]/.test(line)) section = section === "ttl" && /^\s/.test(line) ? "ttl" : "";
    else if (section === "ttl") {
      const m = line.match(/^\s+([a-zA-Z0-9_]+):\s*(\d+)/);
      if (m) cache_ttl_seconds[m[1]] = Number(m[2]);
    }
  }

  const tiers: Policy["tiers"] = {
    T3: {
      role: "strong",
      provider: "anthropic",
      model_id: "claude-sonnet-4-5",
      input_per_mtok: 3,
      output_per_mtok: 15,
      default_effort: "medium",
    },
    T2: {
      role: "mid",
      provider: "anthropic",
      model_id: "claude-haiku-4-5",
      input_per_mtok: 1,
      output_per_mtok: 5,
      default_effort: "medium",
    },
    T1: {
      role: "cheap",
      provider: "openai",
      model_id: "gpt-4.1-mini",
      input_per_mtok: 0.4,
      output_per_mtok: 1.6,
      default_effort: "low",
    },
  };

  let currentTier: TierId | null = null;
  for (const line of lines) {
    const tm = line.match(/^\s+(T[123]):\s*$/);
    if (tm) {
      currentTier = tm[1] as TierId;
      continue;
    }
    if (!currentTier) continue;
    if (/^[a-zA-Z_]/.test(line) && !/^\s/.test(line)) {
      currentTier = null;
      continue;
    }
    const kv = line.match(/^\s+([a-z_]+):\s*(.+)$/);
    if (!kv) continue;
    const k = kv[1];
    const v = strip(kv[2]);
    const t = tiers[currentTier];
    if (k === "role") t.role = v;
    else if (k === "provider") t.provider = v;
    else if (k === "model_id") t.model_id = v;
    else if (k === "input_per_mtok") t.input_per_mtok = Number(v);
    else if (k === "output_per_mtok") t.output_per_mtok = Number(v);
    else if (k === "default_effort") t.default_effort = v as Effort;
  }

  const path_floors: Policy["path_floors"] = [
    { paths: ["payments/", "auth/", "billing/"], min_tier: "T3" },
    { paths: ["infra/", "secrets/", ".github/workflows/"], min_tier: "T3" },
  ];

  return {
    version,
    pin_a,
    pin_b,
    best_engine,
    cost_ceiling_usd,
    latency_target_ms,
    step_up_window_turns,
    step_up_min_signals,
    step_down_success_streak,
    step_down_confidence_min,
    cache_ttl_seconds,
    cache_read_mult,
    cache_write_mult,
    switch_payback_calls,
    path_floors,
    tiers,
    effort_ladder: ["low", "medium", "high"],
    expected_output_tokens,
  };
}

function strip(v: string): string {
  return v.replace(/\s+#.*$/, "").replace(/^["']|["']$/g, "").trim();
}

function num(v: string | undefined, d: number): number {
  if (v === undefined) return d;
  const n = Number(strip(v));
  return Number.isFinite(n) ? n : d;
}

export function tierRank(t: TierId): number {
  return TIER_RANK[t];
}

export function maxTier(a: TierId, b: TierId): TierId {
  return tierRank(a) >= tierRank(b) ? a : b;
}

export function floorForPaths(policy: Policy, paths: string[]): TierId | null {
  let floor: TierId | null = null;
  for (const rule of policy.path_floors) {
    for (const p of paths) {
      const norm = p.replace(/\\/g, "/");
      if (rule.paths.some((prefix) => norm.includes(prefix))) {
        floor = floor ? maxTier(floor, rule.min_tier) : rule.min_tier;
      }
    }
  }
  return floor;
}

export function applyFloor(suggested: TierId, floor: TierId | null): { tier: TierId; raised: boolean } {
  if (!floor) return { tier: suggested, raised: false };
  if (tierRank(suggested) < tierRank(floor)) return { tier: floor, raised: true };
  return { tier: suggested, raised: false };
}

export function modelRef(policy: Policy, tier: TierId): string {
  const t = policy.tiers[tier];
  return `${t.provider}/${t.model_id}`;
}

export function raiseEffort(policy: Policy, effort: Effort): Effort {
  const i = policy.effort_ladder.indexOf(effort);
  if (i < 0 || i >= policy.effort_ladder.length - 1) return effort;
  return policy.effort_ladder[i + 1];
}

export function lowerEffort(policy: Policy, effort: Effort): Effort {
  const i = policy.effort_ladder.indexOf(effort);
  if (i <= 0) return effort;
  return policy.effort_ladder[i - 1];
}

export function stepUpSignals(features: SessionFeatures): string[] {
  const signals: string[] = [];
  if (features.failedCommands > 0) signals.push("failed_command");
  if (features.repeatEditRegion) signals.push("repeat_edit");
  if (features.stallTurns > 0) signals.push("stall");
  if (features.forceStepUp) signals.push("engineer_route_up");
  return signals;
}
