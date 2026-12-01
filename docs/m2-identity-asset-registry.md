# IPVault M2 — Identity and IP asset registry

## Delivered
- Organization registration/login with scrypt password hashing and expiring HMAC-signed access tokens.
- Every protected request resolves active identity, role and organization from persisted user records; tenant IDs are never accepted from the client.
- Roles: owner, admin, IP manager, counsel, analyst and viewer. Owner/admin can add members; assignable roles exclude owner.
- Tenant-scoped IP asset register for patents, trademarks, copyrights, industrial designs and trade secrets.
- Asset metadata includes unique organization-scoped reference code, title, description, rights owner, creators/inventors/authors, business unit, jurisdictions, application/registration references, filing/registration dates, renewal due date and confidentiality classification.
- Searchable, filterable and paginated asset register; guarded filing/examination/registration/expiry lifecycle transitions.
- Portfolio dashboard counts by IP class, registered assets and renewals due in the next 90 days.
- Append-only audit events for organization, member and asset lifecycle actions.

## API outline
- POST /api/v1/auth/register · POST /api/v1/auth/login · GET /api/v1/auth/me
- GET/POST /api/v1/members
- GET/POST /api/v1/assets · PATCH /api/v1/assets/:id/status
- GET /api/v1/dashboard · GET /api/v1/audit

## Security and boundaries
Passwords use scrypt with random per-user salts. Access tokens expire after eight hours; configure a unique high-entropy JWT_SECRET before shared environments. Tenant scope is derived from the authenticated database user. Asset references are unique within an organization. Audit event fields are immutable at the Mongoose schema layer; no mutation API is exposed. M2 does not yet provide document/evidence storage, legal status verification, licence agreements, royalty accounting, renewals workflow, infringement matters or external patent/trademark registry integration. Qualified IP counsel must verify rights, status and deadlines.

## Validation
CI runs TypeScript checks, domain tests and production builds on Node.js 22. Tests cover asset reference validation and lifecycle transition guards. No deployment is included.
