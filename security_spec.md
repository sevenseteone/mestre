# Security Specification

## Data Invariants
- Clients, Budgets, Appointments, and ShoppingItems must always belong to a valid user (`userId` match).
- Users can only read/write their own data, except if they are an admin.
- Only admins can modify the global `settings/config` document.
- Authentication is required for all operations except potentially reading limited parts of the config if needed (but currently we'll protect it).
- User registration requires an entry in the `users` collection.

## The "Dirty Dozen" Payloads (Denial Expected)
1. Creating a budget with a `userId` that doesn't match the authenticated user.
2. Updating someone else's client record.
3. Deleting a budget without being the owner.
4. Setting `isAdmin: true` on your own user profile update.
5. Injected 2MB string into a `reason` field of an appointment.
6. Updating a budget's `totalValue` after it was marked as `Concluído` (Status Locking).
7. Creating a client with an invalid ID (junk characters).
8. Reading `/users` collection without authentication.
9. Attempting to get `/settings/config` as a non-admin user.
10. Creating a shopping item with a negative price.
11. Updating a user's `email` (immutable field if desired, but usually we allow email updates if careful - let's make it immutable for now to be safe or strictly typed).
12. Creating a document with a future `createdAt` timestamp (if we used it).

## Red Team Checklist
- [ ] Identity Spoofing blocked?
- [ ] Orphaned writes blocked?
- [ ] Shadow updates blocked (Ghost fields)?
- [ ] Direct admin claim bypass blocked?
