import type { CostEstimate, Policy, SessionFeatures, TierId } from "./types.ts";

function inputUsd(policy: Policy, tier: TierId, tokens: number, mult: number): number {
  const price = policy.tiers[tier].input_per_mtok;
  return (tokens / 1_000_000) * price * mult;
}

function outputUsd(policy: Policy, tier: TierId, tokens: number): number {
  const price = policy.tiers[tier].output_per_mtok;
  return (tokens / 1_000_000) * price;
}

export function cacheWarm(policy: Policy, features: SessionFeatures, nowMs = Date.now()): {
  warm: boolean;
  cacheState: CostEstimate["cacheState"];
} {
  if (features.inSubtask && features.compactionSinceLastCall === false && features.prefixTokens === 0) {
    return { warm: false, cacheState: "cold_subtask" };
  }
  if (features.compactionSinceLastCall) {
    return { warm: false, cacheState: "cold_after_compaction" };
  }
  if (features.lastCallAtMs == null) {
    return { warm: false, cacheState: "cold" };
  }
  const ttl =
    policy.cache_ttl_seconds[features.currentProvider] ??
    policy.cache_ttl_seconds.default ??
    300;
  const ageSec = (nowMs - features.lastCallAtMs) / 1000;
  if (ageSec > ttl) return { warm: false, cacheState: "cold" };
  return { warm: true, cacheState: "warm" };
}

/** Estimate stay vs switch for the next call before changing model. */
export function estimateStaySwitch(
  policy: Policy,
  features: SessionFeatures,
  targetTier: TierId,
  nowMs = Date.now(),
): CostEstimate {
  const { warm, cacheState } = cacheWarm(policy, features, nowMs);
  const prefix = Math.max(0, features.prefixTokens);
  const out = policy.expected_output_tokens;
  const stayTier = features.currentTier;

  let stayUsd: number;
  let switchUsd: number;

  if (!warm || cacheState !== "warm") {
    // Cold: both pay full uncached input on this call
    stayUsd = inputUsd(policy, stayTier, prefix, 1) + outputUsd(policy, stayTier, out);
    switchUsd = inputUsd(policy, targetTier, prefix, 1) + outputUsd(policy, targetTier, out);
  } else {
    stayUsd =
      inputUsd(policy, stayTier, prefix, policy.cache_read_mult) +
      outputUsd(policy, stayTier, out);
    switchUsd =
      inputUsd(policy, targetTier, prefix, policy.cache_write_mult) +
      outputUsd(policy, targetTier, out);
  }

  const delta = switchUsd - stayUsd;
  let paybackCallsNeeded: number | null = null;
  let switchPaysWithinHorizon = false;

  if (targetTier === stayTier) {
    paybackCallsNeeded = 0;
    switchPaysWithinHorizon = true;
  } else if (delta <= 0) {
    paybackCallsNeeded = 1;
    switchPaysWithinHorizon = true;
  } else {
    // Approximate savings per later call if cheaper model + warm on new cache
    const laterStay =
      inputUsd(policy, stayTier, prefix, policy.cache_read_mult) +
      outputUsd(policy, stayTier, out);
    const laterNew =
      inputUsd(policy, targetTier, prefix, policy.cache_read_mult) +
      outputUsd(policy, targetTier, out);
    const perCallSave = laterStay - laterNew;
    if (perCallSave > 0) {
      paybackCallsNeeded = Math.ceil(delta / perCallSave);
      switchPaysWithinHorizon = paybackCallsNeeded <= policy.switch_payback_calls;
    } else {
      paybackCallsNeeded = null;
      switchPaysWithinHorizon = false;
    }
  }

  return {
    stayUsd: round4(stayUsd),
    switchUsd: round4(switchUsd),
    cacheState,
    prefixTokens: prefix,
    paybackCallsNeeded,
    switchPaysWithinHorizon,
  };
}

function round4(n: number): number {
  return Math.round(n * 10000) / 10000;
}
