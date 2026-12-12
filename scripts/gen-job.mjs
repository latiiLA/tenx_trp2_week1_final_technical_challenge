#!/usr/bin/env node
import { writeFileSync, mkdirSync, readFileSync, readdirSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

/** Reuse keys already embedded in gitignored runs/_jobs/*.yaml when env is empty. */
function hydrateKeysFromPriorJobs(jobsRoot, into) {
  const needed = [
    "GEMINI_API_KEY",
    "GOOGLE_API_KEY",
    "GOOGLE_GENERATIVE_AI_API_KEY",
    "GROQ_API_KEY",
  ].filter((k) => !into[k] && !process.env[k]);
  if (!needed.length) return;
  let files = [];
  try {
    files = readdirSync(jobsRoot).filter((f) => f.endsWith(".yaml"));
  } catch {
    return;
  }
  for (const f of files) {
    let text = "";
    try {
      text = readFileSync(join(jobsRoot, f), "utf8");
    } catch {
      continue;
    }
    for (const k of needed) {
      if (into[k] || process.env[k]) continue;
      const m = text.match(new RegExp(`${k}:\\s*"([^"]*)"`));
      if (m?.[1]) into[k] = m[1];
    }
    if (needed.every((k) => into[k] || process.env[k])) break;
  }
}

const [config, taskId, installOnlyArg] = process.argv.slice(2);
if (!config || !taskId) {
  console.error("Usage: node scripts/gen-job.mjs <A|B|Best> <task_id> [--install-only]");
  process.exit(1);
}
const installOnly = installOnlyArg === "--install-only";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const plugin = resolve(root, "plugin").replace(/\\/g, "/");
const settingsHost = resolve(root, ".pi-agent-harbor", "settings.json").replace(/\\/g, "/");
const piBundle = resolve(root, "tools", "pi-linux-bundle").replace(/\\/g, "/");
const fakeNvm = resolve(root, "tools", "fake-nvm").replace(/\\/g, "/");
const jobsDir = join(root, "runs", config).replace(/\\/g, "/");
const taskPath = join(root, "runs", "_hub_cache", taskId).replace(/\\/g, "/");

// Gemini free tier ~5 RPM kills agent loops (Best/copier hit 429 → reward 0).
// Best uses Groq 120b; A stays Google (second provider); B stays Groq 20b.
const model =
  config === "B"
    ? "groq/openai/gpt-oss-20b"
    : config === "Best"
      ? "groq/openai/gpt-oss-120b"
      : "google/gemini-3.8-flash";
const effort = config === "B" ? "low" : "medium";

const env = {
  PI_CODING_AGENT_DIR: "/root/.pi/agent",
  ROUTE_TASK_ID: taskId,
  // Prebuilt Linux Node+Pi (avoids flaky nvm git clone in task containers)
  PATH: "/opt/harbor-pi/bin:/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin",
};
if (config === "A") env.ROUTING_FORCE_OFF = "1";
else if (config === "B") {
  env.ROUTING_FORCE_OFF = "1";
  env.ROUTE_PIN = "B";
} else {
  env.ROUTE_ENGINE = "rules";
  // Prefer Groq 120b mid-tier start — Gemini free tier is ~5 RPM and kills agent loops.
  env.ROUTE_START_TIER = "T2";
}

// Explicitly forward keys (Harbor may not auto-inject for google/* when LiteLLM can't resolve the slug).
// YAML lands under runs/_jobs/ which is gitignored — never commit these files.
const outDirEarly = join(root, "runs", "_jobs");
hydrateKeysFromPriorJobs(outDirEarly, env);
for (const k of [
  "GEMINI_API_KEY",
  "GOOGLE_API_KEY",
  "GOOGLE_GENERATIVE_AI_API_KEY",
  "GROQ_API_KEY",
]) {
  if (process.env[k]) env[k] = process.env[k];
}

const stamp = new Date().toISOString().replace(/[:.]/g, "-").slice(0, 19);
const yaml = `job_name: ${config}-${taskId}-${stamp}
jobs_dir: "${jobsDir}"
n_concurrent_trials: 1
install_only: ${installOnly}
skip_credential_checks: ${installOnly}
environment_build_timeout_multiplier: 6
timeout_multiplier: 2.0
agent_setup_timeout_multiplier: 12
agents:
  - name: pi
    model_name: ${model}
    kwargs:
      reasoning_effort: ${effort}
      version: "1.9.1"
      skip_install: true
    env:
${Object.entries(env)
  .map(([k, v]) => `      ${k}: ${JSON.stringify(v)}`)
  .join("\n")}
tasks:
  - path: "${taskPath}"
environment:
  # Keep containers until Harbor finishes log download (avoids RuntimeError resolve 'main')
  delete: false
  memory: ignore
  override_memory_mb: 5500
  mounts:
    - type: bind
      source: "${piBundle}"
      target: /opt/harbor-pi
      read_only: true
    - type: bind
      source: "${fakeNvm}"
      target: /root/.nvm
      read_only: true
    - type: bind
      source: "${plugin}"
      target: /root/.pi/agent/extensions/routed-harness
      read_only: true
    - type: bind
      source: "${settingsHost}"
      target: /root/.pi/agent/settings.json
      read_only: true
`;

const outDir = join(root, "runs", "_jobs");
mkdirSync(outDir, { recursive: true });
const out = join(outDir, `${config}__${taskId}.yaml`);
writeFileSync(out, yaml);
console.log(out);
