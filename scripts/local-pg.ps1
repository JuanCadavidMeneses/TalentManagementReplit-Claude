# Cluster PostgreSQL local dedicado a la Talent App (puerto 5434).
#
# Usa los binarios de PostgreSQL 17 ya instalados, pero con un directorio de
# datos propio en %LOCALAPPDATA%\talentapp-pg\data, para no tocar el cluster o
# el servicio existente (postgresql-x64-17, puerto 5432) ni el cluster de otros
# proyectos (iqor-jobs usa el 5433).
#
#   powershell -ExecutionPolicy Bypass -File scripts\local-pg.ps1 setup    # crea cluster + BD + aplica el esquema
#   powershell -ExecutionPolicy Bypass -File scripts\local-pg.ps1 start
#   powershell -ExecutionPolicy Bypass -File scripts\local-pg.ps1 stop
#   powershell -ExecutionPolicy Bypass -File scripts\local-pg.ps1 status
#   powershell -ExecutionPolicy Bypass -File scripts\local-pg.ps1 push     # re-aplica el esquema de Drizzle
#   powershell -ExecutionPolicy Bypass -File scripts\local-pg.ps1 reset    # DROP + CREATE + push (borra todos los datos)
#   powershell -ExecutionPolicy Bypass -File scripts\local-pg.ps1 counts   # conteo por tabla
#
# Este proyecto no trae dump SQL: el esquema lo aplica drizzle-kit push y los
# datos los generan los seeds del servidor al arrancar (server/seed/*).
#
# Credenciales del cluster: postgres / talent_local_dev  (solo desarrollo local)

param(
  [ValidateSet("setup", "start", "stop", "status", "push", "reset", "counts")]
  [string]$Action = "status",
  [string]$PgBin  = "C:\Program Files\PostgreSQL\17\bin",
  [int]   $Port   = 5434,
  [string]$DbName = "talent",
  [string]$DbPass = "talent_local_dev"
)

$ErrorActionPreference = "Stop"
$root = Split-Path -Parent $PSScriptRoot
$data = Join-Path $env:LOCALAPPDATA "talentapp-pg\data"
$log  = Join-Path $env:LOCALAPPDATA "talentapp-pg\server.log"
$env:PATH = "$PgBin;$env:PATH"
$env:PGPASSWORD = $DbPass

$dbUrl = "postgresql://postgres:$DbPass@localhost:$Port/$DbName"

function Write-NoBom([string]$file, [string[]]$lines) {
  if ($lines.Count -gt 0) { $lines[0] = $lines[0] -replace "^\uFEFF", "" }
  [System.IO.File]::WriteAllLines($file, $lines, (New-Object System.Text.UTF8Encoding($false)))
}

function Initialize-Cluster {
  if (Test-Path (Join-Path $data "PG_VERSION")) {
    Write-Host "Cluster ya inicializado en $data" -ForegroundColor Yellow
    return
  }
  New-Item -ItemType Directory -Force -Path (Split-Path -Parent $data) | Out-Null
  $pwFile = Join-Path $env:TEMP "talentapp-pg-pw.txt"
  $DbPass | Out-File -FilePath $pwFile -Encoding ascii -NoNewline
  try {
    & initdb -D $data -U postgres --pwfile=$pwFile -E UTF8 --locale=C | Out-Null
  } finally {
    Remove-Item $pwFile -Force -ErrorAction SilentlyContinue
  }
  # Puerto propio, solo localhost, y password obligatorio en TCP.
  Add-Content -Path (Join-Path $data "postgresql.conf") `
    -Value "`n# Talent App local cluster`nport = $Port`nlisten_addresses = 'localhost'`n"
  $hba = Join-Path $data "pg_hba.conf"
  Write-NoBom $hba ((Get-Content $hba) -replace '^(host\s+all\s+all\s+(127\.0\.0\.1/32|::1/128)\s+)trust\s*$', '$1scram-sha-256')
  Write-Host "Cluster inicializado en $data (puerto $Port)" -ForegroundColor Green
}

