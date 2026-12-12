# Run a single HELDOUT id × config as fast as possible once image+keys exist.
param(
  [Parameter(Mandatory=$true)][ValidateSet("A","B","Best")][string]$Config,
  [Parameter(Mandatory=$true)][string]$TaskId,
  [string]$Agent = "pi"
)
$ErrorActionPreference = "Stop"
$env:Path = "C:\Users\lataa\.local\bin;$env:Path"
$Root = Split-Path -Parent $PSScriptRoot
Set-Location $Root

if (-not $env:ANTHROPIC_API_KEY -and $Config -ne "B") {
  Write-Error "Set ANTHROPIC_API_KEY for config $Config"
}
if (-not $env:OPENAI_API_KEY -and $Config -eq "B") {
  Write-Error "Set OPENAI_API_KEY for config B"
}

$modelA = "anthropic/claude-sonnet-4-5"
$modelB = "openai/gpt-4.1-mini"
if ($Config -eq "B") { $model = $modelB; $effort = "low" } else { $model = $modelA; $effort = "medium" }

$pluginMount = (Resolve-Path ".\plugin").Path
$agentMountDir = Join-Path $Root ".pi-agent-harbor"
New-Item -ItemType Directory -Force -Path (Join-Path $agentMountDir "extensions") | Out-Null
@{ extensions = @("/root/.pi/agent/extensions/routed-harness") } | ConvertTo-Json |
  Set-Content (Join-Path $agentMountDir "settings.json") -Encoding utf8
$j = Join-Path $agentMountDir "extensions\routed-harness"
if (-not (Test-Path $j)) { New-Item -ItemType Junction -Path $j -Target $pluginMount -Force | Out-Null }

$mountsObj = @(@{ type="bind"; source=$agentMountDir; target="/root/.pi/agent"; read_only=$false })
$mounts = ($mountsObj | ConvertTo-Json -Compress -Depth 5)
if (-not $mounts.StartsWith("[")) { $mounts = "[$mounts]" }

$jobsDir = Join-Path $Root "runs" $Config
New-Item -ItemType Directory -Force -Path $jobsDir | Out-Null
$taskRef = "swe-rebench/$TaskId"

$ae = @("ROUTE_TASK_ID=$TaskId", "PI_CODING_AGENT_DIR=/root/.pi/agent")
if ($Config -eq "A") { $ae += "ROUTING_FORCE_OFF=1" }
elseif ($Config -eq "B") { $ae += @("ROUTING_FORCE_OFF=1","ROUTE_PIN=B") }
else { $ae += "ROUTE_ENGINE=rules" }
foreach ($k in @("ANTHROPIC_API_KEY","OPENAI_API_KEY","OPENROUTER_API_KEY")) {
  $v = [Environment]::GetEnvironmentVariable($k)
  if ($v) { $ae += "$k=$v" }
}

Write-Host "=== $Config $taskRef ==="
$args = @(
  "run","-t",$taskRef,"-a",$Agent,"-m",$model,
  "--ak","reasoning_effort=$effort","--ak","version=1.9.1",
  "--mounts",$mounts,"-n","1","-o",$jobsDir,
  "--agent-include-logs","pi.jsonl",
  "--environment-build-timeout-multiplier","6",
  "--timeout-multiplier","1.5",
  "--memory","ignore","--override-memory-mb","5500","--override-storage-mb","20000",
  "-y"
)
foreach ($e in $ae) { $args += @("--ae",$e) }
& harbor @args
exit $LASTEXITCODE
