# M11 — External registry and vault integration readiness

## Purpose
Establish a controlled adapter and reconciliation-plan boundary without pretending that external integrations are connected. Profiles capture provider type, HTTPS endpoint, a secret-manager reference (never raw credentials), versioned data contract, legal review, data-contract review and accountable operational owner.

## API
- `GET /api/v1/integrations/profiles` — tenant-scoped provider profiles
- `POST /api/v1/integrations/profiles` — create a draft profile
- `PATCH /api/v1/integrations/profiles/:id/readiness` — owner/admin/counsel records legal and data-contract review outcomes and operational owner; only fully ready profiles become `ready`
- `POST /api/v1/integrations/reconciliation-plans` — create an operator plan for an IP asset and provider
- `GET /api/v1/integrations/reconciliation-plans` — paginated tenant-scoped plan queue

## Readiness gate
A profile remains draft until it has a safe HTTPS endpoint, a `vault://` secret reference, a contract version, an operational owner, approved legal review and approved data-contract review. Raw credentials are rejected. Reconciliation plans capture immutable readiness blockers; incomplete profiles create `blocked` plans, while fully reviewed profiles create `ready_for_operator` plans.

## Adapter boundary and non-goals
This milestone records integration configuration metadata and reconciliation intent only. It does not resolve secrets, call remote endpoints, run a worker, synchronize official registry records, verify legal ownership/status, access vault bytes, retry network requests or deploy credentials. A `ready_for_operator` plan is not an execution confirmation. Provider-specific adapters must be implemented only after real credentials, legal authorization, data contracts and operational ownership are supplied and reviewed.
