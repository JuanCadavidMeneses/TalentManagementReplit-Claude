# Ejecutar el proyecto en local (Windows)

El proyecto viene de Replit, donde `PORT`, `DATABASE_URL` y PostgreSQL los provisiona
la plataforma. En Windows hace falta arrancar esas piezas a mano.

## Uso diario

```powershell
.\pg-start.ps1   # arranca PostgreSQL (idempotente, deja el servidor en background)
.\dev.ps1        # arranca la app -> http://localhost:5000
```

Para parar: `Ctrl+C` en la ventana de `dev.ps1`, y `.\pg-stop.ps1` para la base de datos.

## Qué hace cada script

| Script | Equivalente en Replit |
|---|---|
| `pg-start.ps1` | módulo `postgresql-16` del `.replit` |
| `dev.ps1` | workflow *Start application* (`PORT=5000 pnpm run dev`) |
| `db-push.ps1` | `pnpm --filter @workspace/db run push` |
| `pg-stop.ps1` | — |

## Instalación (ya hecha, para referencia)

1. **pnpm 10** — `npm install -g pnpm@10`. Obligatorio: el monorepo usa `catalog:` y
   `workspace:*`, que npm no soporta.
2. **Dependencias** — `pnpm install`.
3. **PostgreSQL 17 portable** — binarios oficiales de EDB, sin instalador ni
   administrador. Viven **fuera** del proyecto para no alterar el repo:
   - binarios: `%LOCALAPPDATA%\pgsql-17`
   - datos: `%LOCALAPPDATA%\pgsql-17-data` (cluster UTF8, collation ICU `en-US`)
4. **Esquema** — `.\db-push.ps1` (drizzle-kit push). Los ~20 seeders de
   `server/index.ts` se ejecutan solos en cada arranque y son idempotentes.

## Cambios que hubo que hacer al proyecto

Todos son compatibles con Replit/Linux — no cambian el comportamiento de la app.

1. **`pnpm-workspace.yaml`** — eliminadas 3 líneas de `overrides` que *excluían*
   los binarios nativos de Windows:
   `esbuild>@esbuild/win32-x64`, `rollup>@rollup/rollup-win32-x64-msvc`,
   `lightningcss>lightningcss-win32-x64-msvc`. Sin ellos Vite/esbuild no arrancan
   en Windows. En Linux siguen instalándose solo los binarios de Linux.

2. **`lib/db/drizzle.config.ts`** — la ruta del schema se normaliza a `/`.
   `drizzle-kit` hace glob-matching y una ruta con `\` de Windows nunca coincide
   (`No schema files found for path config`). No-op en Linux.

3. **`.gitignore`** — añadidos `.env`, `.env.local`, `pgdata/`.

## Ficheros nuevos (solo para local)

`.env`, `dev.ps1`, `db-push.ps1`, `pg-start.ps1`, `pg-stop.ps1`, este README.
Ninguno se usa en Replit.

## Notas

- Los scripts `dev`/`start`/`build` de `package.json` **no se pueden ejecutar
  directamente en PowerShell**: usan sintaxis POSIX (`NODE_ENV=development tsx ...`,
  `cp`, `rm`, `sh -c`). Por eso existe `dev.ps1`. No los modifiqué para no romper
  Replit.
- El proyecto no carga `dotenv`; `dev.ps1` y `db-push.ps1` leen `.env` y exportan
  las variables antes de arrancar.
- `OPENAI_API_KEY` es opcional: sin ella, `server/routes/ai-job-posting.ts` usa
  sus generadores deterministas de fallback y la UI funciona igual.
- HMR de Vite funciona: comparte el servidor HTTP de Express en el puerto 5000.
- `pnpm run build` + `pnpm start` (modo producción) sí requerirían adaptar el
  script `build` a Windows (usa `cp`); en local no hace falta.
