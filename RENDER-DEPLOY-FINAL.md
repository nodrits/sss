# RENDER DEPLOY — FINAL (Sunrise School System / lav_sms, Laravel 8)

**Status:** deploy files reviewed, corrected and finalised — 5 Dec 2026.
**Decision:** Render **FREE** ($0, no card) · service `sunrise-sms` · region **Frankfurt** ·
public domain stays **https://sunriseschools.vercel.app/** via a Vercel rewrite proxy.
**Scope of this document:** files only. No artisan / composer / migrate / seed was run,
no database was touched, nothing was pushed, no account or service was created,
Vercel was not touched. The Render service itself is created by the parent agent
via a browser task signed into the user's own Render account (GitHub-linked).

---

## 1. Final verified setup + every fix made

### Verified correct (no change needed)

| Item | Verification |
|---|---|
| PHP version | `php:8.0-fpm`. `composer.json` requires `"php": "^7.2\|\|^8.0"` and `laravel/framework ^8.40` — PHP 8.0 is the newest version Laravel 8 supports. No 8.2+ image anywhere. |
| Extensions | `pdo_pgsql`, `pgsql`, `mbstring`, `gd` (freetype+jpeg), `zip`, `bcmath`, `opcache` installed via `docker-php-ext-install`; `ctype`, `tokenizer`, `xml`, `openssl`, `json`, `pdo` ship in the `php:8.0-fpm` base image. Laravel 8's full extension list is covered. |
| Composer | `composer install --no-dev --optimize-autoloader --no-interaction --no-scripts` (build stage, `composer.json`/`composer.lock` copied first for layer caching). |
| nginx | Serves `public/` as root, `try_files $uri $uri/ /index.php?$query_string`, PHP via `fastcgi_pass 127.0.0.1:9000` (php-fpm loopback), hidden files denied, static assets cached 7d, `client_max_body_size 10M`. |
| Caching at boot | `config:cache` + `view:cache` run in `docker/start.sh` (env vars exist only at runtime, so build-time caching would capture empty values). |
| No migrations in the container | No `migrate`/`seed` anywhere in Dockerfile, start.sh or render.yaml. **Migrations + seeding run from the VM only** (`php artisan migrate --force`, `php artisan db:seed --force`, Supabase session-mode connection port 5432). |
| `.dockerignore` | Excludes `.git`, `.env`, `.env.*` (except `.env.example`, whose `APP_KEY` is empty — verified), `/vendor`, `/node_modules`, `/storage`, `/public/storage`, `/public/hot`, `.idea`, `*.md`. No secrets are baked into the image. |
| Drivers for free tier | `SESSION_DRIVER=cookie` (logins survive container restarts; no disk, no sessions table needed), `CACHE_DRIVER=file` (ephemeral disk is fine for cache), `QUEUE_CONNECTION=sync` (no worker on free; jobs run inside the request). |
| `render.yaml` | `type: web`, `runtime: docker`, `region: frankfurt`, `plan: free`, `dockerfilePath: ./Dockerfile`, secrets marked `sync: false`. |

### FIX 1 — CRITICAL: `route:cache` removed from `docker/start.sh`

**The bug:** `start.sh` ran `php artisan route:cache`. `routes/api.php:16` contains a
Closure route (`Route::middleware('auth:api')->get('/user', function ...)`), and
Laravel 8's route cache **cannot serialize Closure routes** — it throws
`Unable to prepare route [api/user] for serialization. Uses Closure.`
With `set -e` in the script, that error would have killed `start.sh` before
php-fpm/nginx ever started → **the deploy would never go Live**.

**The fix:** `route:cache` deleted from `start.sh`, with a comment explaining why.
Route caching is a minor optimisation for an admin panel. If it is ever wanted,
convert the `/api/user` closure to a controller first. (No `route:cache`
remains anywhere in the deploy files — verified by grep.)

### FIX 2 — CRITICAL: nginx now listens on Render's `$PORT`

