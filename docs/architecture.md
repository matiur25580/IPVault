# Architecture

IPVault is a TypeScript npm-workspaces monorepo with a React/Vite client and Express API. MongoDB persistence is accessed through Mongoose.

## Runtime boundaries
- Client: React 19 + TypeScript + Vite, development port 5174.
- API: Express 4 + TypeScript, port 4100, versioned under /api/v1.
- Persistence: MongoDB 7 via Mongoose 8.
- Configuration: dotenv loading and Zod validation at API startup.

## Planned domains
1. IP asset register for patents, trademarks, copyrights, designs and trade secrets.
2. Ownership, inventors/authors, jurisdictions, application and registration milestones.
3. Licence agreements, rights grants, territories, exclusivity and counterparties.
4. Renewal calendars, annuity obligations and royalty accounting.
5. Infringement matters, evidence references, legal tasks and approval workflows.
6. Immutable audit trail, document metadata and portfolio reporting.

M1 metrics and records in the dashboard are illustrative only; no legal status or rights ownership is inferred from them.


## M7/M8 innovation domains
- Prosecution docket events are stored independently from the asset master and reference an organization-scoped IP asset. Due-date reporting is operational and manually maintained.
- Invention disclosures are separate confidential intake records. They do not automatically become patent assets; counsel must make a separate documented decision and proceed through the existing asset registry workflow.
