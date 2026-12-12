/**
 * Copperline Routed Harness — Pi plugin
 *
 * Ours: policy-separated engines, switch-cost pricing, floors, /route, JSONL traces.
 * Inspired by (not forked line-by-line): pi-jev-router (session pin via Jev) and
 * open plan-stepdown extensions (before_provider_request model/effort rewrite).
 */
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import type { ExtensionAPI, ExtensionContext } from "@earendil-works/pi-coding-agent";
import { decide } from "./src/decide.ts";
import { suggestLlm } from "./src/engines/llm.ts";
import { suggestRules } from "./src/engines/rules.ts";
import { loadPolicy, modelRef } from "./src/policy.ts";
import {
  appendDecision,
  buildReceipt,
  defaultTracePath,
  formatPlainDecision,
} from "./src/traces.ts";
import type { DecisionRecord, Effort, Policy, SessionFeatures, TierId } from "./src/types.ts";
import { normalizeUsage } from "./src/usage.ts";

const PLUGIN_ROOT = dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = resolve(PLUGIN_ROOT, "..");

type State = {
  policy: Policy;
  routingEnabled: boolean;
  currentTier: TierId;
  currentEffort: Effort;
  lastCallAtMs: number | null;
  compactionSinceLastCall: boolean;
  failedCommands: number;
  stallTurns: number;
  successStreak: number;
  repeatEditRegion: boolean;
  forceStepUp: boolean;
  touchedPaths: string[];
  spentUsd: number;
  inSubtask: boolean;
  subtaskPinnedTier: TierId | null;
  taskId: string | null;
  taskSummary: string;
  decisions: DecisionRecord[];
  pendingRecord: DecisionRecord | null;
  lastPayloadModel: string | null;
};

function initialState(policy: Policy): State {
  return {
    policy,
    routingEnabled: true,
    currentTier: policy.pin_a.tier,
    currentEffort: policy.pin_a.effort,
    lastCallAtMs: null,
    compactionSinceLastCall: false,
    failedCommands: 0,
    stallTurns: 0,
    successStreak: 0,
    repeatEditRegion: false,
    forceStepUp: false,
    touchedPaths: [],
    spentUsd: 0,
    inSubtask: false,
    subtaskPinnedTier: null,
    taskId: process.env.HARBOR_TASK_ID ?? process.env.ROUTE_TASK_ID ?? null,
    taskSummary: "",
    decisions: [],
    pendingRecord: null,
    lastPayloadModel: null,
  };
}

function featuresFrom(state: State, ctx: ExtensionContext): SessionFeatures {
  const usage = ctx.getContextUsage?.();
  const prefixTokens =
    typeof usage === "object" && usage && "tokens" in usage
      ? Number((usage as { tokens?: number }).tokens ?? 0)
      : typeof usage === "object" && usage && "used" in usage
        ? Number((usage as { used?: number }).used ?? 0)
        : 0;

  const model = ctx.model;
  const provider = model?.provider ?? state.policy.tiers[state.currentTier].provider;

  return {
    prefixTokens: Number.isFinite(prefixTokens) ? prefixTokens : 0,
    touchedPaths: state.touchedPaths,
    failedCommands: state.failedCommands,
    stallTurns: state.stallTurns,
    repeatEditRegion: state.repeatEditRegion,
    successStreak: state.successStreak,
    forceStepUp: state.forceStepUp,
    taskSummary: state.taskSummary,
    lastCallAtMs: state.lastCallAtMs,
    compactionSinceLastCall: state.compactionSinceLastCall,
    currentTier: state.currentTier,
    currentEffort: state.currentEffort,
    currentProvider: provider,
    spentUsd: state.spentUsd,
    routingEnabled: state.routingEnabled,
    inSubtask: state.inSubtask,
    subtaskPinnedTier: state.subtaskPinnedTier,
  };
}

function engineId(policy: Policy): "rules" | "llm" {
  const env = process.env.ROUTE_ENGINE;
  if (env === "rules" || env === "llm") return env;
  return policy.best_engine;
}

