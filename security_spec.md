# OZAAS Firestore Security Specification (Phase 0 & Audit)

## 1. Data Invariants
1. A `UserProfile` document at `/users/{userId}` can ONLY exist if `uid == userId == request.auth.uid`, `email_verified == true`, and `createdAt == updatedAt == request.time`.
2. PII (`email`, `phone`, `defaultAddress`) in `/users/{userId}` is strictly isolated to the owner (`request.auth.uid == userId`) or a verified admin (`isAdmin()`). `list` on `/users` is denied.
3. A `CustomerOrder` at `/orders/{orderId}` MUST have `id == orderId`, `userId == request.auth.uid`, `status == 'Pending'` on create, `totalPkr == subtotalPkr + deliveryFeePkr`, bounded `items` (`1..30`), and server timestamps.
4. `CustomerOrder` terminal state locking: once `status == 'Delivered'`, non-admins cannot modify the order. Non-admins can only update `notes` (plus `updatedAt`) while `status != 'Delivered'`. Only verified admins can transition `status`.
5. `/admins/{adminId}` cannot be created, updated, or deleted from any client SDK (`allow write: if false;`), preventing self-assigned privilege escalation.
6. `allow list` on `/orders` strictly enforces `resource.data.userId == request.auth.uid || isBootstrappedAdmin()` with zero `get()` or `exists()` calls inside `list`.
7. `/adminSettings/owner` is accessible ONLY via `get`, `create`, and `update` by `isBootstrappedAdmin()` (`email_verified == true && email == 'ozaaspk.com@gmail.com'`), with strict key/size/type validation, `ownerUid == request.auth.uid`, immutable `createdAt`, and `list`/`delete` denied.
8. `/catalog/{productId}` contains zero PII (`visibility == 'storefront'`), allows bounded public reads for storefront sync, and restricts all `create`, `update`, and `delete` operations strictly to verified admins (`isAdmin()`) with `isValidCatalogOverride()` validation and server `request.time`.

## 2. The "Dirty Dozen" Attack Payloads (Expected: PERMISSION_DENIED)
1. **Unauthenticated read/write**: Read `/users/u1` or create `/orders/OZ-1` when `request.auth == null`.
2. **Unverified email write**: Create `/users/u1` with `request.auth.token.email_verified == false`.
3. **Spoofed admin email**: Access `/orders/OZ-2` with `email == 'ozaaspk.com@gmail.com'` and `email_verified == false`.
4. **Shadow/Ghost field on create**: Create `/users/u1` containing `{ ..., isAdmin: true }` or `{ ..., role: 'admin' }`.
5. **PII cross-user read**: Authenticated user `u2` calls `get(/users/u1)`.
6. **Blanket collection scrape**: Authenticated user `u2` calls `list(/users)` or `list(/orders)` without matching `userId == 'u2'`.
7. **ID Poisoning**: Create `/orders/bad$id..1500chars...` exceeding 64 chars or invalid characters.
8. **Identity Spoofing on Order**: User `u2` creates `/orders/OZ-9` with `userId: 'u1'`.
9. **State Shortcutting on Order Create**: User `u1` creates `/orders/OZ-10` with `status: 'Delivered'`.
10. **Price Tampering on Order Create**: User `u1` creates `/orders/OZ-11` with `subtotalPkr: 3000, deliveryFeePkr: 150, totalPkr: 10`.
11. **Terminal State Violation**: User `u1` updates `/orders/OZ-12` (`status == 'Delivered'`) to alter `notes`.
12. **Client Timestamp Forgery / Immutable Field Mutation**: User `u1` creates or updates `/users/u1` with spoofed `createdAt` not equal to server `request.time` or alters `uid`.
