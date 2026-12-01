# IPVault

**Enterprise Intellectual Property & Digital Licensing Management Platform**

IPVault is designed for corporate legal teams, IP counsel, innovation leaders and licensing managers who need a structured view of patents, trademarks, copyrights, trade secrets, licensing commitments, renewals and infringement matters.

## M1 foundation delivered
- npm workspaces monorepo with React 19 + TypeScript + Vite client and Express + TypeScript API.
- MongoDB/Mongoose connection lifecycle and Zod-validated environment configuration.
- Helmet, restricted CORS, bounded JSON parsing, generic centralized errors and versioned API health endpoint.
- Responsive IP portfolio intelligence dashboard with clearly illustrative sample data for asset mix, licensing, renewals and legal matters.
- Dockerfiles, Docker Compose, GitHub Actions CI, architecture/security documentation and product roadmap.

## Local development
Requirements: Node.js 22+, npm and MongoDB 7+.
1. Copy `.env.example` to `.env`.
2. Start MongoDB locally or run `docker compose up -d mongo`.
3. Run `npm install` and `npm run dev`.

Client: http://localhost:5174 · API: http://localhost:4100/api/v1 · Health: http://localhost:4100/api/v1/health

## Validation
`npm run typecheck` · `npm test` · `npm run build`

## Scope boundaries
M1 is a foundation and portfolio preview, not a legal case-management or IP registry system. Dashboard counts, assets, renewal dates and matter statuses are illustrative only. Authentication, IP asset registration, ownership, licensing agreements, renewal tracking, royalties and infringement case workflows are planned for later milestones. No deployment or external patent/trademark registry integration is included. Legal status and rights should be verified by qualified IP counsel.

See `docs/architecture.md`, `docs/security.md` and `docs/roadmap.md`.