async function suggest(policy: Policy, features: SessionFeatures) {
  return engineId(policy) === "llm" ? suggestLlm(policy, features) : suggestRules(policy, features);
}

async function applyModel(
  pi: ExtensionAPI,
  ctx: ExtensionContext,
  policy: Policy,
  tier: TierId,
  effort: Effort,
): Promise<boolean> {
  const spec = policy.tiers[tier];
  const model = ctx.modelRegistry.find(spec.provider, spec.model_id);
  if (!model) {
    ctx.ui.notify(
      `routed-harness: model ${spec.provider}/${spec.model_id} not found — check /login and pool`,
      "error",
    );
    return false;
  }
  if (!ctx.modelRegistry.hasConfiguredAuth(model)) {
    ctx.ui.notify(`routed-harness: no auth for ${spec.provider}`, "error");
    return false;
  }
  const ok = await pi.setModel(model);
  if (!ok) return false;
  try {
    pi.setThinkingLevel?.(effort);
  } catch {
    // Some models clamp thinking levels; ignore.
  }
  return true;
}

function rewritePayloadModel(
  payload: unknown,
  provider: string,
  modelId: string,
  effort: Effort,
  wireProvider: string | undefined,
): unknown {
  if (!payload || typeof payload !== "object") return payload;
  const p = { ...(payload as Record<string, unknown>) };
  // Groq/OpenAI-compatible endpoints reject unknown top-level fields (e.g. _routed_harness).
  // Only rewrite model/effort when the wire provider matches the chosen tier provider.
  const sameProvider =
    !wireProvider || wireProvider === provider || (wireProvider === "google" && provider === "gemini");
  if (sameProvider) {
    if ("model" in p) p.model = modelId;
    if (p.reasoning && typeof p.reasoning === "object") {
      p.reasoning = { ...(p.reasoning as object), effort };
    }
    if ("reasoning_effort" in p) p.reasoning_effort = effort;
    if ("thinking" in p && typeof p.thinking === "object") {
      p.thinking = { ...(p.thinking as object), type: "enabled" };
    }
  }
  return p;
}

