# Task: Reset Stripe Account (Mosque Owner)

## API

```
DELETE {baseUrl}/api/mosques/{mosqueId}/stripe/connect
Headers: Authorization: Bearer <owner_supabase_jwt>
Body: none
```

`baseUrl` = `https://admin.deenhub.app`

## Where it goes

Owner-এর "Stripe Settings" / "Payment Settings" screen-এ, একটা বাটন — **"Reset Stripe Account"**, danger/red style-এ (destructive action)।

**এই বাটন শুধু তখনই দেখাও** যখন `GET /api/mosques/{mosqueId}/stripe/status`-এর `status` হয় `connected` অথবা `pending` (মানে কোনো account already connected/in-progress আছে)। কোনো account না থাকলে বাটনটাই hide রাখো।

## UX Flow

1. বাটনে চাপ দিলে একটা **confirmation dialog** দেখাও:
   > "This will disconnect your current Stripe account. You'll need to set it up again from scratch, including bank details. This cannot be undone. Are you sure?"

2. Confirm করলে API কল করো (উপরের DELETE endpoint)।

3. **Success (200)** হলে:
   - Success snackbar/toast: *"Stripe account reset. Set up a new one to receive donations again."*
   - Local state-এ Stripe status `not_connected` সেট করো — এবং UI-তে সাথে সাথে "Connect Stripe" বাটন দেখাও (আগের "Connected"/"Pending" state আর দেখিও না)

4. **403 error** হলে (`response.data.message` শুরু হয় "Your donation account was disabled by an admin"):
   - এই exact message-টাই user-কে দেখাও (admin account lock করে রেখেছে, owner নিজে bypass করতে পারবে না)

5. **404 error** হলে ("No Stripe account is connected for this mosque"):
   - সাধারণত এটা আসার কথা না যদি ধাপ ০-এর শর্ত (button শুধু connected/pending অবস্থায় দেখানো) মানা হয় — তবুও একটা fallback error message দেখিয়ে রাখো

## Response Shapes

**Success:**
```json
{
  "success": true,
  "message": "Stripe account reset. Connect a new one whenever you're ready — this cannot be undone by re-enabling, you'll need to complete onboarding again."
}
```

**403 — admin locked:**
```json
{
  "success": false,
  "message": "Your donation account was disabled by an admin. Please contact admin to re-enable it — you cannot reset it yourself while it is locked."
}
```

**404 — nothing connected:**
```json
{
  "success": false,
  "message": "No Stripe account is connected for this mosque"
}
```

## Important Notes for the Developer

- এটা **reversible/toggle-able "disconnect" না** — একটা **permanent reset (hard delete)**। "Undo" বাটন রাখার দরকার নেই, এমনকি থাকা উচিতও না — কারণ backend-এই এটা irreversible।
- Success হওয়ার পর owner-কে আবার `POST /api/mosques/{mosqueId}/stripe/connect` কল করেই নতুন onboarding শুরু করতে হবে (একই screen থেকে "Connect Stripe" বাটনে চাপ দিয়ে) — এটা আলাদা, আগে থেকে বানানো API, নতুন কিছু বানানো লাগবে না।
- Full API reference (request/response সব endpoint-এর): [`DONATION_API_REFERENCE.md`](DONATION_API_REFERENCE.md), architecture/flow বিস্তারিত: [`DONATION_MODULE.md`](DONATION_MODULE.md)।
- Postman collection: [`DeenHub-Owner-Dashboard.postman_collection.json`](DeenHub-Owner-Dashboard.postman_collection.json) → **"Actions ▸ Stripe Connect"** → **"Reset Stripe Account (owner self-service)"**।
