# Run A / B / Best on HELDOUT.md via Harbor Hub tasks + Pi.
# Prerequisites: Docker Desktop running, uv+harbor on PATH, provider keys in env.
# Usage:
#   $env:ADAPTER_DIR = "$PWD\tools\pi-harbor-adapter"   # optional if using built-in -a pi
#   .\scripts\run-harbor.ps1 -Config Best
#   .\scripts\run-harbor.ps1 -Config A -TaskIdsFile .\HELDOUT.md
#   .\scripts\run-harbor.ps1 -Config Best -InstallOnly   # free smoke: install agent only

param(
  [ValidateSet("A", "B", "Best")]
  [string]$Config = "Best",
  [string]$TaskIdsFile = ".\HELDOUT.md",
  [string]$AdapterDir = $env:ADAPTER_DIR,
  [string]$OutRoot = ".\runs",
  [string]$Agent = "pi",  # built-in Harbor pi; or "pi_harbor_adapter:PiAgent" with ADAPTER_DIR
  [switch]$InstallOnly,
  [int]$Concurrent = 1,
  [double]$EnvBuildTimeoutMult = 4.0,
  [double]$TimeoutMult = 1.5,
  # Host Docker Desktop often has <8GiB; task.toml asks for 8G — override down.
  [int]$OverrideMemoryMb = 5500,
  [int]$OverrideStorageMb = 20000
)

$ErrorActionPreference = "Stop"
$env:Path = "C:\Users\lataa\.local\bin;$env:Path"
$Root = Split-Path -Parent $PSScriptRoot
Set-Location $Root

if (-not $AdapterDir) {
  $AdapterDir = Join-Path $Root "tools\pi-harbor-adapter"
}

$ids = Get-Content -LiteralPath $TaskIdsFile |
  ForEach-Object { $_.Trim() } |
  Where-Object { $_ -and $_ -notmatch '^#' -and $_ -match '[\w.-]+__[\w.-]+' }

if (-not $ids) {
  Write-Error "No task ids found in $TaskIdsFile"
}

$modelA = "anthropic/claude-sonnet-4-5"
$modelB = "openai/gpt-4.1-mini"
$thinkingA = "medium"
$thinkingB = "low"

$pluginMount = (Resolve-Path ".\plugin").Path
$agentMountDir = Join-Path $Root ".pi-agent-harbor"
New-Item -ItemType Directory -Force -Path (Join-Path $agentMountDir "extensions") | Out-Null

# Minimal Pi settings that load our plugin inside the container
$settings = @{
  extensions = @("/root/.pi/agent/extensions/routed-harness")
} | ConvertTo-Json
Set-Content -LiteralPath (Join-Path $agentMountDir "settings.json") -Value $settings -Encoding utf8

$junction = Join-Path $agentMountDir "extensions\routed-harness"
if (-not (Test-Path $junction)) {
  New-Item -ItemType Junction -Path $junction -Target $pluginMount -Force | Out-Null
}

$mountsObj = @(
  @{
    type = "bind"
    source = ($agentMountDir -replace '\\', '/')
    target = "/root/.pi/agent"
    read_only = $false
  }
)
# Windows path for Docker Desktop often needs the host path as-is in JSON
$mountsObj[0].source = $agentMountDir
$mounts = ($mountsObj | ConvertTo-Json -Compress -Depth 5)
if (-not $mounts.StartsWith("[")) { $mounts = "[$mounts]" }

foreach ($id in $ids) {
  $taskRef = "swe-rebench/$id"
  $jobsDir = Join-Path $OutRoot $Config
  New-Item -ItemType Directory -Force -Path $jobsDir | Out-Null

  if ($Config -eq "A") {
    $model = $modelA
    $thinking = $thinkingA
    $extraEnv = @("ROUTE_TASK_ID=$id", "ROUTING_FORCE_OFF=1", "PI_CODING_AGENT_DIR=/root/.pi/agent")
  } elseif ($Config -eq "B") {
    $model = $modelB
    $thinking = $thinkingB
    $extraEnv = @("ROUTE_TASK_ID=$id", "ROUTING_FORCE_OFF=1", "ROUTE_PIN=B", "PI_CODING_AGENT_DIR=/root/.pi/agent")
  } else {
    $model = $modelA
    $thinking = $thinkingA
    $extraEnv = @("ROUTE_TASK_ID=$id", "ROUTE_ENGINE=rules", "PI_CODING_AGENT_DIR=/root/.pi/agent")
  }

  # Pass through provider keys if present (container-only; do not commit)
  foreach ($k in @("ANTHROPIC_API_KEY", "OPENAI_API_KEY", "OPENROUTER_API_KEY", "AI_GATEWAY_API_KEY")) {
    $v = [Environment]::GetEnvironmentVariable($k)
    if ($v) { $extraEnv += "$k=$v" }
  }

  Write-Host "=== $Config $taskRef → $jobsDir (agent=$Agent) ==="

  # Built-in `pi` uses reasoning_effort; external adapter uses thinking=
  $effortKey = if ($Agent -eq "pi") { "reasoning_effort=$thinking" } else { "thinking=$thinking" }

  $harborArgs = @(
    "run",
    "-t", $taskRef,
    "-a", $Agent,
    "-m", $model,
    "--ak", $effortKey,
    "--ak", "version=1.9.1",
    "--mounts", $mounts,
    "-n", "$Concurrent",
    "-o", $jobsDir,
    "--agent-include-logs", "pi.jsonl",
    "--environment-build-timeout-multiplier", "$EnvBuildTimeoutMult",
    "--timeout-multiplier", "$TimeoutMult",
    "--memory", "ignore",
    "--override-memory-mb", "$OverrideMemoryMb",
    "--override-storage-mb", "$OverrideStorageMb",
    "-y"
  )
  foreach ($e in $extraEnv) {
    $harborArgs += @("--ae", $e)
  }
  if ($InstallOnly) {
    $harborArgs += "--install-only"
  }

  if ($Agent -like "pi_harbor_adapter*") {
    & uv run --project $AdapterDir harbor @harborArgs
  } else {
    & harbor @harborArgs
  }

  if ($LASTEXITCODE -ne 0) {
    Write-Warning "Harbor exited $LASTEXITCODE for $taskRef ($Config)"
  }

  "config=$Config model=$model thinking=$thinking task=$id agent=$Agent ts=$(Get-Date -Format o)" |
    Set-Content -LiteralPath (Join-Path $jobsDir "$id.run_meta.txt")
}

Write-Host "Done. Fill RESULTS.md only from runs/ + traces/."
