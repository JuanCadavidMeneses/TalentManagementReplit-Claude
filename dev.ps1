# Local dev launcher for Windows.
#
# Equivalent of the Replit workflow "Start application" (`PORT=5000 pnpm run dev`).
# Needed because the `dev` script in package.json uses POSIX inline env-var
# syntax (`NODE_ENV=development tsx ...`), which cmd.exe/PowerShell cannot parse.

$ErrorActionPreference = "Stop"
Set-Location $PSScriptRoot

# Load .env
if (Test-Path "$PSScriptRoot\.env") {
  Get-Content "$PSScriptRoot\.env" | ForEach-Object {
    if ($_ -match '^\s*([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*)$') {
      $name = $matches[1]
      $value = $matches[2].Trim().Trim('"').Trim("'")
      [Environment]::SetEnvironmentVariable($name, $value, "Process")
    }
  }
}

$env:NODE_ENV = "development"
if (-not $env:PORT) { $env:PORT = "5000" }

# `sh` is required by the repo's preinstall guard and some pnpm scripts.
$gitBin = "$env:LOCALAPPDATA\Programs\Git\bin"
if (Test-Path $gitBin) { $env:Path = "$gitBin;$env:Path" }

Write-Host "Starting Talent Management on http://localhost:$($env:PORT)" -ForegroundColor Cyan
pnpm exec tsx server/index.ts
