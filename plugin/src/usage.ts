/**
 * Provider usage field map — guards usage-field-drift (interim prediction).
 * Prefer known keys; never silently treat a missing cache field as zero without recording which keys were seen.
 */

export type NormalizedUsage = {
  inputTokens: number | null;
  outputTokens: number | null;
  cachedTokens: number | null;
  uncachedTokens: number | null;
  usageFieldsUsed: string[];
};

const CACHED_KEYS = [
  "cache_read_input_tokens", // Anthropic
  "cached_tokens", // OpenAI-style
  "cache_read_tokens",
  "input_tokens_cached",
] as const;

const INPUT_KEYS = ["input_tokens", "prompt_tokens", "inputTokens"] as const;
const OUTPUT_KEYS = ["output_tokens", "completion_tokens", "outputTokens"] as const;

export function normalizeUsage(raw: unknown): NormalizedUsage {
  const fields: string[] = [];
  const obj = asRecord(raw) ?? {};
  // Also dig into nested usage / usage.prompt_tokens_details
  const usage = asRecord(obj.usage) ?? obj;
  const details =
    asRecord(usage.prompt_tokens_details) ??
    asRecord(usage.input_tokens_details) ??
    {};

  const inputTokens = firstNumber(usage, INPUT_KEYS, fields);
  const outputTokens = firstNumber(usage, OUTPUT_KEYS, fields);

  let cachedTokens = firstNumber(usage, CACHED_KEYS, fields);
  if (cachedTokens == null) {
    cachedTokens = firstNumber(details, ["cached_tokens", "cache_read_input_tokens"], fields);
  }

  let uncachedTokens: number | null = null;
  if (inputTokens != null && cachedTokens != null) {
    uncachedTokens = Math.max(0, inputTokens - cachedTokens);
    fields.push("derived_uncached");
  } else if (typeof usage.cache_creation_input_tokens === "number") {
    // Anthropic write tokens are not "cached reads"
    fields.push("cache_creation_input_tokens");
  }

  if (cachedTokens == null) {
    fields.push("cache_field_missing");
  }

  return {
    inputTokens,
    outputTokens,
    cachedTokens,
    uncachedTokens,
    usageFieldsUsed: fields,
  };
}

function asRecord(v: unknown): Record<string, unknown> | null {
  return typeof v === "object" && v !== null && !Array.isArray(v)
    ? (v as Record<string, unknown>)
    : null;
}

function firstNumber(
  obj: Record<string, unknown>,
  keys: readonly string[],
  fields: string[],
): number | null {
  for (const k of keys) {
    const v = obj[k];
    if (typeof v === "number" && Number.isFinite(v)) {
      fields.push(k);
      return v;
    }
  }
  return null;
}
