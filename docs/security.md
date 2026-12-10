# Security baseline

## M1 controls
- Helmet provides baseline HTTP security headers.
- CORS is restricted to the configured client origin.
- JSON request bodies are capped at 1 MB.
- Environment configuration is validated at startup; secrets must not be committed.
- MongoDB connection errors prevent API startup.
- Unexpected API errors return generic messages; diagnostic details remain server-side.

## M2 identity and tenant controls
- Passwords use scrypt with random per-user salts; password hashes are never returned.
- HMAC-SHA256 access tokens expire after eight hours and are verified with timing-safe signature comparison.
- The development JWT fallback is available only outside production; production startup rejects the known fallback, recognizable placeholders and secrets shorter than 32 characters.
- Every protected request reloads the active user and role from MongoDB; role and organization are not trusted from client input.
- Every asset, member and audit query is constrained by the authenticated user's organization ID.
- Asset references are unique within an organization; lifecycle changes are validated and audited.
- Member administration is limited to owner/admin; assignable roles cannot create another owner.
- Audit event fields are immutable at the Mongoose schema layer; no mutation API is exposed.

## Production requirements still outstanding
Use a unique high-entropy JWT_SECRET, TLS, rate limiting, structured redacted logs, request correlation, secret rotation, backup/restore validation, MFA, refresh-token rotation, password recovery and incident response before production. Multi-organization membership/invitations, legal status verification, document vault, licence/royalty operations and external registry integrations are not part of M2.


## M4 legal workflow controls
- Matter, task and evidence metadata queries are organization-scoped from the authenticated persisted user.
- Linked assets, counterparties and task assignees are validated as members/resources of the same tenant.
- Matter lifecycle decisions require a reason and are appended to the audit log.
- Evidence metadata accepts only allowlisted MIME types, declared sizes up to 25 MiB and SHA-256 checksums; this API does not accept file bytes or issue download URLs.
- Task updates are restricted to the assigned member or legal management roles.
- Risk scores are deterministic operational indicators with a visible component breakdown, not legal advice or outcome predictions.


## M7 prosecution docket controls
- Docket events are scoped to the authenticated organization and linked assets are resolved within that same tenant.
- Formal office-action, response, hearing and opposition-deadline events require a due date. Status completion/cancellation requires a reason and terminal states cannot be reopened.
- Docket creation and status transitions append organization-scoped audit events. Evidence references are metadata only; no document upload or registry access is provided.

## M8 invention disclosure controls
- Disclosure records are organization-scoped and immutable technical intake fields preserve the original submitted description.
- Review decisions require at least 20 characters of rationale; the original submitter is blocked from approving or rejecting their own disclosure.
- Review outcome, reviewer identity, novelty assessment and commercial-potential triage are audited. Access uses the authenticated tenant context; client-supplied organization identifiers are not accepted.
- Disclosures are confidential workflow records, not a novelty search or legal opinion. External patent-office and legal-vault integrations are not implemented.


## M13 ownership reconciliation controls
- Reconciliation snapshots, source lookups, list filters, evidence references and event histories are tenant-scoped from the authenticated session; asset, transfer and registry profile must all belong to the same organization.
- Internal approval requires a reviewer distinct from the case creator and original transfer proposer, a rationale, a ready-for-review classification and the expected case version.
- Asset owner, transfer state, provider contract version and active assignment-evidence snapshot are rechecked before decision; drift and concurrent writes return HTTP 409.
- Case decisions append immutable events and audit records. Internal approval does not update the IP asset owner.
- Evidence references remain metadata; no registry, court, patent-office or external vault request is made.
