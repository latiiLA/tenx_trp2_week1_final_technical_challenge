export type TierId = "T1" | "T2" | "T3";
export type Effort = "low" | "medium" | "high";

export type TierSpec = {
  role: string;
  provider: string;
  model_id: string;
  input_per_mtok: number;
  output_per_mtok: number;
  default_effort: Effort;
};

export type Policy = {
  version: string;
  pin_a: { tier: TierId; effort: Effort };
  pin_b: { tier: TierId; effort: Effort };
  best_engine: "rules" | "llm";
  cost_ceiling_usd: number;
  latency_target_ms: number;
  step_up_window_turns: number;
  step_up_min_signals: number;
  step_down_success_streak: number;
  step_down_confidence_min: number;
  cache_ttl_seconds: Record<string, number>;
  cache_read_mult: number;
  cache_write_mult: number;
  switch_payback_calls: number;
  path_floors: Array<{ paths: string[]; min_tier: TierId }>;
  tiers: Record<TierId, TierSpec>;
  effort_ladder: Effort[];
  expected_output_tokens: number;
};

export type SessionFeatures = {
  prefixTokens: number;
  touchedPaths: string[];
  failedCommands: number;
  stallTurns: number;
  repeatEditRegion: boolean;
  successStreak: number;
  forceStepUp: boolean;
  taskSummary: string;
  lastCallAtMs: number | null;
  compactionSinceLastCall: boolean;
  currentTier: TierId;
  currentEffort: Effort;
  currentProvider: string;
  spentUsd: number;
  routingEnabled: boolean;
  inSubtask: boolean;
  subtaskPinnedTier: TierId | null;
};

export type EngineSuggestion = {
  tier: TierId;
  effort: Effort;
  confidence: number;
  rationale: string;
  features: Record<string, number | string | boolean>;
  engineId: "rules" | "llm";
  source?: string;
};

export type CostEstimate = {
  stayUsd: number;
  switchUsd: number;
  cacheState: "warm" | "cold" | "cold_after_compaction" | "cold_subtask";
  prefixTokens: number;
  paybackCallsNeeded: number | null;
  switchPaysWithinHorizon: boolean;
};

export type DecisionRecord = {
  ts: string;
  taskId: string | null;
  level: "in_session" | "subtask";
  engine: EngineSuggestion;
  policyRule: string;
  floorApplied: TierId | null;
  chosen: {
    tier: TierId;
    effort: Effort;
    provider: string;
    model_id: string;
    switched: boolean;
    previousTier: TierId;
  };
  estimates: CostEstimate;
  usage: {
    inputTokens: number | null;
    outputTokens: number | null;
    cachedTokens: number | null;
    uncachedTokens: number | null;
    usageFieldsUsed: string[];
  } | null;
  outcome: string | null;
};
