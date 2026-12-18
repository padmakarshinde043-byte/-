# Firestore Security Specification

## 1. Data Invariants
1. **Bounded List Queries & No Arbitrary Get**: `/applications/{applicationId}` disallows single-document `get` (`allow get: if false;`) and enforces bounded list queries (`request.query.limit != null && request.query.limit <= 500`) to support the passcode-gated Admin Dashboard while preventing unbounded collection scans.
2. **Update Immutability & Passcode-Gated Delete**: Submitted applications cannot be modified (`allow update: if false;`), and deletes enforce strict `isValidId(applicationId)` path validation.
3. **Flexible Input Bounds & No Ghost Fields**: Every application creation must pass `isValidApplication()` enforcing `hasAll` on core required keys (`id`, `fullName`, `agreedToTerms`, `createdAt`), `hasOnly` on allowed keys, field types, generous upper `.size()` limits to prevent document exhaustion (while allowing flexible mobile formats, short names, and optional fields), `agreedToTerms == true`, bounded `familyMembers` (`size() <= 30`), and `createdAt == request.time`.
4. **Admin-Only Settings**: `/settings/googleSheet` remains strictly restricted to verified admins (`isAdmin()`).

## 2. Adversarial Payloads
1. Unbounded `list` on `/applications` without `limit` or `limit > 500` -> PERMISSION_DENIED.
2. Direct `get` on `/applications/MSS-2026-100001` -> PERMISSION_DENIED.
3. Application `create` with ghost field `isAdmin: true` -> PERMISSION_DENIED (`hasOnly` check fails).
4. Application `create` with `id` mismatch (`docId != data.id`) -> PERMISSION_DENIED.
5. Application `create` with invalid path ID (`id: "bad id with spaces!"`) -> PERMISSION_DENIED (`isValidId` regex fails).
6. Application `create` with oversized `fullName` (> 250 chars) or `photoUrl` (> 450,000 chars) -> PERMISSION_DENIED.
7. Application `create` with `agreedToTerms: false` -> PERMISSION_DENIED.
8. Application `create` with client-forged `createdAt` instead of server timestamp (`request.time`) -> PERMISSION_DENIED.
9. Application `update` (by anyone) -> PERMISSION_DENIED; `delete` with invalid path ID -> PERMISSION_DENIED.
10. Non-admin `read` or `write` on `/settings/googleSheet` -> PERMISSION_DENIED.
