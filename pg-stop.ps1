# Stops the local portable PostgreSQL 17 cluster started by pg-start.ps1.

$ErrorActionPreference = "Stop"
& "$env:LOCALAPPDATA\pgsql-17\bin\pg_ctl.exe" -D "$env:LOCALAPPDATA\pgsql-17-data" -m fast -w stop
