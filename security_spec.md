# Foodie Aro — Firestore Security Specification (Phase 0)

## 1. Data Invariants
1. **Identity Isolation (PII)**: User profiles (`/users/{userId}`), saved addresses (`/users/{userId}/addresses/*`), carts (`/carts/{userId}`), orders (`/orders/{orderId}`), payments (`/payments/{paymentId}`), and notifications (`/notifications/{notificationId}`) are strictly readable only by the owning user, the linked restaurant owner/delivery rider (for assigned orders), or an admin.
2. **No Self-Assigned Privilege Escalation**: A newly registered user creating `/users/{userId}` may only set `role: 'customer'` (unless their verified email matches the bootstrapped admin email `abrarjahin702@gmail.com`). Users cannot escalate their own `role` on update.
3. **Immutable Audit Fields**: `customerId`, `createdAt`, `orderNumber`, and `ownerId` cannot be changed after document creation.
4. **Terminal State Locking**: Orders reaching `Delivered` or `Cancelled` cannot be mutated by customers or riders (only admin override if needed).
5. **Relational Integrity & Verification**: Writes to authenticated user/order collections require `request.auth.token.email_verified == true` and valid Bangladesh phone formats (`^(\+?88)?01[3-9][0-9]{8}$`).
6. **Admin & Role Enforcement**: Restaurant CRUD and menu updates verify restaurant `ownerId == request.auth.uid` or `isAdmin()`. Delivery staff status updates verify `deliveryStaffId == request.auth.uid` and only permit transition to `Out for Delivery` or `Delivered`.

## 2. The "Dirty Dozen" Adversarial Payloads (Must All Return PERMISSION_DENIED)
1. **Self-Admin Registration**: `POST /users/attacker` with `{ uid: 'attacker', role: 'admin', ... }` -> DENIED.
2. **Role Escalation Update**: `PATCH /users/customer1` changing `role` from `'customer'` to `'admin'` -> DENIED.
3. **PII Cross-Read**: `GET /users/victimUid/addresses/addr1` as `attackerUid` -> DENIED.
4. **Shadow Ghost Field**: `POST /orders/order1` with extra undocumented field `isFreeOverride: true` -> DENIED.
5. **ID Poisoning**: `PUT /carts/myUid/items/invalid$id!with*badchars` -> DENIED.
6. **Spoofed Unverified Email Admin**: Token with `email: 'abrarjahin702@gmail.com'` and `email_verified: false` attempting admin write -> DENIED.
7. **Other User Order Hijack**: `GET /orders/victimOrder` as unrelated `customer2` -> DENIED.
8. **Order Price Tampering / Terminal Mutation**: Customer updating `total: 1` or mutating a `Delivered` order back to `Order Placed` -> DENIED.
9. **Rider Reassigning Order**: Delivery staff updating `deliveryStaffId` or `total` instead of `status` -> DENIED.
10. **Unauthorized Menu Edit**: Customer updating `/foods/food1` price to `1` -> DENIED.
11. **Oversized String DoW Attack**: Creating a review with a 10,000-character `comment` -> DENIED.
12. **Blanket List Scraping**: Unauthenticated or non-participant listing `/orders` without matching `customerId`/`ownerId`/`deliveryStaffId` -> DENIED.
