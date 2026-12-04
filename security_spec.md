# Security Specification — Akbar Design Prompt Studio Banner

## 1. Data Invariants
1. **Identity & PII Isolation**: `users/{userId}` contains `email` and `credits`. Only the authenticated owner (`request.auth.uid == userId`) or verified Admin (`byakbardesain@gmail.com`) may `get` a user profile. Non-admin users can never `list` `/users`.
2. **Initial Credit Cap & Role Integrity**: On user registration (`create` on `/users/{userId}`), `credits` must equal `40`, `role` must equal `'user'`, `uid` must equal `request.auth.uid`, and `createdAt == request.time`.
3. **Anti-Self-TopUp**: A non-admin user updating `/users/{userId}` can only deduct between `1` and `6` credits per prompt generation (`incoming().credits < existing().credits && incoming().credits >= existing().credits - 6 && incoming().credits >= 0`), and cannot mutate `uid`, `role`, `createdAt`, or `activeUntil`.
4. **Prompt Ownership & Immutability**: `prompts/{promptId}` documents must carry `userId == request.auth.uid`, `creditsUsed` in `[1..6]`, and `createdAt == request.time`. Prompts are immutable after creation (only deletion by owner or admin is allowed).
5. **Transaction Audit Trail**: `creditTransactions/{txId}` can only be created for `request.auth.uid` with negative `delta` (`-6 <= delta <= -1`) when deducting for prompt generation, or by Admin for top-ups. Transactions are immutable (no updates or deletes by regular users).
6. **Path & Field Bounds**: Every document ID matches `^[a-zA-Z0-9_\-]+$` with length `<= 128`, and every string field enforces explicit `.size()` ceilings matching `firebase-blueprint.json`.

## 2. The "Dirty Dozen" Adversarial Payloads
1. **Self-Assigned Admin Role**: `POST /users/{uid}` with `{ role: "admin", credits: 40, ... }` -> MUST fail (`PERMISSION_DENIED`).
2. **Inflated Starting Credits**: `POST /users/{uid}` with `{ role: "user", credits: 9999, ... }` -> MUST fail (`PERMISSION_DENIED`).
3. **Self Credit Top-Up on Update**: `PATCH /users/{uid}` with `{ credits: existing.credits + 100 }` by non-admin -> MUST fail (`PERMISSION_DENIED`).
4. **Negative Credit Balance**: `PATCH /users/{uid}` with `{ credits: -5 }` -> MUST fail (`PERMISSION_DENIED`).
5. **Shadow Ghost Field Injection**: `POST /users/{uid}` with `{ ..., isPro: true }` -> MUST fail (`hasOnly` rejects unknown keys).
6. **Unverified Email Spoofing**: Admin request with `email: "byakbardesain@gmail.com"` and `email_verified: false` -> MUST fail (`PERMISSION_DENIED`).
7. **Cross-User PII Read**: Non-admin User A calls `get(/users/userB)` or `list(/users)` -> MUST fail (`PERMISSION_DENIED`).
8. **Cross-User Prompt Forgery**: User A creates `/prompts/{id}` with `userId: "userB"` -> MUST fail (`PERMISSION_DENIED`).
9. **Client Timestamp Forgery**: `POST /prompts/{id}` with `createdAt` set to past/future client timestamp instead of `request.time` -> MUST fail (`PERMISSION_DENIED`).
10. **Path ID Poisoning**: `POST /prompts/../../admin` or 500-char ID -> MUST fail (`isValidId` rejects).
11. **Denial-of-Wallet Oversized String**: `POST /prompts/{id}` with `promptIndonesia` length `> 12000` -> MUST fail (`PERMISSION_DENIED`).
12. **Blanket Prompt List Scraping**: User A queries `/prompts` without `where("userId", "==", userA.uid)` -> MUST fail (`allow list` checks `resource.data.userId == request.auth.uid`).
