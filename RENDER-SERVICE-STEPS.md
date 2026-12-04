# Render Service Creation — Sunrise School System (lav_sms / Laravel 8)

Exact click-by-click steps to create the Render web service for this repo.
No secrets are in this file — only env var **names**. Values are entered in
the Render dashboard by the operator, copied from the Supabase dashboard /
the VM's existing `.env` (which this repo does not contain).

Prerequisites (do these first, outside Render):
- The code in this folder is pushed to GitHub repo **nodrits/sss** (branch `main`).
- Migrations + seeding are **NOT** run by Render. Run them from the VM first
  (or right after the first deploy) with the Supabase **session-mode**
  connection (port 5432):
  `php artisan migrate --force` then `php artisan db:seed --force`.
  Only after that, set the Super Admin password via artisan tinker
  (see UsersTableSeeder.php — the seeded password is a random hash and
  cannot be logged into until it is replaced).
- Have ready: the Supabase session-mode connection string (Dashboard ->
  Connect -> Session pooler) and a fresh `APP_KEY` (`php artisan key:generate
  --show` on the VM, or generate one and paste it).

---

## A. Create the service (manual dashboard path)

1. Go to **https://dashboard.render.com** and sign in.
2. Click **New +** (top right) -> **Web Service**.
3. Under **"Build and deploy from a Git repository"**, click **Next**
   (if GitHub is not connected yet, click **Configure account** / **Connect
   GitHub**, authorise the `nodrits` account, then pick the repo).
4. In the repository list, select **`nodrits/sss`** and click **Connect**.
5. On the **"Create a new Web Service"** form, fill in exactly:
   - **Name:** `sunrise-sms`
     (this fixes the URL: `https://sunrise-sms.onrender.com` — if you pick a
     different name, note the new onrender URL for the Vercel rewrite
     destination and for UptimeRobot; `APP_URL` stays the Vercel domain)
   - **Region:** `Frankfurt` (EU Central — closest to the Supabase region)
   - **Branch:** `main`
   - **Root Directory:** leave blank (repo root)
   - **Runtime:** `Docker`
   - **Dockerfile Path:** `./Dockerfile`
   - **Docker Build Context:** `.` (default)
   - **Instance Type:** `Free`
   - **Health Check Path:** `/login` (NOT `/` — `/` is auth-protected and
     answers 302 to guests; `/login` answers a plain 200 with no auth and
     no DB query, so the check proves PHP + nginx are actually up)
6. Scroll to **Environment Variables** and add each variable below
   (click **Add Environment Variable** per row; paste values, never type
   secrets from memory):
   - `APP_NAME` = `Sunrise School System`
   - `APP_ENV` = `production`
   - `APP_DEBUG` = `false`
   - `APP_URL` = `https://sunriseschools.vercel.app` (the public domain —
     the Vercel project rewrites to this service; the onrender.com URL
     still works directly but is NOT the canonical APP_URL)
   - `APP_KEY` = (paste the generated key, e.g. `base64:...` — keep secret)
   - `DB_CONNECTION` = `pgsql`
   - `DB_HOST` = (Supabase session-mode pooler host, e.g. `aws-0-eu-central-1.pooler.supabase.com` — copy from Supabase Dashboard -> Connect)
   - `DB_PORT` = `5432`
   - `DB_DATABASE` = `postgres`
   - `DB_USERNAME` = (Supabase pooled user, e.g. `postgres.<PROJECT-REF>` — copy from Supabase Dashboard -> Connect)
   - `DB_PASSWORD` = (Supabase Postgres password — keep secret)
   - `DB_SSLMODE` = `require`
   - `SESSION_DRIVER` = `cookie`
   - `SESSION_SECURE_COOKIE` = `true`
   - `CACHE_DRIVER` = `file`
   - `QUEUE_CONNECTION` = `sync`
   - `LOG_CHANNEL` = `stderr`
   - `FILESYSTEM_DRIVER` = `public`
7. Click **Create Web Service**. Render builds the Docker image (composer
   install runs in the build; this takes a few minutes the first time).
   The container binds nginx to Render's `$PORT` (default 10000) at boot
   via `docker/start.sh` — no port setting is needed in the dashboard.
8. Wait for the deploy to show **Live**. Open
   `https://sunrise-sms.onrender.com/login` — the login page should render.
   First visit after idle can take ~1 minute (Free tier spins down after
   ~15 min of inactivity).

## B. Blueprint alternative (same result, via render.yaml)

If you prefer, the repo already contains `render.yaml` with the same
settings. Instead of steps 5–6 above: **New + -> Web Service ->** select
repo `nodrits/sss` -> Render detects the Blueprint and shows the service
`sunrise-sms` -> click **Apply**. Render then prompts for the variables
marked `sync: false` (`APP_KEY`, `DB_HOST`, `DB_USERNAME`, `DB_PASSWORD`) —
fill those in from the same sources as step 6 above, then deploy.

## C. After the first deploy — verify

1. `https://sunrise-sms.onrender.com/login` loads the login page (HTTP 200).
   (`/` alone redirects guests to `/login` with a 302 — that is normal.)
2. Log in as Super Admin `nouman` (only after the tinker password reset).
3. Open **Settings** (Super Admin) — school name shows "Sunrise School
   System", session "2026-2027", fees 3000/3500/4000/5000.
4. Check **Render -> Logs** for PHP/nginx errors if anything fails
   (nginx logs go to stdout/stderr, so they appear in the Render log stream).
5. Confirm the browser stays on `sunriseschools.vercel.app` after the
   Vercel rewrite is live (login redirect must NOT leak to the onrender.com
   host — `TrustProxies` is set to trust the proxy for this).
6. If the service URL differs from `sunrise-sms.onrender.com`, update
   nothing in `APP_URL` (it is the Vercel domain) — just note the new
   onrender URL for the Vercel rewrite destination and for UptimeRobot.

## D. What Render does NOT do (run from the VM)

- **Migrations / seeding:** never run from Render. Run from the VM:
  `php artisan migrate --force` and `php artisan db:seed --force`.
- **Queue workers / scheduler:** none on this setup (`QUEUE_CONNECTION=sync`
  runs jobs inside the request; the app has no scheduled jobs configured).
- **File uploads:** stored on the container's ephemeral disk (`public` disk).
  They vanish on redeploy — acceptable for now; move to Supabase Storage
  (S3 disk) before real student photos are uploaded.

## E. Env var names the service needs (checklist — names only)

`APP_NAME`, `APP_ENV`, `APP_DEBUG`, `APP_URL`, `APP_KEY`, `DB_CONNECTION`,
`DB_HOST`, `DB_PORT`, `DB_DATABASE`, `DB_USERNAME`, `DB_PASSWORD`,
`DB_SSLMODE`, `SESSION_DRIVER`, `SESSION_SECURE_COOKIE`, `CACHE_DRIVER`,
`QUEUE_CONNECTION`, `LOG_CHANNEL`, `FILESYSTEM_DRIVER`.

Optional later (not needed for first deploy): `MAIL_MAILER`, `MAIL_HOST`,
`MAIL_PORT`, `MAIL_USERNAME`, `MAIL_PASSWORD`, `MAIL_ENCRYPTION`,
`MAIL_FROM_ADDRESS` (password resets need working mail — add these once a
mail provider is chosen).
