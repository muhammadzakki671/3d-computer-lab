# Security Specification — 3D Computer Lab

## 1. Data Invariants
1. **Owner Exclusivity**: Only the verified Google account `muhammadzakki671@gmail.com` (`email_verified == true`) can read traffic logs (`/visit_events`), delete traffic logs, or create/update `/site_config/public`.
2. **Non-PII Public Telemetry**: Public visitors can only `create` immutable `/visit_events/{eventId}` documents with strict schema keys (`eventType`, `partId`, `dayKey`, `sessionHash`, `createdAt == request.time`). Public visitors cannot `read`, `list`, `update`, or `delete` `/visit_events`.
3. **Public Notice Isolation**: Public visitors can only `get` `/site_config/public`, never `list` `/site_config` or write to it.

## 2. Dirty Dozen Attack Payloads (All Must Return PERMISSION_DENIED)
1. Unauthenticated `list` on `/visit_events` -> DENIED.
2. Authenticated non-owner (`other@gmail.com`) `list` or `get` on `/visit_events` -> DENIED.
3. Spoofed owner email with `email_verified: false` reading `/visit_events` -> DENIED.
4. Visitor `create` on `/visit_events/{id}` with extra shadow field `{ isAdmin: true }` -> DENIED (`hasOnly`).
5. Visitor `create` on `/visit_events/{id}` with spoofed client timestamp -> DENIED (`createdAt == request.time`).
6. Visitor `create` on `/visit_events/{id}` with 10KB junk `eventId` -> DENIED (`isValidId`).
7. Visitor `create` on `/visit_events/{id}` with invalid `partId` (`"hacked"`) -> DENIED (enum check).
8. Visitor `update` or `delete` on `/visit_events/{id}` -> DENIED.
9. Non-owner `create` or `update` on `/site_config/public` -> DENIED.
10. Unauthenticated `list` on `/site_config` -> DENIED.
11. Owner `update` on `/site_config/public` with `announcement.size() > 180` -> DENIED.
12. Owner `create` on `/site_config/other_doc` -> DENIED (`configId == 'public'`).
