# Health Star Academy's own Supabase backend

The site and portal can run on Health Star Academy's own Supabase project (`xsbtrpzyeroenoyocbjm`, free plan)
instead of Lovable Cloud (`pguwdjjpeogrxldcrvof`). The app code works with either one; the build values decide.

## What picks the backend

| Where | Value |
| --- | --- |
| Website build variables | `VITE_SUPABASE_URL`, `VITE_SUPABASE_PUBLISHABLE_KEY`, `VITE_SUPABASE_PROJECT_ID` |
| `cloudflare/wrangler.jsonc` vars | `SUPABASE_URL`, `SUPABASE_ANON_KEY` |

`cloudflare/wrangler.test.jsonc` is the test copy (worker `hsa-backend-test`) and already points at the new project.

## Functions

Each function is deployed with a two line entry that loads `_shared/outbound.ts` first and then the function from
this repository at a fixed commit. `outbound.ts` holds back every email, spreadsheet row and social post until
`public.backend_settings` has `mode = live`, and sends AI calls to the worker's `/api/ai` route
(Cloudflare Workers AI). JWT checking at the gateway is off, as on Lovable, because each function checks its own caller.

Secrets, entered in Supabase under Edge Functions, Secrets: `RESEND_API_KEY`, `GOOGLE_SERVICE_ACCOUNT_KEY`.

## Going live

1. Copy the rows changed since the last copy, then compare counts on both sides.
2. Set `mode` to `live` and `ai_base` to `https://healthstaracademy.org/api/ai`.
3. Switch the build variables and the vars above, then turn on the scheduled jobs in `cron.job`.
4. To go back: restore the old values, redeploy, set `mode` to `test` and turn the jobs off.
