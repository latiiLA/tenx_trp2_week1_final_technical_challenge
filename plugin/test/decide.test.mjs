import assert from "node:assert/strict";
import { dirname, join } from "node:path";
import { pathToFileURL } from "node:url";
import { fileURLToPath } from "node:url";
import test from "node:test";

const pluginRoot = join(dirname(fileURLToPath(import.meta.url)), "..");

async function load() {
  const policy = await import(pathToFileURL(join(pluginRoot, "src/policy.ts")).href);
  const decideMod = await import(pathToFileURL(join(pluginRoot, "src/decide.ts")).href);
  const switchCost = await import(pathToFileURL(join(pluginRoot, "src/switchCost.ts")).href);
  const usage = await import(pathToFileURL(join(pluginRoot, "src/usage.ts")).href);
  return { ...policy, ...decideMod, ...switchCost, ...usage };
}

function baseFeatures(over = {}) {
  return {
    prefixTokens: 60_000,
    touchedPaths: [],
    failedCommands: 0,
    stallTurns: 0,
    repeatEditRegion: false,
    successStreak: 0,
    forceStepUp: false,
    taskSummary: "fix a bug",
    lastCallAtMs: Date.now() - 1000,
    compactionSinceLastCall: false,
    currentTier: "T3",
    currentEffort: "medium",
    currentProvider: "anthropic",
    spentUsd: 0,
    routingEnabled: true,
    inSubtask: false,
    subtaskPinnedTier: null,
    ...over,
  };
}

test("policy version and 3x price ratio", async () => {
  const { loadPolicy } = await load();
  const p = loadPolicy(join(pluginRoot, "policy.yaml"));
  assert.match(p.version, /^1\.0\.0-final/);
  assert.ok(p.tiers.T3.input_per_mtok / p.tiers.T1.input_per_mtok >= 3);
});

test("floor raises engine suggestion; cannot go below", async () => {
  const { loadPolicy, decide } = await load();
  const policy = loadPolicy(join(pluginRoot, "policy.yaml"));
  const features = baseFeatures({
    touchedPaths: ["src/payments/charge.ts"],
    currentTier: "T3",
  });
  const suggestion = {
    tier: "T1",
    effort: "low",
    confidence: 0.9,
    rationale: "engine wants cheap",
    features: {},
    engineId: "rules",
  };
  const d = decide(policy, features, suggestion);
  assert.equal(d.chosenTier, "T3");
  assert.match(d.policyRule, /floor/);
});

test("warm cache makes switch dearer than stay", async () => {
  const { loadPolicy, estimateStaySwitch } = await load();
  const policy = loadPolicy(join(pluginRoot, "policy.yaml"));
  const features = baseFeatures({
    currentTier: "T3",
    prefixTokens: 60_000,
    lastCallAtMs: Date.now() - 500,
  });
  const est = estimateStaySwitch(policy, features, "T1");
  assert.equal(est.cacheState, "warm");
  assert.ok(est.switchUsd > est.stayUsd);
});

test("compaction marks cold cache", async () => {
  const { loadPolicy, estimateStaySwitch } = await load();
  const policy = loadPolicy(join(pluginRoot, "policy.yaml"));
  const features = baseFeatures({
    compactionSinceLastCall: true,
    lastCallAtMs: Date.now() - 100,
  });
  const est = estimateStaySwitch(policy, features, "T1");
  assert.equal(est.cacheState, "cold_after_compaction");
});

test("usage map prefers anthropic cache_read_input_tokens", async () => {
  const { normalizeUsage } = await load();
  const u = normalizeUsage({
    usage: { input_tokens: 1000, output_tokens: 50, cache_read_input_tokens: 800 },
  });
  assert.equal(u.cachedTokens, 800);
  assert.equal(u.uncachedTokens, 200);
  assert.ok(u.usageFieldsUsed.includes("cache_read_input_tokens"));
});

test("usage map records missing cache field", async () => {
  const { normalizeUsage } = await load();
  const u = normalizeUsage({ usage: { input_tokens: 100, output_tokens: 10 } });
  assert.equal(u.cachedTokens, null);
  assert.ok(u.usageFieldsUsed.includes("cache_field_missing"));
});

test("kill switch pins A", async () => {
  const { loadPolicy, decide } = await load();
  const policy = loadPolicy(join(pluginRoot, "policy.yaml"));
  const features = baseFeatures({ routingEnabled: false, currentTier: "T1" });
  const suggestion = {
    tier: "T1",
    effort: "low",
    confidence: 1,
    rationale: "x",
    features: {},
    engineId: "rules",
  };
  const d = decide(policy, features, suggestion);
  assert.equal(d.chosenTier, "T3");
  assert.equal(d.policyRule, "kill_switch_route_off");
});
