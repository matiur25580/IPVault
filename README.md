# IPVault

**Enterprise Intellectual Property & Digital Licensing Management Platform**

IPVault is designed for corporate legal teams, IP counsel, innovation leaders and licensing managers who need a structured view of patents, trademarks, copyrights, trade secrets, ownership, licensing commitments, renewals and infringement matters.

## M1 — Enterprise foundation
- React 19 + TypeScript + Vite client and Express + TypeScript API in npm workspaces.
- MongoDB/Mongoose lifecycle and Zod-validated environment.
- Helmet, explicit CORS, bounded JSON parsing, generic errors and health endpoint.
- Responsive illustrative portfolio dashboard, Dockerfiles, Docker Compose, CI and engineering docs.

## M2 — Identity and IP asset registry
- Organization registration and login; salted scrypt password hashes and 15-minute signed access tokens.
- Organization memberships and RBAC: owner, admin, ip_manager, counsel and viewer.
- Active membership/organization verification on authenticated requests.
- Tenant-scoped IP asset CRUD, search, filtering and pagination; organization-scoped unique asset codes.
- Patent, trademark, copyright, trade secret, industrial design and other asset types with jurisdiction, owner, lifecycle, filing/registration references and dates.
- Read-only audit history for organization, membership and asset changes.
- Responsive sign-in/registration and IP asset workspace.

## Local development
Requirements: Node.js 22+, npm and MongoDB 7+.
1. Copy `.env.example` to `.env`.
2. Set a unique `JWT_SECRET` (at least 32 characters) before production use.
3. Start MongoDB locally or run `docker compose up -d mongo`.
4. Run `npm install` and `npm run dev`.

Client: http://localhost:5174 · API: http://localhost:4100/api/v1 · Health: http://localhost:4100/api/v1/health

## Validation
`npm run typecheck` · `npm test` · `npm run build`

## Scope boundaries
This milestone is an engineering foundation, not legal advice, an official patent/trademark registry or a guarantee of IP protection. M2 does not yet include refresh-token rotation, MFA/SSO, email verification/invitation acceptance, secure document storage, official IP office integrations, royalty accounting or infringement case workflows. Asset records are organization-maintained and must be checked with qualified IP counsel.

See `docs/architecture.md`, `docs/security.md` and `docs/roadmap.md`.