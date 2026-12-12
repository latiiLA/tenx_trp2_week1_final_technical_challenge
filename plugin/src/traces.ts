import { appendFileSync, mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import type { DecisionRecord } from "./types.ts";

export function defaultTracePath(repoRoot: string, taskId: string | null): string {
  const id = (taskId ?? "session").replace(/[^\w.\-]+/g, "_");
  return join(repoRoot, "traces", `${id}.jsonl`);
}

export function appendDecision(filePath: string, record: DecisionRecord): void {
  mkdirSync(dirname(filePath), { recursive: true });
  appendFileSync(filePath, `${JSON.stringify(record)}\n`, "utf8");
}

export function formatPlainDecision(record: DecisionRecord): string {
  const c = record.chosen;
  const e = record.estimates;
  return [
    `Decision @ ${record.ts}`,
    `  Engine (${record.engine.engineId}/${record.engine.source ?? record.engine.engineId}): suggested ${record.engine.tier}@${record.engine.effort} (conf ${record.engine.confidence.toFixed(2)})`,
    `  Policy rule: ${record.policyRule}${record.floorApplied ? ` (floor ${record.floorApplied})` : ""}`,
    `  Chose: ${c.provider}/${c.model_id} (${c.tier}, effort ${c.effort})${c.switched ? ` — switched from ${c.previousTier}` : " — stayed"}`,
    `  Cache: ${e.cacheState}; stay≈$${e.stayUsd} switch≈$${e.switchUsd}; payback=${e.paybackCallsNeeded ?? "n/a"}`,
    record.usage
      ? `  Usage: in=${record.usage.inputTokens} out=${record.usage.outputTokens} cached=${record.usage.cachedTokens} fields=${record.usage.usageFieldsUsed.join(",")}`
      : `  Usage: (pending)`,
  ].join("\n");
}

export type Receipt = {
  taskId: string | null;
  modelMix: Record<string, number>;
  costUsd: number;
  cacheHitRate: number | null;
  switches: number;
  estimatedCostIfPinnedA: number;
  estimatedCostIfPinnedANote: "estimate";
  decisions: number;
};

export function buildReceipt(
  records: DecisionRecord[],
  estimatedCostIfPinnedA: number,
): Receipt {
  const modelMix: Record<string, number> = {};
  let costUsd = 0;
  let cached = 0;
  let input = 0;
  let switches = 0;
  for (const r of records) {
    const key = `${r.chosen.provider}/${r.chosen.model_id}`;
    modelMix[key] = (modelMix[key] ?? 0) + 1;
    if (r.chosen.switched) switches += 1;
    if (r.usage?.cachedTokens != null) cached += r.usage.cachedTokens;
    if (r.usage?.inputTokens != null) input += r.usage.inputTokens;
    // Rough cost from estimates when actual $ not present
    costUsd += r.chosen.switched ? r.estimates.switchUsd : r.estimates.stayUsd;
  }
  return {
    taskId: records[0]?.taskId ?? null,
    modelMix,
    costUsd: Math.round(costUsd * 10000) / 10000,
    cacheHitRate: input > 0 ? Math.round((cached / input) * 1000) / 1000 : null,
    switches,
    estimatedCostIfPinnedA,
    estimatedCostIfPinnedANote: "estimate",
    decisions: records.length,
  };
}
