# M5/M6 — Portfolio intelligence and governance

## M5: Portfolio health intelligence
`GET /api/v1/portfolio/intelligence` returns organization-scoped IP assets with a deterministic 0–100 health score, component breakdown and health band. Inputs include asset lifecycle, days to renewal, jurisdiction count, active licence count and open legal matters/severity. The response also includes portfolio totals, health-band distribution and average health score. Missing renewal dates are treated as a watch item rather than fabricated.

The score is prioritization support, not a market valuation, probability of legal success or legal opinion. It does not query external patent/trademark registries or infer legal status.

## M6: Portfolio governance review cycles
- `POST /api/v1/portfolio-reviews` creates a fixed-scope review with a unique organization-scoped code, due date and selected same-tenant assets.
- `GET /api/v1/portfolio-reviews` lists review cycles; `status` can filter the list.
- `PATCH /api/v1/portfolio-reviews/:id/entries/:assetId` records a retain, monetize, strengthen or abandon decision with a mandatory rationale.
- `PATCH /api/v1/portfolio-reviews/:id/status` controls draft → active → completed/cancelled. Completion is blocked until every asset has a decision.
- `GET /api/v1/portfolio-reviews/:id/events` returns append-only review/decision history.

## Security
All queries derive organization scope from the authenticated session. Review creation validates every asset against that organization. Writes require owner/admin/IP manager/counsel roles. Asset membership is snapshotted at review creation; the workflow does not modify legal status, licences, asset records or external registry data.

## Validation
Run `npm run typecheck`, `npm test` and `npm run build` from the repository root.
