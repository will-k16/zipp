# Zipp — Supabase setup

The app runs in two modes:

- **Demo mode (default):** no backend, all data in `localStorage`. Works offline.
- **Live mode:** real Supabase Auth + Postgres. Activated automatically once you fill
  in your credentials in `js/config.js`.

Follow the steps below to go live.

---

## 1. Create a Supabase project
1. Go to <https://supabase.com> → **New project**. Pick a name, a strong database password, and a region.
2. Wait ~2 minutes for it to provision.

## 2. Run the database schema
1. In the dashboard, open **SQL Editor → New query**.
2. Open `supabase/schema.sql` from this project, copy the whole file, paste it in, and click **Run**.
   - This creates every table, all Row-Level-Security policies, the signup trigger,
     and the Cred RPC functions. It is safe to re-run.

## 3. Create the storage buckets
1. Go to **Storage → New bucket**.
2. Create a bucket named **`post-images`** and turn **Public bucket** ON. Click Save.
3. Create another named **`avatars`**, also **Public**. (Used for future avatar uploads.)

> ⚠️ The **Public** toggle only makes files *readable*. It does **not** allow uploads —
> uploading writes a row to the RLS-protected `storage.objects` table. The storage
> policies that permit uploads are at the **bottom of `schema.sql` (section 7)**, so as
> long as you ran the whole file *after* creating the buckets you're covered. If you
> created the buckets later, just re-run section 7. Without these, text posts work but
> **image posts fail with "new row violates row-level security policy."**

## 4. (Recommended for testing) Turn off email confirmation
By default Supabase emails a confirmation link before a new account can sign in.
For quick local testing:
1. **Authentication → Sign In / Providers → Email**.
2. Turn **Confirm email** OFF, Save.

Leave it ON for production — `signup.html` already handles the "check your email" case.

## 5. Paste your credentials
1. **Project Settings → API**. Copy:
   - **Project URL**
   - **Project API keys → `anon` `public`** (the long key — safe to ship in client code)
2. Open `js/config.js` and fill them in:
   ```js
   window.ZIPP_CONFIG = {
     SUPABASE_URL:      "https://YOUR-REF.supabase.co",
     SUPABASE_ANON_KEY: "eyJhbGciOi...your-anon-key...",
   };
   ```
That's it — the app is now live. Empty values = back to demo mode.

## 6. Run it
Serve the folder over HTTP (auth/session works best over http, not `file://`):
```bash
npx http-server -p 4321 -c-1
# then open http://localhost:4321
```
Sign up for an account, then create a few posts/boards. To make yourself an **admin**,
run this once in the SQL editor (after signing up):
```sql
update public.users set role = 'admin' where username = 'YOUR_USERNAME';
```

---

## How it works (architecture)
- `js/config.js` — your keys; sets `window.ZIPP_LIVE`.
- `js/supabase.js` — creates the client, **hydrates** all tables into the in-memory
  `Store.db` on page load (`Boot()`), and exposes `Db.*` write helpers.
- `js/store.js` — unchanged business logic; each mutation also calls the matching
  `Db.*` method when live.
- **Cred-sensitive operations** (voting grants, settlement, vouching, board creation,
  shop purchases) go through **`SECURITY DEFINER` RPC functions** in Postgres so the
  balance can't be forged client-side. Plain content uses direct table writes guarded
  by RLS.

## Known limitations / production hardening
- **Settlement & board expiry are manual** here (the "Settle now" button and admin
  "Close early"). In production, schedule them with **pg_cron**:
  ```sql
  -- run hourly: settle posts whose 24h window has closed
  select cron.schedule('settle-posts', '0 * * * *', $$
    select public.settle_post(id) from public.posts
    where cred_settled = false and created_at < now() - interval '24 hours';
  $$);
  -- run hourly: close boards past their end_date (compute culmination_result in a function)
  $$);
  ```
- The client uses an **optimistic cache + re-hydrate on reload** model. If a background
  write fails you get a toast and the next page load shows the true server state.
- Consider tightening `users` update RLS so non-admins can't change their own `cred`/`role`
  columns directly (currently only the RPCs move Cred, but a determined client could
  `update` its own row — add a column-level trigger if you want to hard-block it).
