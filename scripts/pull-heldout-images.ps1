# Pre-pull SWE-rebench base images listed in runs/_base_images.txt
$ErrorActionPreference = "Continue"
$env:Path = "C:\Users\lataa\.local\bin;$env:Path"
$Root = Split-Path -Parent $PSScriptRoot
$list = Join-Path $Root "runs\_base_images.txt"
$images = Get-Content $list | Where-Object { $_.Trim() }
foreach ($img in $images) {
  Write-Host "=== docker pull $img ==="
  docker pull $img
  if ($LASTEXITCODE -ne 0) { Write-Warning "pull failed: $img ($LASTEXITCODE)" }
}
docker images "swerebench/*"
