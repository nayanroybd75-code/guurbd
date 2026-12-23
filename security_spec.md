# Security Specification (`security_spec.md`)

## 1. Data Invariants

1. **Product Catalog (`/products/{productId}`)**:
   - `productId` must match `^[a-zA-Z0-9_\-]+$` and be at most 64 chars.
   - Public users may `get` and `list` products (no PII stored).
   - Only verified admins (`isAdmin()`) may `create`, `update`, or `delete`.
   - `price` must be `> 0` and `<= 100000`; `createdAt` is immutable on update and validated against `request.time`.

2. **Customer Orders (`/orders/{orderId}`)**:
   - `orderId` must match `^[a-zA-Z0-9_\-]+$` and be at most 128 chars.
   - Guest checkout `create` is allowed ONLY when `status == 'pending'`, required fields match schema, `items` is a bounded list (`1 <= items.size() <= 20`), `phone` matches `^(?:\+?88)?01[3-9][0-9]{8}$`, `subtotal > 0`, `delivery >= 0`, `total == subtotal + delivery`, and `createdAt == request.time && updatedAt == request.time`.
   - PII (`customerName`, `phone`, `address`) is strictly isolated: `get`, `list`, `update`, and `delete` are restricted strictly to `isAdmin()`.
   - Updates allow only valid fulfillment statuses and keep `createdAt`, `orderRef`, and `items` immutable unless corrected by admin.

3. **Store Settings (`/settings/{settingId}`)**:
   - Only `settingId == 'store'` may be publicly fetched (`allow get`).
   - `list`, `create`, `update`, and `delete` are strictly restricted to `isAdmin()`.
   - `updatedBy` must equal `request.auth.uid`, and `updatedAt == request.time`.

4. **Admin Registry (`/admins/{adminUid}`)**:
   - Signed-in users may only `get` their own document (`/admins/{request.auth.uid}`) to verify role status.
   - `list`, `create`, `update`, and `delete` are strictly restricted to existing `isAdmin()` (including bootstrapped verified email `nayanroybd75@gmail.com` with `email_verified == true`).
   - Prevents self-assigned privilege escalation.

## 2. The "Dirty Dozen" Attack Payloads

1. **Unauthenticated Order Scrape**: `GET /orders` as guest -> `PERMISSION_DENIED`.
2. **Authenticated Non-Admin Order Read**: `GET /orders/{id}` as random verified user -> `PERMISSION_DENIED`.
3. **Email Spoofing Attack**: `GET /orders` with `email: "nayanroybd75@gmail.com"` and `email_verified: false` -> `PERMISSION_DENIED`.
4. **Order Status Bypass on Create**: `POST /orders/{id}` with `status: "delivered"` -> `PERMISSION_DENIED`.
5. **Order Total Tampering**: `POST /orders/{id}` with `subtotal: 400, delivery: 100, total: 1` -> `PERMISSION_DENIED`.
6. **Shadow/Ghost Field on Order Create**: `POST /orders/{id}` with extra field `isPaid: true` -> `PERMISSION_DENIED`.
7. **Unbounded Items Array (DoW)**: `POST /orders/{id}` with 25 items in `items` -> `PERMISSION_DENIED`.
8. **Poisoned Document ID**: `POST /orders/${'a'.repeat(300)}` or invalid chars -> `PERMISSION_DENIED`.
9. **Spoofed Timestamp on Create**: `POST /orders/{id}` with client `createdAt: "2020-01-01T00:00:00Z"` -> `PERMISSION_DENIED`.
10. **Non-Admin Product Price Tampering**: `UPDATE /products/round-patali` with `price: 1` as guest/non-admin -> `PERMISSION_DENIED`.
11. **Self-Assigned Admin Escalation**: `CREATE /admins/{myUid}` with `role: "admin"` as non-admin -> `PERMISSION_DENIED`.
12. **Public Settings List / Write**: `LIST /settings` or `UPDATE /settings/store` as non-admin -> `PERMISSION_DENIED`.
