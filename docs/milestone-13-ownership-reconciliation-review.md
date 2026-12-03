# M13 — IP Ownership Change Reconciliation & Exception Review

## Outcome
Provide a controlled internal review queue for reconciling recorded ownership changes against approved chain-of-title evidence and registry integration plans.

## Acceptance criteria
- Create tenant-scoped reconciliation cases from an existing asset and recorded ownership/evidence history.
- Snapshot expected owner, proposed owner, transfer decision, jurisdiction, evidence references, and registry-provider profile version.
- Classify cases as ready-for-review, evidence-gap, conflict, approved-internal, or rejected-internal using deterministic rules.
- Require authorized legal/IP reviewer decisions with rationale; preserve historical owner state until a separately approved transfer workflow completes.
- Enforce reviewer separation, optimistic concurrency, and append-only case events.
- Provide bounded filters by asset, jurisdiction, provider, and status plus review UI.
- Add tests for tenant isolation, stale decision rejection, evidence gaps, and no premature owner mutation.

## Boundaries
Internal reconciliation only. No patent-office, court, trademark registry, or external vault calls; no legal advice or official ownership verification.