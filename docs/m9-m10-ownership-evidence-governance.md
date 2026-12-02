# M9/M10 — Ownership provenance and evidence governance

## M9 — Chain-of-title transfer governance
- `POST /api/v1/ownership/transfers` creates a tenant-scoped proposed assignment/transfer with asset snapshot, transferor/transferee, instrument reference, effective date, rationale and secure evidence pointer.
- The transferor must match the currently recorded asset owner. A second pending proposal for the same asset is blocked.
- `PATCH /api/v1/ownership/transfers/:id/decision` allows owner/admin/counsel to record or reject a proposal with a reason of at least 20 characters. The proposer cannot decide their own transfer.
- Recording a transfer conditionally updates the asset owner only if the prior owner still matches, and appends an audit event.
- `GET /api/v1/ownership/transfers` lists organization-scoped proposals; `GET /api/v1/ownership/transfers/:assetId/chain` returns recorded chain entries for a same-tenant asset.

This is an internal workflow record. It does not validate signatures, legal execution, beneficial ownership or official registry records.

## M10 — Versioned IP evidence metadata register
- `POST /api/v1/evidence/register` records a same-tenant asset evidence pointer with category, title, MIME type, declared size, SHA-256 checksum, classification, validity dates and version.
- Evidence references must use an approved `vault://` or HTTPS external reference; data URLs and control characters are rejected.
- Evidence is limited to 25 MiB declared size and an allowlisted document/image MIME set. Checksums must be 64-character SHA-256 hex values.
- Version 1 starts a record; subsequent versions must increment by exactly one, retain the same evidence code/asset and supersede the previous version without deleting it.
- `GET /api/v1/evidence/register` supports tenant-scoped asset/status filters and pagination.

IPVault stores metadata only. It does not accept file bytes, issue download URLs, scan files, verify checksum contents or connect to an external vault.

## Security and validation
All records derive organization scope from the authenticated persisted user; clients cannot submit organization IDs. Writes require owner/admin/IP manager/counsel roles; ownership decisions require owner/admin/counsel and independent review. Run `npm run typecheck`, `npm test` and `npm run build`.
