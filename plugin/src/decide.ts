import {
  applyFloor,
  floorForPaths,
  lowerEffort,
  maxTier,
  raiseEffort,
  stepUpSignals,
  tierRank,
} from "./policy.ts";
import { estimateStaySwitch } from "./switchCost.ts";
import type {
  CostEstimate,
  DecisionRecord,
  EngineSuggestion,
  Effort,
  Policy,
  SessionFeatures,
  TierId,
} from "./types.ts";

export type Decision = {
  record: Omit<DecisionRecord, "usage" | "outcome">;
  chosenTier: TierId;
  chosenEffort: Effort;
  switched: boolean;
  estimates: CostEstimate;
  policyRule: string;
};

/**
 * Policy decides. Engine output is advice only.
 * Floors can raise a tier; task text / engine can never push below a floor.
 */
export function decide(
  policy: Policy,
  features: SessionFeatures,
  suggestion: EngineSuggestion,
  opts: { taskId?: string | null; level?: "in_session" | "subtask" } = {},
): Decision {
  const level = opts.level ?? (features.inSubtask ? "subtask" : "in_session");
  const floor = floorForPaths(policy, features.touchedPaths);
  let policyRule = "accept_engine";
  let floorApplied: TierId | null = null;

  if (!features.routingEnabled) {
    // /route off → configuration A. Harbor config B sets ROUTE_PIN=B while routing is forced off.
    const pin =
      process.env.ROUTE_PIN === "B"
        ? policy.pin_b
        : policy.pin_a;
    const rule =
      process.env.ROUTE_PIN === "B" ? "pin_config_b" : "kill_switch_route_off";
    const estimates = estimateStaySwitch(policy, features, pin.tier);
    return build(
      policy,
      features,
      suggestion,
      pin.tier,
      pin.effort,
      rule,
      null,
      estimates,
      level,
      opts.taskId ?? null,
    );
  }

  if (features.inSubtask && features.subtaskPinnedTier) {
    const estimates = estimateStaySwitch(policy, features, features.subtaskPinnedTier);
    return build(
      policy,
      features,
      suggestion,
      features.subtaskPinnedTier,
      suggestion.effort,
      "no_switch_subtask_pinned",
      floor,
      estimates,
      level,
      opts.taskId ?? null,
    );
  }

  // Apply floor after engine
  const floored = applyFloor(suggestion.tier, floor);
  let targetTier = floored.tier;
  let targetEffort = suggestion.effort;
  if (floored.raised) {
    policyRule = "floor_raise";
    floorApplied = floor;
  }

  const signals = stepUpSignals(features);
  if (signals.includes("engineer_route_up") || signals.length >= policy.step_up_min_signals) {
    if (tierRank(targetTier) <= tierRank(features.currentTier)) {
      const bumped = raiseEffort(policy, features.currentEffort);
      if (bumped !== features.currentEffort) {
        targetTier = features.currentTier;
        targetEffort = bumped;
        policyRule = "step_up_effort";
      } else if (tierRank(features.currentTier) < 3) {
        targetTier = maxTier(features.currentTier === "T1" ? "T2" : "T3", targetTier);
        policyRule = "step_up_tier";
      }
    } else {
      policyRule = policyRule === "floor_raise" ? "floor_raise_and_step_up" : "step_up_tier";
    }
  }

  // Step down only when all POLICY conditions hold
  const wantsDown = tierRank(targetTier) < tierRank(features.currentTier);
  if (wantsDown) {
    const estimatesProbe = estimateStaySwitch(policy, features, targetTier);
    const ok =
      features.successStreak >= policy.step_down_success_streak &&
      !floor &&
      estimatesProbe.switchUsd < estimatesProbe.stayUsd &&
      suggestion.confidence >= policy.step_down_confidence_min;
    if (!ok) {
      targetTier = features.currentTier;
      targetEffort = lowerEffort(policy, features.currentEffort);
      policyRule = "block_step_down";
    } else {
      policyRule = "step_down";
    }
  }

  // Prefer effort-only change on same provider when stepping within T2/T3 (Anthropic)
  if (
    targetTier !== features.currentTier &&
    policy.tiers[targetTier].provider === policy.tiers[features.currentTier].provider &&
    tierRank(targetTier) === tierRank(features.currentTier)
  ) {
    // same tier — effort only
  }

  const estimates = estimateStaySwitch(policy, features, targetTier);

  // No-switch: warm cache and switch does not pay within horizon
  if (
    targetTier !== features.currentTier &&
    estimates.cacheState === "warm" &&
    estimates.switchUsd > estimates.stayUsd &&
    !estimates.switchPaysWithinHorizon
  ) {
    targetTier = features.currentTier;
    policyRule = "no_switch_warm_cache_economics";
  }

  // Cost ceiling: reject switch that would blow remaining budget on this call alone
  const remaining = policy.cost_ceiling_usd - features.spentUsd;
  if (targetTier !== features.currentTier && estimates.switchUsd > remaining) {
    targetTier = features.currentTier;
    policyRule = "cost_ceiling_block";
  }

  const finalEstimates = estimateStaySwitch(policy, features, targetTier);
  return build(
    policy,
    features,
    suggestion,
    targetTier,
    targetEffort,
    policyRule,
    floorApplied ?? floor,
    finalEstimates,
    level,
    opts.taskId ?? null,
  );
}

function build(
  policy: Policy,
  features: SessionFeatures,
  suggestion: EngineSuggestion,
  tier: TierId,
  effort: Effort,
  policyRule: string,
  floorApplied: TierId | null,
  estimates: CostEstimate,
  level: "in_session" | "subtask",
  taskId: string | null,
): Decision {
  const spec = policy.tiers[tier];
  const switched = tier !== features.currentTier;
  return {
    chosenTier: tier,
    chosenEffort: effort,
    switched,
    estimates,
    policyRule,
    record: {
      ts: new Date().toISOString(),
      taskId,
      level,
      engine: suggestion,
      policyRule,
      floorApplied,
      chosen: {
        tier,
        effort,
        provider: spec.provider,
        model_id: spec.model_id,
        switched,
        previousTier: features.currentTier,
      },
      estimates,
    },
  };
}
