# Starts the local (portable, no-admin) PostgreSQL 17 used in place of Replit's
# provisioned `postgresql-16` module. Idempotent: creates the cluster and the
# `talent_management` database on first run, then just starts the server.
#
# Binaries and data live OUTSIDE the project folder so the repo stays identical
# to the Replit checkout.

$ErrorActionPreference = "Stop"

$PgHome = "$env:LOCALAPPDATA\pgsql-17"
$PgData = "$env:LOCALAPPDATA\pgsql-17-data"
$PgPort = 5432
$PgUser = "postgres"
$PgPass = "postgres"
$PgDb   = "talent_management"

if (-not (Test-Path "$PgHome\bin\pg_ctl.exe")) {
  throw "PostgreSQL binaries not found at $PgHome. Re-extract the portable ZIP there."
}

$initdb  = "$PgHome\bin\initdb.exe"
$pg_ctl  = "$PgHome\bin\pg_ctl.exe"
$psql    = "$PgHome\bin\psql.exe"
$createdb= "$PgHome\bin\createdb.exe"

# --- 1. Create the cluster on first run -------------------------------------
if (-not (Test-Path "$PgData\PG_VERSION")) {
  Write-Host "Initializing new PostgreSQL cluster at $PgData ..." -ForegroundColor Cyan
  New-Item -ItemType Directory -Force -Path $PgData | Out-Null
  $pwfile = Join-Path $env:TEMP "pgpw.txt"
  Set-Content -Path $pwfile -Value $PgPass -Encoding ascii -NoNewline
  try {
    & $initdb -D $PgData -U $PgUser --pwfile=$pwfile -E UTF8 `
      --locale-provider=icu --icu-locale=en-US `
      --auth-local=trust --auth-host=scram-sha-256
    if ($LASTEXITCODE -ne 0) {
      # ICU unavailable -> fall back to a plain C-locale UTF8 cluster.
      Write-Host "ICU locale unavailable, falling back to --no-locale" -ForegroundColor Yellow
      Remove-Item -Recurse -Force $PgData
      & $initdb -D $PgData -U $PgUser --pwfile=$pwfile -E UTF8 --no-locale `
        --auth-local=trust --auth-host=scram-sha-256
      if ($LASTEXITCODE -ne 0) { throw "initdb failed" }
    }
  } finally {
    Remove-Item $pwfile -Force -ErrorAction SilentlyContinue
  }
}

# --- 2. Start the server ----------------------------------------------------
& $pg_ctl -D $PgData status *>$null
if ($LASTEXITCODE -eq 0) {
  Write-Host "PostgreSQL already running on port $PgPort." -ForegroundColor Green
} else {
  Write-Host "Starting PostgreSQL on port $PgPort ..." -ForegroundColor Cyan
  & $pg_ctl -D $PgData -l "$PgData\server.log" -o "-p $PgPort" -w start
  if ($LASTEXITCODE -ne 0) {
    Get-Content "$PgData\server.log" -Tail 30
    throw "pg_ctl start failed"
  }
}

# --- 3. Create the application database if it does not exist ----------------
$env:PGPASSWORD = $PgPass
$exists = (& $psql -h localhost -p $PgPort -U $PgUser -d postgres -tAc `
  "SELECT 1 FROM pg_database WHERE datname='$PgDb'" | Out-String).Trim()
if ($exists -ne "1") {
  Write-Host "Creating database $PgDb ..." -ForegroundColor Cyan
  & $createdb -h localhost -p $PgPort -U $PgUser $PgDb
}

Write-Host ""
Write-Host "Ready: postgresql://$PgUser`:$PgPass@localhost:$PgPort/$PgDb" -ForegroundColor Green
Write-Host "Stop it with .\pg-stop.ps1" -ForegroundColor DarkGray
