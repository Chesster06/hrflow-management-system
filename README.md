# HRFlow

Simple web-based HR management system for employees, attendance, leave,
overtime, reimbursements, payroll, reports, and role-based access.

## Stack

- React, TypeScript, and Vite
- Express, TypeScript, and SQLite

## Included workflows

- employee profiles, departments, permissions, and audit history
- clock in/out, attendance corrections, remote attendance, and reports
- leave, overtime, reimbursement, payslips, and payroll reporting
- secure sessions, administrator setup, backups, and request tracing

## Run locally

Install dependencies and start both applications:

```text
start-dev.bat
```

The frontend runs on `http://localhost:5173` and the API runs on
`http://localhost:4000`.

For the first run, the backend prints a one-time administrator setup code in
its terminal. Keep that code private and use it only during account setup.

## Environment

Copy `backend/.env.example` to `backend/.env` when custom configuration is
needed. Never commit `.env`, `credential.txt`, database files, certificates,
private keys, or access tokens.

## Verification

```text
npm --prefix backend test
npm --prefix backend run typecheck
npm --prefix backend run build
npm --prefix frontend test
npm --prefix frontend run typecheck
npm --prefix frontend run build
```
