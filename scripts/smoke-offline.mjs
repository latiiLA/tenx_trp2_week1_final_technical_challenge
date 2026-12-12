/**
 * Offline smoke: load policy → rules engine → decide → write a sample JSONL trace + receipt.
 * No API keys / Docker required.
 */
import { mkdirSync, writeFileSync, appendFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const plugin = join(root, "plugin");

const { loadPolicy } = await import(pathToFileURL(join(plugin, "src/policy.ts")).href);
const { suggestRules } = await import(pathToFileURL(join(plugin, "src/engines/rules.ts")).href);
const { decide } = await import(pathToFileURL(join(plugin, "src/decide.ts")).href);
const { estimateStaySwitch } = await import(pathToFileURL(join(plugin, "src/switchCost.ts")).href);
const { normalizeUsage } = await import(pathToFileURL(join(plugin, "src/usage.ts")).href);
const { buildReceipt, formatPlainDecision } = await import(pathToFileURL(join(plugin, "src/traces.ts")).href);

const policy = loadPolicy(join(plugin, "policy.yaml"));
const features = {
  prefixTokens: 60_000,
  touchedPaths: ["src/utils/format.ts"],
  failedCommands: 2,
  stallTurns: 1,
  repeatEditRegion: false,
  successStreak: 0,
  forceStepUp: false,
  taskSummary: "offline smoke: fix failing unit test",
  lastCallAtMs: Date.now() - 2000,
  compactionSinceLastCall: false,
  currentTier: "T3",
  currentEffort: "medium",
  currentProvider: "anthropic",
  spentUsd: 0.12,
  routingEnabled: true,
  inSubtask: false,
  subtaskPinnedTier: null,
};

const suggestion = suggestRules(policy, features);
const decision = decide(policy, features, suggestion, { taskId: "smoke-offline", level: "in_session" });
const estCheap = estimateStaySwitch(policy, features, "T1");
const usage = normalizeUsage({
  usage: { input_tokens: 60000, output_tokens: 400, cache_read_input_tokens: 54000 },
});

const record = {
  ...decision.record,
  usage,
  outcome: "smoke_ok",
};

const traceDir = join(root, "traces");
const runDir = join(root, "runs", "smoke-offline");
mkdirSync(traceDir, { recursive: true });
mkdirSync(runDir, { recursive: true });
const tracePath = join(traceDir, "smoke-offline.jsonl");
writeFileSync(tracePath, "");
appendFileSync(tracePath, JSON.stringify(record) + "\n");

const receipt = buildReceipt([record], estCheap.stayUsd * 1.0);
writeFileSync(join(runDir, "receipt.json"), JSON.stringify(receipt, null, 2));
writeFileSync(
  join(root, "runs", "_plugin_loaded.json"),
  JSON.stringify(
    {
      plugin: "routed-harness",
      version: policy.version,
      smoke: "offline",
      ts: new Date().toISOString(),
    },
    null,
    2,
  ),
);

console.log("=== offline smoke OK ===");
console.log(formatPlainDecision(record));
console.log("warm switch economics (T3→T1):", estCheap);
console.log("wrote", tracePath);
console.log("wrote", join(runDir, "receipt.json"));
