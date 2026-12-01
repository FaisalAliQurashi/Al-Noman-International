# Security Specification — Al-Noman International

## 1. Data Invariants
1. **Public Catalog vs. Private PII**: `/flights`, `/airlines`, and `/umrahPackages` contain zero PII and are publicly readable (`get`, `list`) while writes are strictly limited to verified administrators. All collections containing emails, phones, or user identities (`/agents`, `/bookings`, `/inquiries`, `/admins`) deny unauthenticated reads and enforce owner-or-admin isolation.
2. **Referential Integrity on Seat Holds**: A document in `/bookings` cannot be created unless `flightId` exists in `/flights` (`exists(...)`), `userId == request.auth.uid`, and `status == 'pending'`.
3. **No Self-Assigned Approval or Privilege Escalation**: Users creating `/agents/{uid}` can only create their own document (`uid == request.auth.uid`) with `status == 'pending'`. Only verified administrators can set `status` to `'approved'` or `'suspended'`, or issue `pnrCode` / `confirmed` / `pnr_issued` states on `/bookings`.
4. **Immutable Ownership & Server Timestamps**: `userId`, `uid`, `userEmail`, and `createdAt` cannot be modified after creation. `createdAt` and `updatedAt` must strictly equal `request.time`.
5. **Terminal State Locking & Controlled Passenger Ticket Entry**: Once a booking reaches `'cancelled'`, non-admin users cannot modify it. Once Admin confirms a seat (`'confirmed'` or `'pnr_issued'`), the booking owner/agent may only fill/update passenger ticket issuance fields (`passengerName`, `passportNumber`, `passengers`, `agentAgencyName`, `agentPhone`, `ticketRemarks`) without altering `status`, `pnrCode`, `seatsRequested`, or `farePkr`.

## 2. The "Dirty Dozen" Adversarial Payloads (All Must Return PERMISSION_DENIED)
1. **Unverified Email Spoofing on Admin**: Authenticated user with `email: 'faisalali87654321@gmail.com'` and `email_verified: false` attempts `create` on `/flights/flight-1`.
2. **Self-Approved Partner Agent**: Authenticated user attempts `create` on `/agents/{uid}` with `status: 'approved'` instead of `'pending'`.
3. **Ghost Field / Shadow Update on Agent**: Authenticated user attempts `update` on `/agents/{uid}` adding `{ isVerified: true }` or `{ status: 'approved' }`.
4. **Identity Spoofing on Booking**: User A attempts `create` on `/bookings/b-1` with `userId: 'user-B-uid'`.
5. **Orphaned Flight Booking**: User attempts `create` on `/bookings/b-2` referencing `flightId: 'nonexistent-flight-999'`.
6. **Self-Confirmed Booking / PNR Injection**: User attempts `create` on `/bookings/b-3` with `status: 'pnr_issued'` or `pnrCode: 'FAKEPNR'`.
7. **PII Blanket Read on Bookings**: Authenticated User A attempts `get` on `/bookings/user-B-booking` or unfiltered `list` on `/bookings`.
8. **PII Blanket Read on Agents**: Authenticated User A attempts `get` on `/agents/user-B-uid` or unfiltered `list` on `/agents`.
9. **Terminal State Bypass**: User A attempts `update` on `/bookings/b-1` after `status` is `'pnr_issued'` to change `seatsRequested` or `status: 'pending'`.
10. **ID Poisoning / Resource Exhaustion**: User attempts `create` on `/bookings/<200-char-invalid-id!@#>` or injects a 5KB string into `customerName`.
11. **Timestamp Forgery**: User attempts `create` on `/inquiries/inq-1` with a client-supplied `createdAt` timestamp instead of `request.time`.
12. **Admin Privilege Injection**: Non-admin user attempts `create` on `/admins/{uid}` with `{ role: 'admin' }`.
