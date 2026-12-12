import { floorForPaths, raiseEffort, stepUpSignals, tierRank } from "../policy.ts";
import type { EngineSuggestion, Policy, SessionFeatures, TierId } from "../types.ts";

/**
 * No-LLM engine: fixed weights on session features.
 * Suggests only — policy floors / no-switch run after.
 */
export function suggestRules(policy: Policy, features: SessionFeatures): EngineSuggestion {
  const floor = floorForPaths(policy, features.touchedPaths);
  const signals = stepUpSignals(features);
  let score = 0;
  score += features.failedCommands * 0.35;
  score += features.stallTurns * 0.25;
  score += features.repeatEditRegion ? 0.3 : 0;
  score += features.forceStepUp ? 0.5 : 0;
  score += Math.min(features.prefixTokens / 100_000, 0.2);
  if (floor) score += 0.2;

  let tier: TierId = "T1";
  if (score >= 0.85) tier = "T3";
  else if (score >= 0.45) tier = "T2";
  else tier = "T1";

  // Prefer effort bump on same tier when stepping up lightly
  let effort = features.currentEffort;
  if (signals.length >= policy.step_up_min_signals) {
    if (tierRank(tier) <= tierRank(features.currentTier)) {
      effort = raiseEffort(policy, features.currentEffort);
      tier = features.currentTier;
    }
  } else if (
    features.successStreak >= policy.step_down_success_streak &&
    !floor &&
    tierRank(tier) >= tierRank(features.currentTier)
  ) {
    // Suggest cheaper when calm
    if (tierRank(features.currentTier) > 1) {
      tier = features.currentTier === "T3" ? "T2" : "T1";
    }
  }

  const confidence = Math.min(0.95, 0.4 + score * 0.4 + (floor ? 0.1 : 0));

  return {
    tier,
    effort,
    confidence,
    rationale: `rules score=${score.toFixed(2)} signals=[${signals.join(",") || "none"}] floor=${floor ?? "none"}`,
    features: {
      score,
      signalCount: signals.length,
      failedCommands: features.failedCommands,
      stallTurns: features.stallTurns,
      repeatEditRegion: features.repeatEditRegion,
      successStreak: features.successStreak,
      prefixTokens: features.prefixTokens,
    },
    engineId: "rules",
    source: "rules",
  };
}
