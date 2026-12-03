# IPVault

**Enterprise Intellectual Property & Digital Licensing Management Platform**

IPVault is designed for corporate legal teams, IP counsel, innovation leaders and licensing managers who need a structured view of patents, trademarks, copyrights, trade secrets, licensing commitments, renewals and infringement matters.

## Delivered milestones

### M1 — Enterprise foundation
- TypeScript npm-workspaces monorepo with React 19/Vite client and Express API.
- MongoDB/Mongoose lifecycle and Zod environment validation.
- Helmet, restricted CORS, bounded JSON parsing, generic centralized errors and API health endpoint.
- Responsive IP portfolio intelligence dashboard with illustrative asset mix, licensing, renewal and matter metrics.
- Dockerfiles, Docker Compose, GitHub Actions CI and architecture/security documentation.

### M2 — Identity and IP asset registry
- Organization registration/login with scrypt password hashing and expiring HMAC access tokens.
- Persisted identity, tenant-derived authorization and owner/admin/IP manager/counsel/analyst/viewer roles.
- Owner/admin member creation and role assignment.
- Tenant-scoped IP asset register for patents, trademarks, copyrights, industrial designs and trade secrets.
- Ownership, creator/inventor/author, business unit, jurisdiction, filing/application/registration references, lifecycle and renewal-date metadata.
- Searchable, filterable, paginated asset register, guarded lifecycle transitions, portfolio metrics and append-only audit events.
- Authenticated React workspace for organization access, asset registration, status management and audit review.

### M3 — Licensing and renewal operations
- Tenant-scoped counterparties and licence agreements linked only to assets in the same organization.
- Rights scope, territories, exclusivity, effective/expiry dates, notice periods and guarded agreement lifecycle.
- Renewal, annuity and minimum-guarantee obligations with open/paid/waived controls.
- Royalty statements calculated deterministically from integer minor currency units and basis-point rates, with approval before payment.
- Licensing dashboard metrics for active/expiring agreements, obligations and unpaid statements.

### M4 — Infringement and legal workflow intelligence
- Tenant-scoped infringement, opposition, ownership dispute, contract breach and misappropriation matters linked to same-tenant IP assets/counterparties.
- Guarded matter lifecycle with required decision notes and append-only audit events.
- Explainable deterministic 0–100 risk scoring with stored component breakdown.
- Legal task assignment to active tenant members, due dates, priorities and assignee/management status controls.
- Evidence metadata references to an external vault with MIME allowlist, 25 MB declared-size cap and SHA-256 checksum; no file bytes are uploaded.
- Risk-ranked legal matter workspace and metrics for open/high-risk cases and overdue tasks.

### M5 — Portfolio health and strategic intelligence
- Tenant-scoped portfolio intelligence combines asset lifecycle, renewal timing, jurisdiction coverage, active licensing and open legal exposure.
- Deterministic 0–100 asset health score with component breakdown and strong/stable/watch/critical bands.
- Portfolio summary includes health distribution and average score; no machine-learning or valuation claim.

### M6 — Portfolio governance reviews
- Create organization-scoped review cycles with unique codes, due dates, scope and a fixed asset snapshot.
- Record retain/monetize/strengthen/abandon decisions with mandatory rationale and append-only decision events.
- Controlled draft → active → completed/cancelled lifecycle; completion requires a decision for every asset.


### M7 — Prosecution docket and deadline operations
- Tenant-scoped prosecution docket events linked to IP assets with jurisdiction, event type, occurred/due dates, responsible counsel and opaque evidence references.
- Formal office-action, response, hearing and opposition-deadline events require an explicit due date.
- Open events can be completed or cancelled only with a reasoned outcome; terminal records cannot be reopened.
- Dashboard metrics surface open, overdue and next-30-day docket items. Every creation and status change is audited.

### M8 — Confidential invention disclosure intake
- Organization-confidential invention intake captures technical field, problem, proposed solution, inventors, business unit and confidentiality classification.
- Controlled draft → submitted → under-review → approved/rejected lifecycle, with withdrawal before final decision.
- Approval/rejection requires a substantive rationale and novelty/commercial-potential assessment; the submitter cannot approve or reject their own disclosure.
- Decisions are recorded in the append-only audit log. Approval is an internal triage outcome only; it does not create a patent application or establish novelty/patentability.


### M9 — Chain-of-title transfer governance
- Tenant-scoped assignment/ownership transfer proposals capture asset snapshot, transferor/transferee, instrument reference, effective date, rationale and secure evidence pointer.
- Transferor must match the recorded owner; duplicate pending proposals per asset are blocked.
- Independent owner/admin/counsel review records or rejects the proposal with a substantive reason. A recorded transfer conditionally updates the asset owner and appends an audit event.
- Recorded transfer history is queryable as an asset chain. This internal workflow does not validate signatures or legal ownership.

### M10 — Versioned IP evidence metadata register
- Register asset-linked evidence metadata with category, title, approved MIME type, declared size, SHA-256 checksum, confidentiality, validity dates and version.
- Secure external references only (`vault://` or HTTPS); 25 MiB declared-size limit and MIME allowlist.
- Sequential versions retain prior metadata and mark the previous version superseded; evidence codes cannot move between assets.
- No document bytes, upload endpoint, scanning or download URL is provided.

## Local development
Requirements: Node.js 22+, npm and MongoDB 7+.
1. Copy `.env.example` to `.env` and set a unique high-entropy `JWT_SECRET` (at least 32 characters).
2. Start MongoDB locally or run `docker compose up -d mongo`.
3. Run `npm install` and `npm run dev`.

Client: http://localhost:5174 · API: http://localhost:4100/api/v1 · Health: http://localhost:4100/api/v1/health

## Validation
`npm run typecheck` · `npm test` · `npm run build`

## Scope boundaries
Dashboard figures from M1 are illustrative. M2 establishes identity and the IP asset master; it does not yet implement document/evidence storage, legal status verification, licence agreements, royalty accounting, renewal execution, infringement matters or external patent/trademark registry integrations. No deployment is included. Legal status, ownership and deadlines must be verified by qualified IP counsel.

See `docs/m9-m10-ownership-evidence-governance.md`, `docs/m5-m6-portfolio-intelligence-governance.md`, `docs/architecture.md`, `docs/security.md`, `docs/m2-identity-asset-registry.md`, `docs/m3-licensing-renewal.md`, `docs/m4-infringement-legal-workflows.md` and `docs/roadmap.md`.


## M11 — External registry and vault integration readiness
- Tenant-scoped provider profiles with HTTPS endpoints, secret-manager references, versioned contracts and legal/data-contract readiness gates.
- Reconciliation plans record explicit blockers or readiness for operator review; no remote calls or synchronization are performed.
- No raw credentials, external vault byte access or official registry verification is implemented.

See `docs/m11-registry-integration-readiness.md`.