export default function routedHarness(pi: ExtensionAPI): void {
  let state = initialState(loadPolicy());

  pi.on("session_start", async (_event, ctx) => {
    state = initialState(loadPolicy());
    state.taskSummary = "";
    // Best can start on mid tier (e.g. Groq 120b) to avoid Gemini free-tier RPM kills.
    const startTier = process.env.ROUTE_START_TIER as TierId | undefined;
    if (startTier && state.policy.tiers[startTier]) {
      state.currentTier = startTier;
      state.currentEffort = state.policy.tiers[startTier].default_effort;
    }
    // Harbor A/B pins: force routing off and optional B pin
    if (process.env.ROUTING_FORCE_OFF === "1") {
      state.routingEnabled = false;
      if (process.env.ROUTE_PIN === "B") {
        state.currentTier = state.policy.pin_b.tier;
        state.currentEffort = state.policy.pin_b.effort;
      } else {
        state.currentTier = state.policy.pin_a.tier;
        state.currentEffort = state.policy.pin_a.effort;
      }
      await applyModel(pi, ctx, state.policy, state.currentTier, state.currentEffort);
    }
    ctx.ui.notify(`routed-harness ${state.policy.version} loaded (engine=${engineId(state.policy)})`, "info");
    // Prove plugin loaded in Harbor traces
    const marker = join(REPO_ROOT, "runs", "_plugin_loaded.json");
    try {
      mkdirSync(dirname(marker), { recursive: true });
      writeFileSync(
        marker,
        JSON.stringify(
          {
            plugin: "routed-harness",
            version: state.policy.version,
            piHint: process.env.PI_VERSION ?? "see README pin",
            harborTaskId: state.taskId,
            ts: new Date().toISOString(),
          },
          null,
          2,
        ),
      );
    } catch {
      // non-fatal in read-only mounts
    }
  });

  pi.on("session_compact", () => {
    state.compactionSinceLastCall = true;
  });

  pi.on("tool_result", (event) => {
    const text = JSON.stringify(event ?? {});
    if (/exit[_ ]?code["']?\s*[:=]\s*[1-9]/i.test(text) || /"failed"|non-zero|FAILED/i.test(text)) {
      state.failedCommands += 1;
      state.successStreak = 0;
    } else if (/pass|ok|exit[_ ]?code["']?\s*[:=]\s*0/i.test(text)) {
      state.successStreak += 1;
      state.failedCommands = Math.max(0, state.failedCommands - 1);
    }
    // Path touches from tool args
    const paths = text.match(/[\w./\\-]+\.(?:ts|tsx|js|py|go|rs|java|yml|yaml|json|md)/g) ?? [];
    for (const p of paths.slice(0, 20)) {
      if (!state.touchedPaths.includes(p)) state.touchedPaths.push(p);
    }
  });

  pi.on("before_agent_start", (event) => {
    const prompt = String((event as { prompt?: string })?.prompt ?? "");
    if (prompt) state.taskSummary = prompt.slice(0, 4000);
  });

  pi.on("before_provider_request", async (event, ctx) => {
    const suggestion = await suggest(state.policy, featuresFrom(state, ctx));
    const decision = decide(state.policy, featuresFrom(state, ctx), suggestion, {
      taskId: state.taskId,
    });

    state.forceStepUp = false;

    if (decision.switched || decision.chosenEffort !== state.currentEffort) {
      await applyModel(pi, ctx, state.policy, decision.chosenTier, decision.chosenEffort);
    }

    state.currentTier = decision.chosenTier;
    state.currentEffort = decision.chosenEffort;

    const record: DecisionRecord = {
      ...decision.record,
      usage: null,
      outcome: null,
    };
    state.pendingRecord = record;
    state.decisions.push(record);
    appendDecision(defaultTracePath(REPO_ROOT, state.taskId), record);

    const spec = state.policy.tiers[decision.chosenTier];
    state.lastPayloadModel = `${spec.provider}/${spec.model_id}`;

    // Same-provider: rewrite model/effort on the wire. Cross-provider relies on setModel.
    // Never rewrite messages/system/tools (context integrity). Never inject debug keys (Groq 400).
    const wireProvider = ctx.model?.provider;
    const payload = rewritePayloadModel(
      event.payload,
      spec.provider,
      spec.model_id,
      decision.chosenEffort,
      wireProvider,
    );
    return payload;
  });

  pi.on("after_provider_response", (event) => {
    const usage = normalizeUsage(event);
    if (state.pendingRecord) {
      state.pendingRecord.usage = usage;
      // Append a follow-up usage line so traces show reconciliation
      appendDecision(defaultTracePath(REPO_ROOT, state.taskId), {
        ...state.pendingRecord,
        policyRule: `${state.pendingRecord.policyRule}|usage_reconcile`,
        usage,
      });
    }
    state.lastCallAtMs = Date.now();
    state.compactionSinceLastCall = false;
    state.spentUsd += state.pendingRecord
      ? state.pendingRecord.chosen.switched
        ? state.pendingRecord.estimates.switchUsd
        : state.pendingRecord.estimates.stayUsd
      : 0;
  });

  pi.on("agent_end", (_event, ctx) => {
    // Estimate pinned-A cost = sum of stay estimates as if always T3 (labelled estimate)
    let pinnedA = 0;
    for (const d of state.decisions) {
      pinnedA += d.estimates.stayUsd; // conservative placeholder; receipt labels estimate
    }
    // Better: re-price each decision's prefix as T3 warm/cold — use stay when already T3 else scale
    pinnedA = state.decisions.reduce((acc, d) => {
      if (d.chosen.previousTier === "T3" || d.chosen.tier === "T3") return acc + d.estimates.stayUsd;
      return acc + d.estimates.stayUsd * (state.policy.tiers.T3.input_per_mtok / Math.max(0.01, state.policy.tiers[d.chosen.previousTier].input_per_mtok));
    }, 0);

    const receipt = buildReceipt(state.decisions, Math.round(pinnedA * 10000) / 10000);
    const out = join(REPO_ROOT, "runs", state.taskId ?? "session", "receipt.json");
    try {
      mkdirSync(dirname(out), { recursive: true });
      writeFileSync(out, JSON.stringify(receipt, null, 2));
    } catch {
      // ignore
    }
    ctx.ui.notify(
      `routed-harness receipt: mix=${JSON.stringify(receipt.modelMix)} cost≈$${receipt.costUsd} cacheHit=${receipt.cacheHitRate} switches=${receipt.switches} pinnedA≈$${receipt.estimatedCostIfPinnedA} (estimate)`,
      "info",
    );
  });

  pi.registerCommand("route", {
    description: "Explain latest routing decisions; off|on|up|subtask|status",
    handler: async (args, ctx) => {
      const a = (args ?? "").trim().split(/\s+/);
      const cmd = a[0]?.toLowerCase() ?? "";

      if (cmd === "off") {
        state.routingEnabled = false;
        await applyModel(pi, ctx, state.policy, state.policy.pin_a.tier, state.policy.pin_a.effort);
        state.currentTier = state.policy.pin_a.tier;
        state.currentEffort = state.policy.pin_a.effort;
        ctx.ui.notify("Routing OFF — pinned to configuration A (T3)", "info");
        return;
      }
      if (cmd === "on") {
        state.routingEnabled = true;
        ctx.ui.notify("Routing ON — policy restored", "info");
        return;
      }
      if (cmd === "up") {
        state.forceStepUp = true;
        ctx.ui.notify("Step-up signal queued for next LLM call", "info");
        return;
      }
      if (cmd === "subtask") {
        const goal = a.slice(1).join(" ") || state.taskSummary || "(no goal)";
        state.inSubtask = true;
        const suggestion = await suggest(state.policy, featuresFrom(state, ctx));
        const decision = decide(
          state.policy,
          { ...featuresFrom(state, ctx), inSubtask: true, prefixTokens: 0, lastCallAtMs: null, compactionSinceLastCall: false },
          suggestion,
          { taskId: state.taskId, level: "subtask" },
        );
        state.subtaskPinnedTier = decision.chosenTier;
        const spec = [
          "# Sub-task spec (plugin-assembled; parent history not included)",
          `Goal: ${goal}`,
          `Constraints: respect path floors; do not lower tier below policy floor`,
          `Touched paths: ${state.touchedPaths.join(", ") || "(none yet)"}`,
          `Failing signals: failedCommands=${state.failedCommands} stalls=${state.stallTurns}`,
          `Chosen child model: ${modelRef(state.policy, decision.chosenTier)} @ ${decision.chosenEffort}`,
        ].join("\n");
        const record: DecisionRecord = { ...decision.record, usage: null, outcome: null };
        state.decisions.push(record);
        appendDecision(defaultTracePath(REPO_ROOT, state.taskId), record);
        ctx.ui.notify(spec, "info");
        return;
      }
      if (cmd === "status" || cmd === "") {
        const latest = state.decisions.slice(-5);
        const lines = [
          `routed-harness ${state.policy.version} routing=${state.routingEnabled ? "on" : "off"} engine=${engineId(state.policy)}`,
          `current=${modelRef(state.policy, state.currentTier)} effort=${state.currentEffort}`,
          `lastPayloadModel=${state.lastPayloadModel ?? "n/a"} (setModel timing check)`,
          ...latest.map((d) => formatPlainDecision(d)),
        ];
        ctx.ui.notify(lines.join("\n\n"), "info");
        return;
      }
      ctx.ui.notify("Usage: /route [status|off|on|up|subtask <goal>]", "error");
    },
  });
}