**The bug:** `nginx.conf` had a hardcoded `listen 80;` and the Dockerfile
`EXPOSE 80`. Render injects `$PORT` (default **10000**) and routes traffic +
health checks to it; a container listening only on 80 risks failing Render's
health check / receiving no traffic.

**The fix:**
- `docker/start.sh` rewrites the listen socket at boot: `NGINX_PORT="${PORT:-80}"`
  + `sed` on the nginx site config (falls back to 80 when `$PORT` is unset, so
  local runs are unaffected).
- `Dockerfile`: `EXPOSE 80` → `EXPOSE 10000` (documents the Render port).
- No dashboard port setting is needed.

### FIX 3 — Health check path `/` → `/login`

**The bug:** `healthCheckPath: /` in `render.yaml`. `/` is inside the `auth`
middleware group (`routes/web.php:12`), so guests get a **302 redirect** to
`/login`. Whether Render counts a 3xx as healthy is not guaranteed — a health
check must answer 200 directly.

**The fix:** `healthCheckPath: /login` in `render.yaml` and in the steps below.
Verified: `GET /login` returns **200 for guests, with no auth and no DB query**
(standard Laravel UI `LoginController@showLoginForm` → `auth.login` view;
`layouts/login_master.blade.php` only reads `config('app.name')`; no view
composer, no settings query anywhere on that page; session is cookie-based).
`/login` therefore proves PHP + nginx are genuinely up.

### FIX 4 — `APP_URL` is the Vercel domain, not the onrender URL

`render.yaml` and `RENDER-SERVICE-STEPS.md` had `APP_URL=https://sunrise-sms.onrender.com`.
Changed to **`APP_URL=https://sunriseschools.vercel.app`** (the public domain).
The onrender.com URL still works directly, but it is not canonical.

### FIX 5 — `TrustProxies`: trust the proxy (`app/Http/Middleware/TrustProxies.php`)

**The bug (app code, not a deploy file — flagged here because the Vercel-proxy
architecture depends on it):** `$proxies` was `null` and there is no
`config/trustedproxy.php`. Reading the vendored source
(`vendor/fideloper/proxy/src/TrustProxies.php:67`) proves that with both null,
fideloper/proxy trusts **no proxy at all**. Behind Render's edge + the Vercel
rewrite proxy, Laravel would then see every request as plain
`http://sunrise-sms.onrender.com`, so all generated URLs and the `/` → `/login`
redirect would leak off the public `https://sunriseschools.vercel.app` domain.

**The fix:** `protected $proxies = '*';` (trust the calling IP — Render's edge /
Vercel — and honour `X-Forwarded-Proto` / `X-Forwarded-Host`, headers already
set to `HEADER_X_FORWARDED_ALL`). With this, requests arriving via the Vercel
rewrite are seen as `https://sunriseschools.vercel.app` and all redirects/URLs
stay on the public domain. Verify post-deploy (checklist §3, item 5).

### FIX 6 — Small hardening in `start.sh` + `nginx.conf`

- `php artisan package:discover` added at boot: the Dockerfile builds with
  `--no-scripts`, so the `post-autoload-dump` package discovery never ran at
  build time; running it explicitly guarantees package providers (dompdf,
  cors, …) are registered deterministically.
- `config:cache` / `view:cache` are now best-effort (`||` warning + removal of
  any half-written `bootstrap/cache/config.php`): a cache failure (e.g. a Blade
  compile error in a rarely-used view) must not prevent the container booting.
- `php-fpm -t` added before starting php-fpm (fail fast on a bad fpm config).
- `nginx.conf`: `access_log /dev/stdout;` + `error_log /dev/stderr warn;` so
  nginx logs appear in Render's log stream (Render only captures stdout/stderr).
- `RENDER-SERVICE-STEPS.md` updated to match: health check `/login`, `APP_URL`
  = Vercel domain, `$PORT` note, log-stream note, stale "update APP_URL if the
  service name changes" note corrected.

---

