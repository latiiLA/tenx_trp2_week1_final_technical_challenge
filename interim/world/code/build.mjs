/**
 * Emits importable JSON next to the markdown world.
 * Run: node build.mjs
 */
import { writeFileSync, mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = dirname(fileURLToPath(import.meta.url));
const outDir = join(__dirname, "..", "dist");

// Inline the package here so build works without a TS toolchain.
// Keep in sync with world.ts + incidents.ts (source of truth for edits).
const { createRequire } = await import("node:module");

async function loadViaTsx() {
  try {
    const { register } = await import("node:module");
    // Prefer compiled-free dynamic import through tsx if available
    const { spawnSync } = await import("node:child_process");
    const r = spawnSync(
      process.execPath,
      ["--import", "tsx", join(__dirname, "emit.ts")],
      { encoding: "utf8", cwd: __dirname }
    );
    if (r.status === 0) return true;
  } catch {
    /* fall through */
  }
  return false;
}

// Static emit (always works): write the JSON mirrors maintained beside TS.
import { readFileSync } from "node:fs";

function writeStaticFromExisting() {
  // If package.json dist already exists from a previous run, skip.
}

mkdirSync(outDir, { recursive: true });
mkdirSync(join(outDir, "incidents"), { recursive: true });

// Generate by evaluating a tiny hand-maintained JSON builder script path:
// Prefer running emit with npx tsx
import { spawnSync } from "node:child_process";

const emit = spawnSync(
  "npx",
  ["--yes", "tsx", join(__dirname, "emit.ts")],
  { encoding: "utf8", cwd: __dirname, shell: true }
);

if (emit.status !== 0) {
  console.error(emit.stdout);
  console.error(emit.stderr);
  console.error("tsx emit failed; writing fallback note");
  writeFileSync(
    join(outDir, "README.txt"),
    "Run: npx tsx emit.ts  (requires network once for tsx)\n",
    "utf8"
  );
  process.exit(1);
}

console.log(emit.stdout);
process.exit(0);
