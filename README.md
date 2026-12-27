<div align="center">

# HRFlow

[![Frontend](https://img.shields.io/badge/frontend-React%20%7C%20TypeScript-149ECA?logo=react&logoColor=white)](https://react.dev/)
[![Build](https://github.com/Chesster06/hrflow-management-system/actions/workflows/ci.yml/badge.svg)](https://github.com/Chesster06/hrflow-management-system/actions/workflows/ci.yml)
[![Backend](https://img.shields.io/badge/backend-Node.js%20%7C%20Express-339933?logo=nodedotjs&logoColor=white)](https://nodejs.org/)
[![Database](https://img.shields.io/badge/database-SQLite-003B57?logo=sqlite&logoColor=white)](https://www.sqlite.org/)

A responsive human resource management system for employee records, attendance, leave, payroll, reports, and department-based access. HRFlow brings employee self-service and HR administration together in one web application.

</div>

---

## Features

### Employee & Department Management
- Maintain employee profiles, employment details, departments, and managers.
- Create and manage departments from the administration area.
- Configure which sidebar pages employees in each department can access.
- Review administrative activity in the audit trail.

### Attendance & Leave
- Record clock-in and clock-out events and review attendance history.
- Submit attendance corrections and remote attendance requests.
- Review remote attendance details and cancel requests that are still pending.
- Submit annual, sick, emergency, and unpaid leave requests.
- Review and decide leave, attendance correction, and remote attendance requests.

### Payroll & Employee Requests
- View and download your own payslips by pay period.
- Assign monthly payslips to employees.
- Submit overtime appeals and reimbursement claims.
- Review and approve overtime and reimbursement requests.
- Track request status and inspect request details.

### Reports & Workspace
- Review employee, attendance, leave, payroll, overtime, and reimbursement reports.
- Open everyday HR tasks, check today's attendance, and review pending requests and recent activity from the dashboard.
- Access the responsive interface on desktop and mobile screens.

---

## Technology Stack

| Component | Technology | Responsibility |
|---|---|---|
| Web client | React, TypeScript, Vite | Responsive HR workflows and employee self-service |
| UI icons | Lucide React | Navigation and action icons |
| PDF tools | pdf-lib | Generate downloadable reports |
| API | Node.js, Express, TypeScript | Authentication, permissions, and HR operations |
| Validation | Zod | Validate API request data |
| Database | SQLite with better-sqlite3 | Store employee, attendance, request, and payroll data |

---

## Architecture

HRFlow uses a modular monolith: the API runs as one application, while backend code is grouped by HR domain. Each domain keeps HTTP routes, business services, and database repositories together.

```text
backend/src/
├── modules/
│   ├── attendance/       routes, services, repositories
│   ├── auth/             routes, services, repositories
│   ├── management/       routes, services, repositories
│   ├── payroll/          routes, services, repositories
│   ├── reports/          routes, services, repositories
│   ├── requests/         routes, services, repositories
│   ├── system/           routes, controllers, services, models
│   └── workspace/        routes, services, repositories
├── shared/               authentication context, permission checks, audit logging
├── middleware/           request handling and error responses
├── database/             SQLite connection, baseline, migrations, backup
└── routes/               API composition across domain modules
```

Requests flow from the React client through Express routes, into domain services, and then into repositories for SQLite access. Shared authentication and permission checks apply across modules.

---

## Quick Start

### Prerequisites
- Node.js and npm
- Git

### Install

```bash
git clone https://github.com/Chesster06/hrflow-management-system.git
cd hrflow-management-system
npm ci --prefix backend
npm ci --prefix frontend
```

### Run in development

Run the API and frontend in separate terminals:

```bash
npm --prefix backend run dev
```

```bash
npm --prefix frontend run dev
```

Open the frontend at [http://localhost:5173](http://localhost:5173). The API listens at [http://localhost:4000](http://localhost:4000).

### Create the first administrator

When the database has no administrator account, the API prints a one-time setup code in its terminal. Open the frontend and use that code on the first administrator setup screen. Keep the code private. Setup is disabled after the administrator account is created.

The administrator can be created without a department. Employees added later still need to be assigned to a department.

---

## Configuration

The default configuration is ready for local development. To customize it, copy `backend/.env.example` to `backend/.env` and update the values:

| Variable | Default | Purpose |
|---|---|---|
| `NODE_ENV` | `development` | Select development or production behavior |
| `HOST` | `127.0.0.1` | Network interface used by the API server |
| `PORT` | `4000` | API and production server port |
| `DATABASE_FILE` | `./data/hr-management.sqlite` | SQLite database path, relative to the backend process |
| `CORS_ORIGINS` | Local Vite origins | Allowed browser origins, separated by commas |
| `TRUST_PROXY_HOPS` | `0` | Trusted reverse proxy hops; configure only behind a known proxy |
| `TRUST_PROXY_ADDRESSES` | unset | Additional exact proxy addresses trusted for forwarded client IPs |
| `TLS_CERT_FILE` | unset | HTTPS certificate path; set together with the key |
| `TLS_KEY_FILE` | unset | HTTPS private key path; set together with the certificate |

Do not commit `.env` files, database files, setup codes, certificates, private keys, or credentials.

---

## Production Build

Build the frontend and API:

```bash
npm --prefix frontend run build
npm --prefix backend run build
```

The API serves the built frontend from `frontend/dist` when started in production mode.

### Run with Docker Desktop

From the project root, create a consistent temporary snapshot of the local SQLite database, seed the Docker volume if it is empty, and start the services:

```powershell
node backend/scripts/StartDocker.mjs
docker compose ps
```

Open [http://localhost:4000](http://localhost:4000). The launcher runs `database-init` as a temporary one-off container with auto-remove, so it does not remain in Docker Desktop's container list. On first startup, it copies the verified snapshot into `hrflow-data`; if the volume already contains `/data/hr-management.sqlite`, it is left unchanged. The temporary snapshot is removed after startup. The Docker database becomes an independent copy; later local database changes are not synchronized. The launcher adds Docker Desktop's CLI folder to its child process `PATH` so its credential helper can be found.

The first administrator setup code is printed by the backend containers; keep it private. Follow service logs with `docker compose logs -f hrflow1 hrflow2 nginx`.

To intentionally replace an existing Docker database with the current local SQLite data, run:

```powershell
node backend/scripts/StartDocker.mjs --replace
```

This stops the services and replaces the Docker database without backing up the previous Docker copy. Use it only when that replacement is intended.

Stop the services with `docker compose down`; the Docker database stays in the named volume. Do not use `docker compose down -v` unless you intentionally want to delete the Docker database.



---

## Database & Backups

The default local database is `backend/data/hr-management.sqlite`. Database migrations run when the API starts. The database and backup files contain private HR information, so keep them out of source control and restrict access to them.

Create a SQLite backup when needed:

```bash
npm --prefix backend run backup
```

The command writes a timestamped backup beside the configured database file.

---

## Verification

```bash
npm --prefix backend run typecheck
npm --prefix backend run build
npm --prefix frontend run typecheck
npm --prefix frontend run build
```

---

## Repository Structure

```text
+-- backend/
|   +-- src/
|       +-- modules/      # HR domains with routes, services, and repositories
|       +-- shared/       # Authentication context, permissions, and audit logging
|       +-- middleware/   # API request and error handling
|       +-- database/     # SQLite baseline, migrations, and backup
|       +-- routes/       # API composition across domains
+-- frontend/
|   +-- src/
|       +-- api/          # API client and resource hooks
|       +-- components/   # Shared layout, form, and table components
|       +-- config/       # Navigation and page definitions
|       +-- pages/        # Attendance, leave, payroll, reports, and management
|       +-- utils/        # Date, attachment, and PDF helpers
+-- README.md
```

---

## Security & Privacy

- API routes enforce authentication and access permissions on the server.
- Employee payslip lists and downloads are limited to the signed-in employee.
- First administrator setup uses a one-time code printed by the API.
- HR records, database files, and backups should be treated as confidential.
- Use HTTPS and configure trusted proxy settings when deploying behind a reverse proxy.

---

## Support

For project questions or issues, open an issue in the [HRFlow repository](https://github.com/Chesster06/hrflow-management-system/issues).
