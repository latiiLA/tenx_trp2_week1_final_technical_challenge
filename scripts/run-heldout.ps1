# Generate job YAMLs and run HELDOUT × configs. Requires API keys in env.
param(
  [ValidateSet("A","B","Best","All")][string]$Config = "Best",
  [string[]]$TaskIds = @(),
  [switch]$InstallOnly
)
$ErrorActionPreference = "Stop"
$env:Path = "C:\Users\lataa\.local\bin;$env:Path"
$Root = Split-Path -Parent $PSScriptRoot
Set-Location $Root

if (-not $TaskIds -or $TaskIds.Count -eq 0) {
  $TaskIds = Get-Content .\HELDOUT.md |
    ForEach-Object { $_.Trim() } |
    Where-Object { $_ -and $_ -notmatch '^#' -and $_ -match '__' }
}

$configs = if ($Config -eq "All") { @("Best","A","B") } else { @($Config) }

if (-not $InstallOnly) {
  if (-not $env:GEMINI_API_KEY -and -not $env:GOOGLE_API_KEY) {
    Write-Error "Set GEMINI_API_KEY (or GOOGLE_API_KEY) for A/Best (Gemini)"
  }
  if (($configs -contains "B") -and -not $env:GROQ_API_KEY) {
    Write-Error "Set GROQ_API_KEY for config B"
  }
}

foreach ($c in $configs) {
  foreach ($id in $TaskIds) {
    $extra = @()
    if ($InstallOnly) { $extra = @("--install-only") }
    $yaml = & node .\scripts\gen-job.mjs $c $id @extra
    Write-Host "=== RUNNING $c $id ($yaml) ==="
    & harbor run -c $yaml -y
    Write-Host "=== EXIT $LASTEXITCODE for $c $id ==="
  }
}
