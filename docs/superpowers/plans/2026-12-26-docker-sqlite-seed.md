# Seed Docker from the Local SQLite Database Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Seed the existing Docker SQLite volume from the local HRFlow database once, without changing the source or overwriting a destination database by default.

**Architecture:** A Node launcher creates a consistent temporary snapshot on the Windows host before Docker starts, avoiding SQLite backup operations directly on a Docker Desktop bind mount. The `database-init` Compose service copies and validates the snapshot into `hrflow-data`; it skips existing data unless the launcher receives `--replace`.

**Tech Stack:** Node 22, `better-sqlite3`, Node built-in test runner, Docker Compose.

**Spec:** `docs/superpowers/specs/2026-12-26-docker-sqlite-seed-design.md`

## Global Constraints
- Keep `./backend/data` mounted read-only into the initializer at `/source`.
- Keep the Docker database in named volume `hrflow-data` mounted at `/data`.
- Existing `/data/hr-management.sqlite` is never overwritten by normal startup.
- Missing source database fails initialization before either API replica starts.
- The seed is a one-time independent copy; do not bind-mount the live SQLite file.
- `--replace` explicitly stops services and replaces the Docker database without a backup, per user request.
- Do not read or print database contents or credentials.

## Review Focus
- Existing Docker database: default startup leaves it unchanged.
- Source SQLite WAL: host-side online backup captures a consistent snapshot.
- Missing source file: launcher fails before API services start.
- Repeated Compose startup: existing Docker database is skipped.
- Explicit replacement: backend services stop before a validated snapshot replaces the database and stale WAL sidecars.

---

### Task 1: Implement and test SQLite seeding

**Files:**
- Create: `backend/scripts/SeedDatabase.mjs`
- Create: `backend/scripts/SeedDatabase.test.mjs`

**Interfaces:**
- Produces: `seedDatabase({ sourcePath, destinationPath, replaceExisting?, sourceIsSnapshot? }) -> Promise<'copied' | 'skipped'>`.

- [ ] **Step 1: Write tests first** for online backup, byte-preserving snapshot copy, existing-destination skip/no-overwrite, explicit replace, and missing-source failure.
- [ ] **Step 2: Run `node --test backend/scripts/SeedDatabase.test.mjs`** and verify snapshot byte-copy fails before implementation.
- [ ] **Step 3: Implement `seedDatabase`** with online backup for a live source, direct copy only for a prevalidated snapshot, `quick_check`, default skip, atomic publication, and explicit replacement.
- [ ] **Step 4: Run `node --test backend/scripts/SeedDatabase.test.mjs`**; all five tests pass.

### Task 2: Snapshot on Windows and connect Compose

**Files:**
- Create: `backend/scripts/StartDocker.mjs`
- Modify: `Dockerfile`
- Modify: `docker-compose.yml`

- [ ] **Step 1: Copy `SeedDatabase.mjs` into the backend runtime image.**
- [ ] **Step 2: Add the Node launcher** to create a temporary host-side online-backup snapshot, add Docker Desktop's CLI directory to the child process `PATH`, and invoke `docker compose up --build -d`.
- [ ] **Step 3: Configure `database-init`** to copy the launcher-provided snapshot from a read-only bind mount into `hrflow-data`; make `--replace` an explicit Compose environment choice.
- [ ] **Step 4: Make both backend services wait for successful initialization** and run `docker compose config -q`; expected exit 0.

### Task 3: Document and verify

**Files:**
- Modify: `README.md`

- [ ] **Step 1: Document `node backend/scripts/StartDocker.mjs`, first-time seeding, skip-on-existing behavior, independent copies, and explicit destructive `--replace` behavior.**
- [ ] **Step 2: Run all five tests, `docker compose config -q`, and `docker compose build`; expected exit 0.
- [ ] **Step 3: Run `node backend/scripts/StartDocker.mjs --replace` as explicitly requested and verify the initializer log, SQLite `quick_check`, `/api/health`, and frontend `/` without printing the setup code.**
