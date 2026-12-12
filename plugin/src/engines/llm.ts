import { suggestRules } from "./rules.ts";
import type { EngineSuggestion, Effort, Policy, SessionFeatures, TierId } from "../types.ts";

/**
 * Hosted decision engine. Uses Jev/gateway when available; otherwise falls back
 * to the rules engine and labels the source. Never applies floors — policy does.
 */
export async function suggestLlm(
  policy: Policy,
  features: SessionFeatures,
): Promise<EngineSuggestion> {
  const key = process.env.AI_GATEWAY_API_KEY || process.env.TYPESAFE_API_KEY;
  if (!key) {
    const fallback = suggestRules(policy, features);
    return {
      ...fallback,
      engineId: "llm",
      source: "llm_fallback_rules",
      rationale: `llm unavailable (no gateway key); ${fallback.rationale}`,
    };
  }

  try {
    // Lightweight HTTP classify — if the endpoint is unreachable, fall back.
    // Copperline can point ROUTE_LLM_URL at Jev or an internal judge.
    const url = process.env.ROUTE_LLM_URL;
    if (!url) {
      const fallback = suggestRules(policy, features);
      return {
        ...fallback,
        engineId: "llm",
        source: "llm_fallback_rules",
        rationale: `llm key present but ROUTE_LLM_URL unset; ${fallback.rationale}`,
      };
    }

    const res = await fetch(url, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${key}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        task: features.taskSummary.slice(0, 2000),
        paths: features.touchedPaths.slice(0, 40),
        failedCommands: features.failedCommands,
        stallTurns: features.stallTurns,
        repeatEditRegion: features.repeatEditRegion,
        successStreak: features.successStreak,
        prefixTokens: features.prefixTokens,
        allowedTiers: Object.keys(policy.tiers),
      }),
      signal: AbortSignal.timeout(5000),
    });

    if (!res.ok) throw new Error(`llm http ${res.status}`);
    const data = (await res.json()) as {
      tier?: string;
      effort?: string;
      confidence?: number;
      rationale?: string;
    };

    const tier = normalizeTier(data.tier) ?? suggestRules(policy, features).tier;
    const effort = normalizeEffort(data.effort) ?? features.currentEffort;
    const confidence =
      typeof data.confidence === "number" ? Math.min(1, Math.max(0, data.confidence)) : 0.6;

    return {
      tier,
      effort,
      confidence,
      rationale: data.rationale ?? "hosted llm suggestion",
      features: { hosted: true },
      engineId: "llm",
      source: "llm",
    };
  } catch (err) {
    const fallback = suggestRules(policy, features);
    return {
      ...fallback,
      engineId: "llm",
      source: "llm_fallback_rules",
      rationale: `llm error (${err instanceof Error ? err.message : String(err)}); ${fallback.rationale}`,
    };
  }
}

function normalizeTier(v: string | undefined): TierId | null {
  if (v === "T1" || v === "T2" || v === "T3") return v;
  return null;
}

function normalizeEffort(v: string | undefined): Effort | null {
  if (v === "low" || v === "medium" || v === "high") return v;
  return null;
}