## 2. EXACT Render service-creation steps (for the parent's browser task)

Prerequisites (already true / done by others — not this task):
- Code in this folder pushed to GitHub repo **`nodrits/sss`**, branch `main`
  (the swap push — this task does not push).
- Migrations + seeding run from the VM first (or right after first deploy)
  against the Supabase **session-mode** connection (port 5432):
  `php artisan migrate --force`, then `php artisan db:seed --force`, then the
  Super Admin password reset via artisan tinker (the seeded password is a
  random hash and cannot be logged into until replaced — see
  `UsersTableSeeder.php`).
- Have ready: the Supabase session-mode connection string and a fresh `APP_KEY`
  (generated on the VM with `php artisan key:generate --show`).

**Manual dashboard path (use this — do NOT use the Blueprint path for this deploy):**

1. Go to **https://dashboard.render.com** and sign in (user's own Render
   account, GitHub-linked).
2. Click **New +** (top right) → **Web Service**.
3. Under **"Build and deploy from a Git repository"**, click **Next**.
   (If GitHub is not connected yet: click **Configure account** / **Connect
   GitHub**, authorise the `nodrits` account, then pick the repo.)
4. In the repository list, select **`nodrits/sss`** and click **Connect**.
5. On the **"Create a new Web Service"** form, fill in exactly:
   - **Name:** `sunrise-sms`
     (fixes the URL `https://sunrise-sms.onrender.com`. If a different name is
     picked, note the new onrender URL for the Vercel rewrite destination and
     for UptimeRobot — `APP_URL` stays the Vercel domain.)
   - **Region:** `Frankfurt`
   - **Branch:** `main`
   - **Root Directory:** leave blank (repo root)
   - **Runtime:** `Docker`
   - **Dockerfile Path:** `./Dockerfile`
   - **Docker Build Context:** `.` (default)
   - **Instance Type:** `Free`
   - **Health Check Path:** `/login`
6. Scroll to **Environment Variables** and add each variable (click
   **Add Environment Variable** per row; paste values, never type secrets
   from memory). **Names + where each value comes from:**

   | Variable | Value / source |
   |---|---|
   | `APP_NAME` | `Sunrise School System` |
   | `APP_ENV` | `production` |
   | `APP_DEBUG` | `false` |
   | `APP_URL` | `https://sunriseschools.vercel.app` (public Vercel domain) |
   | `APP_KEY` | Paste the key from `php artisan key:generate --show` run on the VM — keep secret |
   | `DB_CONNECTION` | `pgsql` |
   | `DB_HOST` | Supabase **session-mode pooler** host — copy from Supabase Dashboard → Connect (e.g. `aws-0-eu-central-1.pooler.supabase.com`) |
   | `DB_PORT` | `5432` (session mode — supports prepared statements; a long-running server does not need the transaction pooler) |
   | `DB_DATABASE` | `postgres` |
   | `DB_USERNAME` | Supabase pooled user — copy from Supabase Dashboard → Connect (e.g. `postgres.<PROJECT-REF>`) |
   | `DB_PASSWORD` | Supabase Postgres password — keep secret |
   | `DB_SSLMODE` | `require` |
   | `SESSION_DRIVER` | `cookie` |
   | `SESSION_SECURE_COOKIE` | `true` |
   | `CACHE_DRIVER` | `file` |
   | `QUEUE_CONNECTION` | `sync` |
   | `LOG_CHANNEL` | `stderr` |
   | `FILESYSTEM_DRIVER` | `public` |

   (All `DB_*` values come from the existing `~/workspace/sunrise-school-erp/.env`
   / Supabase Dashboard — this task did not open that file. No mail variables
   yet: password reset needs working mail — add `MAIL_MAILER`, `MAIL_HOST`,
   `MAIL_PORT`, `MAIL_USERNAME`, `MAIL_PASSWORD`, `MAIL_ENCRYPTION`,
   `MAIL_FROM_ADDRESS` later, once a mail provider is chosen.)
