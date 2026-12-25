# Deploy Skillbox to Vercel + Supabase

Skillbox runs on Vercel using its default Node.js Functions runtime and Supabase PostgreSQL. The existing Bun-based self-hosted entrypoint remains available; Vercel uses `api/index.ts` and does not run migrations during function startup.

## 1. Create the Supabase database

1. Create a Supabase project and keep its database credentials private.
2. Copy the **Transaction pooler** connection string from **Connect** (normally port `6543`). Replace its password placeholder and retain the TLS parameters Supabase provides.
3. Keep the database private. Skillbox uses its existing owner token, client tokens, profiles and sessions; Supabase Auth is not required.
4. Do not enable broad public RLS policies. All database access must remain behind the server-side Skillbox API. Never put `DATABASE_URL` in a `VITE_` variable.

The serverless database client uses one connection per warm function instance and disables prepared statements when `VERCEL=1`, which is compatible with Supabase transaction pooling.

## 2. Import the repository into Vercel

1. Import `vexus-debug/skillbox` from GitHub.
2. Set the Root Directory to the repository root.
3. Keep the build command `bun run build` and output directory `dist` (both are defined in `vercel.json`).
4. Leave Functions on the default Node.js runtime. Hono is exported as a single Fetch handler from `api/index.ts`.

The Vercel rewrite sends application routes to Hono. The build creates `vercel-assets/` containing the built frontend, bootstrap guide and CLI files; that one directory is explicitly bundled with the function so existing fallback and download endpoints remain available. Vercel serves built frontend assets from the `dist` output directory through its CDN.

## 3. Configure Vercel environment variables

Set these for **Production**, **Preview**, and **Development** as appropriate:

| Variable | Value |
|---|---|
| `DATABASE_URL` | Supabase Transaction pooler connection string |
| `SKILLBOX_ADMIN_TOKEN` | Unique random secret of at least 32 characters |
| `SKILLBOX_ORIGIN` | Exact public origin, e.g. `https://your-project.vercel.app` |
| `SKILLBOX_ALLOWED_ORIGINS` | Comma-separated additional trusted origins; normally leave empty |
| `SKILLBOX_EXECUTOR_RESOURCE_ALIASES` | Optional JSON object; normally `{}` |

Do not reuse the example token or commit real credentials. Configure the production origin in `SKILLBOX_ORIGIN`. Add a custom domain to `SKILLBOX_ALLOWED_ORIGINS` only when it is an additional trusted origin.

## 4. Apply the database migration once

Migrations are intentionally not run by serverless cold starts. From a trusted machine with Bun installed, run the migration command against the Supabase project:

```sh
DATABASE_URL='YOUR_SUPABASE_TRANSACTION_POOLER_URL' \
SKILLBOX_ADMIN_TOKEN='YOUR_LONG_RANDOM_TOKEN' \
bun run db:migrate
```

The command is idempotent and creates/upgrades Skillbox tables, indexes and the shared login-attempt rate-limit table. It closes its database connection when complete. Do not run it against production until the Supabase project and backup strategy are ready.

## 5. Deploy and verify

After setting environment variables and applying migrations, deploy from Vercel. Verify:

- `/healthz` returns `{ "ok": true, "service": "skillbox" }`.
- Owner login works and invalid attempts are rate-limited across function instances.
- Skill search, publishing, revision history and restore work.
- Client tokens, scoped profiles and proposals retain their existing permissions.
- `/mcp` works with a valid bearer token.
- `/bootstrap/SKILL.md`, `/cli/skillbox.mjs` and `/cli/package.mjs` remain reachable.
- GitHub imports and AI recommendations work with their configured outbound provider credentials.

Choose a Vercel Function region close to the Supabase database region to reduce database latency. Test Preview and Production separately because each needs its own environment variables and database target.

## Runtime notes

- Vercel Functions are request-driven; this deployment does not introduce a persistent server process.
- The existing 12 MB request-body limit remains in place.
- Migrations are a separate operator action (`bun run db:migrate`), never a request-time side effect.
- Keep the owner token, database URL and AI/provider credentials server-side only.
- The original Docker/Bun self-hosting workflow remains supported. The extra asset-staging step runs after the normal Vite build and does not alter self-hosted runtime paths.
