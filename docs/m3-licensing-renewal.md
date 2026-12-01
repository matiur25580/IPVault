# M3 — Licensing and renewal operations

## Delivered domain
- Organization-scoped counterparties and licence agreements linked to IP assets in the same tenant.
- Agreement terms capture rights scope, territories, exclusivity, currency, royalty basis points, minimum guarantee, effective/expiry dates, notice period and lifecycle.
- Lifecycle is guarded: draft → review → active → expired/terminated. No direct draft-to-active transition.
- Renewal, annuity, minimum-guarantee and other obligations carry due dates, amount in integer minor currency units, currency and open/paid/waived status.
- Royalty statements snapshot gross revenue, deductions, net revenue, rate and amount due. Calculation uses basis points and deterministic floor rounding over integer minor units. Approval is required before marking paid.
- Every write emits a tenant-scoped audit event. Client organization IDs are never accepted as authority; counterparties, agreements and assets are resolved against the authenticated organization.

## API
- GET/POST /api/v1/counterparties
- GET/POST /api/v1/licences · PATCH /api/v1/licences/:id/status
- GET/POST /api/v1/obligations · PATCH /api/v1/obligations/:id/status
- GET/POST /api/v1/royalties · PATCH /api/v1/royalties/:id/status
- GET /api/v1/licensing/summary

## Financial and legal boundaries
Currency values are integer minor units; the API does not perform FX conversion. Royalty statements are deterministic calculations from user-entered source totals, not accounting attestations. The platform does not verify legal enforceability, ownership, registry status or tax treatment. Qualified counsel and finance teams must review source terms and statements. No payments, notices, e-signatures, external registry calls or document uploads are performed.

## Security
- Tenant scope is derived from the persisted authenticated user.
- Linked counterparty and asset IDs are checked against the same tenant.
- Roles owner/admin/IP manager/counsel may create commercial records; only owner/admin/counsel can approve/pay royalty statements.
- Agreement and obligation transitions are guarded and audited.
