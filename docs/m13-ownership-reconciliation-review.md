# M13 — IP ownership change reconciliation & exception review

## Purpose
Create a tenant-scoped internal review case that snapshots a recorded chain-of-title transfer, the asset's current owner and jurisdiction, active assignment-evidence metadata, and a registry-provider profile contract version. Deterministic classification makes evidence gaps and owner conflicts visible before an authorized reviewer records an internal decision.

## API
All endpoints require a bearer access token. Organization scope is derived from the authenticated persisted user.
- `POST /api/v1/ownership/reconciliations` — create a snapshot from an existing same-tenant asset, recorded transfer, registry profile and asset jurisdiction.
- `GET /api/v1/ownership/reconciliations` — bounded list with asset, jurisdiction, provider and status filters; page size is capped at 100.
- `PATCH /api/v1/ownership/reconciliations/:id/decision` — approve internally or reject with rationale and expected case version.
- `GET /api/v1/ownership/reconciliations/:id/events` — append-only case event history.

## Deterministic classification
- `conflict`: the recorded transfer decision/current asset owner and proposed transferee do not reconcile.
- `evidence_gap`: active assignment evidence metadata is absent or the selected registry-provider profile is not ready.
- `ready_for_review`: recorded owner state is consistent, active assignment evidence exists and the provider profile is ready.
- `approved_internal` / `rejected_internal`: terminal internal review outcomes.

The case snapshots expected/current owner, proposed owner, transfer decision/code, jurisdiction, active assignment evidence identifiers/checksums/classification, provider code/type/contract version/status and classification blockers. A snapshot is not silently refreshed; material source drift returns HTTP 409 and requires a new case.

## Review and integrity
Only owner/admin/counsel can decide. The reviewer must differ from both the case creator and original transfer proposer. Approval is allowed only for `ready_for_review`; every decision requires a 20-character rationale and the expected case version. Conditional update prevents stale/concurrent decisions. Creation and decisions append immutable events and audit records.

Internal approval does not mutate the asset owner. Ownership changes remain exclusively within the separate chain-of-title transfer workflow. No registry, court, patent-office or vault requests are sent.

## Boundaries
This workflow does not verify signatures, legal execution, beneficial ownership or official registry status; it does not provide legal advice. Evidence references are metadata only. No file bytes, external provider calls or automatic ownership updates are performed.
