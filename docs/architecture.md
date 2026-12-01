# IPVault architecture

## M1 foundation
IPVault is an npm-workspaces monorepo with React 19 + TypeScript + Vite and an Express 4 + TypeScript API. MongoDB persistence uses Mongoose. The API is versioned under `/api/v1`.

## M2 identity and tenant boundaries
- Organizations own their IP assets. Every asset query, update and deletion includes the authenticated organization identifier from the signed access token.
- Users have organization memberships with one of five roles: owner, admin, ip_manager, counsel or viewer.
- Registration creates an organization, an owner account and its initial membership. Login selects the single active workspace or requires an organization slug where multiple memberships exist.
- Passwords are stored as salted scrypt hashes. Access tokens use HMAC-SHA256 and expire after 15 minutes.
- Authenticated requests revalidate the active user, organization and membership role in MongoDB; suspended memberships and organizations are denied.
- IP assets carry a tenant-scoped unique asset code, IP class, jurisdiction, rights holder, lifecycle status, filing/registration references and optional dates.
- Audit events record organization creation, membership additions and asset create/update/delete actions. No API exposes audit mutation.
- Owner/admin manage members; owner/admin/ip_manager/counsel create and update assets; owner/admin delete assets; owner/admin/counsel read audit history.

## Data and API boundaries
- `Organization`, `User`, `Membership`, `IpAsset`, and `AuditEvent` are separate Mongoose models.
- `GET/POST /api/v1/auth/members` supports listing and adding an existing platform account to a workspace. A full email invitation and acceptance flow is not included.
- `GET/POST /api/v1/assets`, `GET/PATCH/DELETE /api/v1/assets/:id` provide tenant-scoped asset management with filtering, search and pagination.
- `GET /api/v1/audit` provides a read-only paginated event history.
- MongoDB indexes enforce organization slug, account email, membership uniqueness and organization-scoped asset codes.

## Engineering conventions
Strict TypeScript, Zod request validation, 1 MB JSON limit, Helmet, explicit CORS origin, generic error responses and Node 22 CI. Environment secrets are never committed.

## Explicit limitations
M2 does not implement refresh-token rotation, MFA/SSO, email verification, external IP office integrations, secure document storage, legal advice, royalty processing or a production compliance certification. The UI is an operational starter workspace, not a substitute for qualified IP counsel.