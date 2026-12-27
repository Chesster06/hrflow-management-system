# Seed Docker SQLite from the Existing Local Database

## Intent
Start the Docker app with the HR records already present in `backend/data/hr-management.sqlite`, without replacing data already stored in the Docker named volume.

## Goals
- On the first `docker compose up`, make a consistent SQLite snapshot from the local database into the `hrflow-data` volume.
- Preserve the source database and any existing destination database.
- Make startup fail clearly if the source database is missing rather than silently creating an empty HR database.

## Non-goals
- Continuously synchronize local and Docker databases after startup.
- Run both local and Docker backends against the same SQLite file.
- Change database schema or HR application behavior.

## Approaches
- **Selected: automatic one-time initialization service.** Compose runs a small `database-init` service before either backend. It mounts the local data directory read-only and the named volume at `/data`, and uses the existing `better-sqlite3` runtime dependency's SQLite online backup API. The online backup captures a consistent database including WAL state. If `/data/hr-management.sqlite` already exists, initialization skips it and exits successfully without overwriting it.
- **Rejected: manual copy command.** Fewer Compose changes, but the user must remember to copy/backup before startup and the flow is easier to repeat incorrectly.
- **Rejected: bind-mount the live local SQLite file.** This would share ongoing changes but introduces cross-host SQLite locking/WAL risks if the Windows backend and Docker backend run at the same time.

## Design
Add `backend/scripts/SeedDatabase.mjs`, copy it into the backend runtime image, add the Node launcher `backend/scripts/StartDocker.mjs`, and configure `database-init` in `docker-compose.yml`. The launcher uses the existing better-sqlite3 dependency on Windows to create a temporary consistent online-backup snapshot in `backend/data`; the local source is only opened read-only. The initializer copies and validates the snapshot with `quick_check` into `/data`. By default, an existing destination is skipped; the explicit `--replace` launcher option stops the API services and replaces it without a backup. Both `hrflow1` and `hrflow2` wait for successful initialization. The temporary snapshot is deleted after Compose startup.

## Constraints
- Never overwrite a database already in the named volume.
- Never write to the local source database from the initializer.
- Do not print database contents, setup codes, or credentials during verification.
- Docker database becomes an independent copy; later edits are not synchronized to the local database.
