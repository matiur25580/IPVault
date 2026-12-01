# Security baseline

- Helmet provides baseline HTTP security headers.
- CORS is restricted to the configured client origin.
- JSON request bodies are capped at 1 MB.
- Environment configuration is validated at startup; secrets must not be committed.
- MongoDB connection errors prevent API startup.
- Unexpected API errors return generic messages; diagnostic details remain server-side.

## Before production
Implement authenticated identity, tenant-scoped authorization, role-based access, rate limiting, structured redacted logs, request correlation, secret rotation, TLS, backup/restore validation, security testing and incident response. IPVault M1 has no authenticated IP, licence, renewal or legal matter APIs. Legal deadlines and IP ownership require qualified professional review.
