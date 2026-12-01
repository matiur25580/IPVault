# Security baseline and M2 controls

- Passwords use per-password random salts and scrypt; plaintext passwords are never persisted.
- Access tokens are HMAC-SHA256 signed and expire after 15 minutes. Configure a unique random `JWT_SECRET` of at least 32 characters in production.
- Authenticated requests re-check the user, organization and active membership/role against MongoDB, so disabling a membership invalidates access without waiting for token expiry.
- All IP asset reads and mutations are scoped by the organization identifier from verified claims. Client-supplied organization IDs are not accepted.
- Organization asset codes are unique within each tenant; global email and organization slug uniqueness are enforced by database indexes.
- Role permissions: owner/admin manage members and delete assets; owner/admin/ip_manager/counsel create/update assets; owner/admin/counsel read audit events; viewer is read-only.
- Audit events are append-only at the application API layer; there are no update/delete routes.
- Helmet, restricted CORS, bounded JSON payloads and generic error messages are enabled.

## Production hardening still required
Add email verification and invitation acceptance, refresh-token rotation/revocation, MFA/SSO, login rate limiting and abuse monitoring, secrets management, database encryption/backup controls, independent security review, threat modelling and tenant-isolation penetration tests. M2 is not a compliance certification or legal guarantee.