# M12 — Integration reconciliation readiness drift monitor

## Purpose
Expose whether an existing reconciliation plan's immutable readiness snapshot still agrees with the provider profile's current legal, data-contract and operational readiness.

## API
`GET /api/v1/integrations/reconciliation-plans/readiness`
Optional filters: `state` (snapshot state), `profileId`, and `page/limit`. Results are tenant-scoped and bounded to 100 records per page.

Each result includes the plan's original snapshot state, current profile status, whether readiness has drifted, newly added blockers and resolved blockers. Missing or disabled profiles are reported as unavailable/blocked rather than treated as ready.

## Safety boundary
This is a read-only comparison. It does not rewrite immutable plans, mark a plan executable, resolve credentials, contact external providers, verify official registry data or launch synchronization. Operators must create a fresh plan after reviewing changed readiness.
