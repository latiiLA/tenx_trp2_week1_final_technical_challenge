# Harbor agent Dockerfiles install uv via curl; HTTP/2 often fails mid-stream.
# Rewrite to --http1.1 before harbor run (hub cache is gitignored).
$ErrorActionPreference = "Stop"
$cache = Join-Path (Split-Path $PSScriptRoot -Parent) "runs\_hub_cache"
Get-ChildItem $cache -Directory -ErrorAction SilentlyContinue | ForEach-Object {
  $df = Join-Path $_.FullName "environment\Dockerfile"
  if (-not (Test-Path $df)) { return }
  $t = Get-Content $df -Raw
  if ($t -match 'curl --http1\.1') { return }
  $n = $t -replace 'curl -fsSL "\$UV_URL"', 'curl --http1.1 -fsSL "$UV_URL"'
  if ($n -ne $t) {
    Set-Content -Path $df -Value $n -NoNewline
    Write-Host "patched $($_.Name)"
  }
}
