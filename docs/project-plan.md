# GERTS Project Plan

## Goal

Deliver a minimal academic prototype of GERTS that demonstrates the main flows from the PDF without overbuilding the stack.

## Implemented scope

1. `FR2`: Role-based authentication for field officer, verifier, admin, and auditor.
2. `FR3`: Result totals and metadata submission per polling station.
3. `FR4`: Evidence upload using image or PDF converted to a base64 payload for the demo.
4. `FR5`: Receipt hashing and a simple anchor reference for tamper-evident proof.
5. `FR7`: Admin publication with an approval trail.
6. `FR8`: Public dashboard with reporting progress and published results.
7. `FR11`: Immutable-style audit log entries appended for key actions.

## Deferred or simplified

- Mobile Flutter app is represented by a responsive field submission page.
- PostgreSQL and object storage are replaced by file-backed demo persistence to reduce setup friction.
- Hyperledger Fabric is represented by deterministic receipt and anchor generation for the prototype.
- Dispute workflow and external export APIs are noted but not fully implemented.

## Deliverables

- NestJS API in `apps/api`
- Next.js frontend in `apps/web`
- Seeded synthetic election data and demo users
- Root scripts, Git-ready repo structure, and setup documentation

## GitHub target

Repository name: `gerts`

If GitHub CLI is usable in this environment, create the remote after local verification. If not, initialize local git and leave the repo ready for a manual `gh repo create` or web push.
