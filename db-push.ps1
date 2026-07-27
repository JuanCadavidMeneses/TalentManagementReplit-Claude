# Creates/updates the local Postgres schema from the Drizzle schema.
# Equivalent of `pnpm --filter @workspace/db run push` with .env loaded.

$ErrorActionPreference = "Stop"
Set-Location $PSScriptRoot

if (Test-Path "$PSScriptRoot\.env") {
  Get-Content "$PSScriptRoot\.env" | ForEach-Object {
    if ($_ -match '^\s*([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*)$') {
      [Environment]::SetEnvironmentVariable($matches[1], $matches[2].Trim().Trim('"').Trim("'"), "Process")
    }
  }
}

pnpm --filter @workspace/db run push-force