function Test-Up {
  & pg_isready -h localhost -p $Port -q 2>$null | Out-Null
  return ($LASTEXITCODE -eq 0)
}

function Start-Cluster {
  if (Test-Up) { Write-Host "Ya esta arriba en localhost:$Port" -ForegroundColor Yellow; return }
  Start-Process -FilePath (Join-Path $PgBin "pg_ctl.exe") `
    -ArgumentList @("-D", "`"$data`"", "-l", "`"$log`"", "start") -NoNewWindow -Wait
  for ($i = 0; $i -lt 20 -and -not (Test-Up); $i++) { Start-Sleep -Milliseconds 500 }
  if (Test-Up) { Write-Host "Arriba en localhost:$Port" -ForegroundColor Green }
  else { throw "No arranco. Revisa $log" }
}

function Stop-Cluster {
  & pg_ctl -D $data -m fast stop
}

function Test-DbExists {
  return ((& psql -w -U postgres -h localhost -p $Port -d postgres -tAc `
    "select count(*) from pg_database where datname='$DbName'").Trim() -eq "1")
}

function New-Database {
  if (Test-DbExists) { Write-Host "La BD '$DbName' ya existe" -ForegroundColor Yellow; return }
  & createdb -w -U postgres -h localhost -p $Port $DbName
  Write-Host "BD '$DbName' creada" -ForegroundColor Green
}

function Invoke-DrizzlePush {
  Write-Host "Aplicando el esquema de Drizzle (drizzle-kit push)..." -ForegroundColor Cyan
  # No se usa 'pnpm run push' porque drizzle.config.ts resuelve el schema con
  # path.join, y en Windows el backslash (mas los espacios de "Claude Projects")
  # rompe el glob interno de drizzle-kit: "No schema files found for path".
  # Se pasan dialect/schema/url por CLI con barras normales.
  $schema = "$($root -replace '\\','/')/lib/db/src/schema/index.ts"
  Push-Location $root
  try {
    & pnpm --filter @workspace/db exec drizzle-kit push `
      --dialect=postgresql --schema=$schema --url=$dbUrl --force
    if ($LASTEXITCODE -ne 0) { throw "drizzle-kit push fallo con codigo $LASTEXITCODE" }
  } finally {
    Pop-Location
  }
  Write-Host "Esquema aplicado." -ForegroundColor Green
}

function Show-Counts {
  & psql -w -U postgres -h localhost -p $Port -d $DbName -c @'
select relname as tabla, n_live_tup as filas
from pg_stat_user_tables
order by relname;
'@
}

switch ($Action) {
  "setup" {
    Initialize-Cluster
    Start-Cluster
    New-Database
    Invoke-DrizzlePush
    Write-Host "`nDATABASE_URL=$dbUrl" -ForegroundColor Cyan
    Write-Host "Siguiente: pnpm dev  ->  http://localhost:5000  (los seeds corren al arrancar)" -ForegroundColor Cyan
  }
  "start"  { Start-Cluster }
  "stop"   { Stop-Cluster }
  "push"   { Start-Cluster; Invoke-DrizzlePush }
  "counts" { Show-Counts }
  "reset"  {
    Start-Cluster
    if (Test-DbExists) {
      Write-Host "Eliminando la BD '$DbName'..." -ForegroundColor Yellow
      & dropdb -w -U postgres -h localhost -p $Port --force $DbName
    }
    & createdb -w -U postgres -h localhost -p $Port $DbName
    Invoke-DrizzlePush
    Write-Host "Reset completo. Arranca con SEED_RESET=1 para repoblar." -ForegroundColor Cyan
  }
  "status" {
    if (Test-Up) {
      Write-Host "localhost:$Port - aceptando conexiones" -ForegroundColor Green
      if (Test-DbExists) { Write-Host "BD '$DbName' presente" -ForegroundColor Green }
      else { Write-Host "BD '$DbName' NO existe (corre: setup)" -ForegroundColor Red }
    }
    else { Write-Host "localhost:$Port - abajo" -ForegroundColor Red }
  }
}