7. Click **Create Web Service**. Render builds the Docker image (composer
   install runs in the build; a few minutes the first time). The container
   binds nginx to Render's `$PORT` at boot — no port setting in the dashboard.
8. Wait for the deploy to show **Live**. First visit after idle can take
   ~1 minute (free tier spins down after ~15 min of inactivity).

**Blueprint alternative (NOT the recommended path here):** the repo contains
`render.yaml` with the same settings — New + → Web Service → select repo
`nodrits/sss` → Render detects the Blueprint → Apply → fill the `sync: false`
values (`APP_KEY`, `DB_HOST`, `DB_USERNAME`, `DB_PASSWORD`) when prompted.
Same result; the manual path above is preferred because every value is entered
explicitly and visibly.

---

## 3. Post-deploy verification checklist

1. ☐ `https://sunrise-sms.onrender.com/login` loads the login page — **HTTP 200**.
   (`https://sunrise-sms.onrender.com/` alone 302-redirects guests to `/login` —
   that is normal, not an error.)
2. ☐ Log in as Super Admin `nouman` (only after the tinker password reset from the VM).
3. ☐ Open **Settings** (Super Admin): school name "Sunrise School System",
   session "2026-2027", fees 3000/3500/4000/5000.
4. ☐ Render → **Logs**: no PHP/nginx errors (nginx logs now stream to
   stdout/stderr). If the deploy fails, check the logs first — common causes:
   missing `APP_KEY`, wrong `DB_HOST`/`DB_PASSWORD`, Supabase pooler unreachable.
5. ☐ **Proxy check (TrustProxies fix):** after the Vercel rewrite is live, open
   `https://sunriseschools.vercel.app/` — the browser must **stay on the
   Vercel domain** through the `/` → `/login` redirect and after login. If it
   jumps to `*.onrender.com`, the proxy headers are not being honoured — report
   back, do not work around it by changing `APP_URL`.
6. ☐ Vercel rewrite added + verified (see §5) — login page renders through
   `https://sunriseschools.vercel.app/login`, and login works end-to-end
   through the Vercel domain.
7. ☐ UptimeRobot monitors green (§4).

**Rollback:** redeploy the previous Vercel **production deployment** of the
`sunriseschools` project (Vercel Dashboard → Deployments → previous production
deployment → ⋯ → Redeploy). The old static deployment stays live as the instant
rollback — nothing about it is deleted at swap time. Render side: no rollback
needed — the service can simply be left idle / suspended; it holds no data
(the database is Supabase, untouched by a Render rollback).

---

## 4. Keep-alive plan (Render free sleep + Supabase free pause)

### The two sleeps

- **Render free:** service sleeps after **~15 min idle**; next request cold-starts
  in ~30–60 s. Fix: an external ping at least every 15 min keeps it warm.
- **Supabase free:** project **pauses after 7 days with no database activity**.
  Fix: the keep-alive ping must also touch the DB lightly, at least once a week
  (in practice: every 5 min, same as the Render ping).

### (a) UptimeRobot — keeps Render awake

- **Account:** free at https://uptimerobot.com — email signup only, **no card**.
  Free plan (verified): **50 monitors, 5-minute interval**, HTTP(s) monitors,
  email alerts. Any **2xx or 3xx** response counts as UP (it retries 3× before
  marking down), so both URLs below read as UP.
