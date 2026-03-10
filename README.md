# GERTS

GERTS is a lightweight academic prototype of the Ghana Election Real-Time Transparency System described in the submitted project brief. It focuses on the smallest usable feature set needed for demonstration:

- field result submission with evidence upload
- receipt hashing and simple anchoring references
- verifier and admin workflows
- audit logs
- public-facing results dashboard

## Stack

- `apps/api`: NestJS API with file-backed demo persistence
- `apps/web`: Next.js dashboard and submission interface
- JWT-style token auth for demo roles

## Quick start

1. Install dependencies:

```bash
npm install
npm install --prefix apps/api
npm install --prefix apps/web
```

2. Run both apps:

```bash
npm run dev
```

3. Open:

- Web: `http://localhost:3000`
- API: `http://localhost:4000`

## Demo users

- Admin: `admin@gerts.local` / `Admin123!`
- Verifier: `verifier@gerts.local` / `Verify123!`
- Auditor: `auditor@gerts.local` / `Audit123!`
- Field officer: `officer1@gerts.local` / `Officer123!`

## Scope notes

This version intentionally keeps the persistence and ledger layers simple so the project remains easy to run for academic review. The feature mapping and implementation plan are documented in [docs/project-plan.md](docs/project-plan.md).
