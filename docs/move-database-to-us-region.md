# Move the database to a US region

The live database is on Supabase `aws-0-ap-southeast-1.pooler.supabase.com`
(Singapore). The app runs in Vercel `iad1` (Washington, D.C.). Every database
query on a cache miss pays a US ↔ Singapore round trip (~200–250 ms), so page
response time is dominated by database distance.

Supabase cannot change the region of an existing project. The fix is a new
project in a US region plus a data restore, then repointing the app.

## Region choice

- Use **US East (N. Virginia) — `us-east-1`**.
  - Same area as Vercel `iad1` → lowest app → database latency.
  - About 80–100 ms to Europe, which is fine because Cloudflare serves cached
    HTML at the edge and only cache misses reach the origin.

## Steps

1. Create the new Supabase project in **us-east-1** (same organization/plan).
2. Copy the connection strings from the new project:
   - Transaction pooler (port 6543) → `DATABASE_URL` (add
     `?pgbouncer=true&connection_limit=1` if missing).
   - Session pooler (port 5432) → `DIRECT_URL`.
3. Dump the current database from the session pooler (`DIRECT_URL`), then
   restore into the new project:

   ```bash
   # from the repo root, after loading apps/web/.env / .env.local
   pg_dump --no-owner --no-privileges --format=custom --file=canopy.dump "$DIRECT_URL"

   pg_restore --no-owner --no-privileges --clean --if-exists \
     --dbname="<new project DIRECT_URL>" canopy.dump
   ```

   `pg_dump`/`pg_restore` must be version 17+ (or match the Supabase server
   version). `DIRECT_URL` from Supabase already includes `sslmode=require`.

4. Point the app at the new project:
   - Local: update `DATABASE_URL` and `DIRECT_URL` in `apps/web/.env.local`
     (and `apps/web/.env` if used for scripts).
   - Vercel: update `DATABASE_URL` and `DIRECT_URL` in Project → Settings →
     Environment Variables (Production + Preview), then redeploy.
5. Verify:
   - `npx prisma migrate status` (from `packages/db`) reports no pending
     migrations against the new `DIRECT_URL`.
   - Load `/` and `/listing/<slug>/`; check `x-vercel-id` and TTFB.
   - Supabase Dashboard → SQL editor: `select count(*) from "Listing";` on both
     projects should match.
6. Keep the old Singapore project for a few days as a rollback, then pause it.

## Notes

- Storage buckets (if any used by the app) do not move with the database.
  Check whether uploaded files live in Vercel Blob (`BLOB_READ_WRITE_TOKEN`)
  rather than Supabase Storage. If Supabase Storage is used, copy the buckets
  separately.
- Custom domains / auth settings in Supabase are not needed by this app (it
  uses its own session cookie); no auth redirect URLs to update.
- After the move, the app and DB are in the same region. CDN-cached HTML is
  unaffected, and cache misses drop by roughly the round-trip time saved per
  query.
