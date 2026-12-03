# API reference — M13 ownership reconciliation

| Method | Endpoint | Purpose |
|---|---|---|
| POST | `/api/v1/ownership/reconciliations` | Snapshot a recorded transfer, same-tenant asset, assignment evidence and registry profile |
| GET | `/api/v1/ownership/reconciliations?assetId=&jurisdiction=&providerType=&status=&page=&limit=` | Filtered, bounded case list |
| PATCH | `/api/v1/ownership/reconciliations/:id/decision` | Independent internal approval/rejection with rationale and expectedVersion |
| GET | `/api/v1/ownership/reconciliations/:id/events` | Append-only case history |

Create body fields: `caseCode`, `assetId`, `transferId`, `profileId`, `jurisdiction`. Decision body fields: `decision` (`approved_internal` or `rejected_internal`), `decisionNote` (20–1500 characters), `expectedVersion`.

The server derives tenant scope from the authenticated user. Approval is possible only when classification is `ready_for_review`; it never updates the asset owner or contacts an external registry.
