# M4 — Infringement and legal workflow intelligence

## Delivered domain
- Tenant-scoped legal matters for infringement, opposition, ownership disputes, contract breach, misappropriation and other IP disputes.
- Matter records link only to IP assets and counterparties belonging to the authenticated organization.
- Guarded lifecycle: intake → assessment → active → settlement/closed. Status decisions require a reason and append an audit event.
- Deterministic, explainable 0–100 risk score: severity (12 points per level), linked asset exposure (6 per asset, capped at five), deadline pressure (12), and jurisdiction complexity (4 per jurisdiction, capped at five). Components are stored with each matter.
- Legal tasks support assignee membership validation, priority, due date, status and completion notes. Only the assignee or legal management can update a task.
- Evidence metadata references an external secure vault object: opaque reference, filename, allowlisted MIME type, size limit and SHA-256 checksum. This API does not receive or store file bytes.
- Matter detail returns scoped tasks and evidence references; portfolio summary includes open/high-risk matters and overdue/open tasks.

## API
- GET/POST /api/v1/matters · GET /api/v1/matters/:id · PATCH /api/v1/matters/:id/status
- POST /api/v1/matters/:id/tasks · PATCH /api/v1/tasks/:id/status
- GET/POST /api/v1/matters/:id/evidence · GET /api/v1/matters/:id/evidence
- GET /api/v1/matters/summary/metrics

## Security and boundaries
All lookups derive organization scope from the persisted authenticated user. Linked assets, counterparties and assignees are verified inside that tenant. Matter decisions and writes are audited. Evidence records are metadata-only and point to an external secure storage reference; no file upload/download, malware scanning, legal filing, court integration, external notices or automated legal advice is implemented. Risk scores are operational prioritization signals, not legal opinions or case outcome predictions. Qualified IP counsel remains responsible for legal decisions.