- **Monitor 1 — Render keep-alive (set up immediately after first deploy):**
  - Type: **HTTP(s)** · Friendly name: `Sunrise SMS – Render login`
  - URL: `https://sunrise-sms.onrender.com/login`
  - Monitoring interval: **5 minutes** (free-plan default; comfortably under
    Render's 15-min sleep).
  - Alert contact: the user's email (preselected at signup).
  - Why `/login`: returns **200 with no auth and no DB query** (verified §1,
    Fix 3) — it proves the app is up without ever touching the database.
- **Monitor 2 — DB touch (set up AFTER the `/health` route exists — see §6):**
  - Type: **HTTP(s)** (optionally **Keyword** monitor with keyword `ok`)
  - URL: `https://sunrise-sms.onrender.com/health`
  - Interval: **5 minutes**.
  - This is the monitor that keeps Supabase awake — Monitor 1 alone does NOT
    touch the DB.
- **Monitor 3 — optional, public-path check:**
  - URL: `https://sunriseschools.vercel.app/login`, 5 min. Verifies the whole
    Vercel → Render path, not just Render directly. (Cold-start latency can
    make this one slower; it is a check, not the keep-alive — Monitors 1–2 do
    the keeping-awake.)
- **Exact clicks:** uptimerobot.com → Sign Up Free (email + password, confirm
  email) → Dashboard → **Add New Monitor** → Monitor Type **HTTP(s)** →
  Friendly Name + URL as above → Interval **5 minutes** → **Create Monitor** →
  repeat for Monitor 2/3 → **Alert Contacts** (left menu) → confirm the email
  contact is attached to each monitor. First check lands in 1–2 min; status
  flips to Up.

### (b) Does the recommended ping URL touch the DB? — NO (and what to do about it)

Verified in code: loading `/login` runs **zero DB queries** — the login view
and its layout read only `config('app.name')`, there is no view composer and
`AppServiceProvider::boot()` is empty; the session is cookie-based and the
cache is file-based. So:

- UptimeRobot Monitor 1 keeps **Render** awake but does **nothing** for Supabase.
- Until the `/health` route exists (§6), Supabase can still pause after 7 days
  of no real usage. Interim mitigation: any real login/usage at least once a
  week, or add `/health` promptly — it is a 5-line change.

### (c) Queue / scheduler on free — no worker; cron-job.org plan

- **Current state:** `QUEUE_CONNECTION=sync` (jobs run inside the request) and
  `app/Console/Kernel::schedule()` is **empty** — there are no scheduled jobs and
  no queued jobs in the app today. **No cron-job.org job is needed right now.**
- **When it IS needed:** the day a scheduled job is added to `Kernel::schedule()`
  or a job is dispatched to a real queue, add the protected route below
  (later phase — **not built now**) and a cron-job.org job to hit it.
- **cron-job.org (verified free tier):** https://cron-job.org — email signup
  only, **no card, no paid tier at all** (donation-funded). Unlimited cron jobs,
  minimum interval **1 minute**, each execution times out after **30 seconds**,
  only the first 64 KB of the response is read, jobs failing 25× in a row are
  auto-disabled. Exact clicks when the time comes: cron-job.org → Sign up
  (first/last name, email, password) → Dashboard → **Create cronjob** → Title
  `Sunrise SMS – queue + schedule` → URL
  `https://sunrise-sms.onrender.com/cron?token=<CRON_TOKEN>` → schedule
  **every 5 minutes** → Save. (Keep the run under the 30 s timeout:
  `queue:work --stop-when-empty` + `schedule:run` on this app are fast; if a
  future job ever runs long, it must be split — cron-job.org cannot wait for it.)
- **GAP — no such route exists today.** `routes/web.php` has no `/cron` or
  `/health` route, `app/Console/Commands/` does not exist, `Kernel::schedule()`
  is empty. Exact spec for the later phase is in §6.

---

## 5. Vercel rewrite (swap time) — confirmed

In the **`sunriseschools` Vercel project's `vercel.json`** (not in this repo),
at swap time:

```json
{ "rewrites": [{ "source": "/(.*)", "destination": "https://<service>.onrender.com/$1" }] }
```

with `<service>` = `sunrise-sms` (i.e. `https://sunrise-sms.onrender.com/$1`).
Confirmed correct as specified. Notes:

- The rewrite proxies **everything** (`/(.*)`) to Render, so the Vercel domain
  stays the public URL while Render serves the app.
- The **old static deployment stays as instant rollback**: redeploy the previous
  Vercel production deployment to revert (checklist §3).
- `APP_URL` is already set to `https://sunriseschools.vercel.app` (§1, Fix 4),
  and `TrustProxies` is fixed (§1, Fix 5) so redirects/URLs stay on the Vercel
  domain through the proxy. `SESSION_SECURE_COOKIE=true` + `SESSION_DOMAIN`
  unset (host-only cookie for the browser's host) are correct behind the proxy.
- Vercel side is **not touched by this task** — the rewrite is added by the
  parent at swap time.

---

## 6. Gaps left for a later phase (specified exactly — DO NOT build now)

### GAP 1 — `GET /health` route (DB-touching keep-alive for Supabase)

Needed so UptimeRobot Monitor 2 can keep the Supabase free project from
pausing after 7 days idle. Add to `routes/web.php`, **outside** the `auth`
middleware group (it must answer without login):

```php
// routes/web.php — outside the auth group, near the top-level public routes.
Route::get('/health', function () {
    \DB::select('select 1');
    return response()->json(['ok' => true], 200);
});
```

- Returns 200 + `{"ok":true}`; the `select 1` is the lightest possible DB touch.
- No auth, no view, no session writes — safe to ping every 5 min.
- After adding it: create UptimeRobot Monitor 2 (§4a) pointing at
  `https://sunrise-sms.onrender.com/health` (Keyword monitor with keyword `ok`
  is the stronger check — a 200 that says `ok` proves the DB answered).

### GAP 2 — `GET /cron` route + `CRON_TOKEN` (queue + scheduler driver)

Needed only when the app gains scheduled jobs or queued jobs (today: none).
Add to `routes/web.php`, **outside** the `auth` group:

```php
// routes/web.php — outside the auth group.
Route::get('/cron', function () {
    abort_unless(request()->query('token') === env('CRON_TOKEN'), 403);
    \Artisan::call('queue:work', ['--stop-when-empty' => true]);
    \Artisan::call('schedule:run');
    return response()->json(['ok' => true]);
});
```

- Add `CRON_TOKEN` to Render env vars (`sync: false`, random string) and use
  the same value in the cron-job.org job URL as `?token=<CRON_TOKEN>`.
  The token check is the whole protection — the route must never run without it.
- With today's `QUEUE_CONNECTION=sync` there are no queued jobs, so
  `queue:work --stop-when-empty` is a no-op until a real queue driver is chosen;
  `schedule:run` is a no-op until `Kernel::schedule()` has jobs. Both calls are
  included so the route is ready when either arrives.
- cron-job.org job: every 5 min, `GET https://sunrise-sms.onrender.com/cron?token=<CRON_TOKEN>`
  (§4c for exact clicks and the 30 s timeout caveat).

### GAP 3 — Mail (password reset)

Password reset needs working mail; no mail provider is configured. Add
`MAIL_*` env vars in Render once a provider is chosen (see §2 table note).
Until then, password resets are done from the VM via tinker — same as the
Super Admin reset.

### GAP 4 — Uploads are ephemeral

`FILESYSTEM_DRIVER=public` stores uploads on the container's ephemeral disk —
they vanish on redeploy. Acceptable for now; move to Supabase Storage (S3 disk)
before real student photos are uploaded. (Pre-existing condition, unchanged.)

---

## 7. What Render does NOT do (done from the VM)

- **Migrations / seeding:** never from Render. From the VM, Supabase
  session-mode connection (port 5432):
  `php artisan migrate --force`, `php artisan db:seed --force`.
- **Password reset:** Super Admin (and any user) password resets via artisan
  tinker from the VM — the seeded password is a random hash and cannot be
  logged into until replaced.
- **Queue workers / scheduler:** none on this setup (`QUEUE_CONNECTION=sync`;
  no scheduled jobs configured). See §4c / §6 GAP 2 for the future plan.
- **File persistence:** uploads live on ephemeral container disk (§6 GAP 4).
- **Backups:** Render free holds no data — the database is Supabase; back up
  there, not in Render.
