# Vercel Deployment Analysis — Laravel 8 School-Management App (sunriseschools.vercel.app)

> **Scope:** read-only research. No project code was executed, no live Vercel project, domain, or GitHub repo was touched, and no secrets were read.
> **Research date:** 5 December 2026 (PKT). All findings verified against live public sources on that date.
> **Question:** can the Laravel 8 app (`PHP ^7.2||^8.0`, Supabase Postgres) replace the current static site on `sunriseschools.vercel.app` via Vercel PHP?

---

## TL;DR

| Route | Verdict |
|---|---|
| **A. Community `vercel-php` serverless runtime** | ❌ **Not viable for production.** Runtime repo is **archived** (29 Oct 2026) and its own README now tells new projects to use Docker instead. Laravel 8 + the only PHP versions it supports are **all end-of-life**. No queue workers, no per-minute scheduler, read-only filesystem, bundle-size risk. |
| **B. Vercel container runtime (Docker + FrankenPHP)** | ⚠️ **Viable-ish, but still the wrong shape.** This is Vercel's current official PHP path. It fixes the runtime problem but not the durable-disk, worker, or EOL-framework problems, and it bills by active CPU. |
| **C. Vercel rewrites proxy → external Laravel host (RECOMMENDED)** | ✅ **Best option that keeps `sunriseschools.vercel.app`.** Laravel runs properly (Railway / Render / Fly.io / Laravel Cloud); Vercel stays as the public front door. |

---

## 1. Findings: the `vercel-php` community runtime

### 1.1 What it is

- Repo: **https://github.com/vercel-community/php** — "🐘 PHP Runtime for ▲ Vercel Serverless Functions (support 7.4–8.5)".
- It is a **community-maintained custom runtime, not an official Vercel runtime and not supported by Vercel** (stated in its own README).
- **Status: PUBLIC ARCHIVE.** GitHub lists the repo as *Archived: Yes*. A December 2026 comparison (dev.to, checked 1 Dec 2026) states it was **archived on 29 October 2026**, and Vercel's own runtimes are Node.js, Bun, Python, Rust, Go, Ruby, Wasm, Edge and Container — **PHP is not one of them**.
- The README now carries an explicit notice: *"For new projects, we recommend deploying PHP on Vercel using a container runtime instead. See Deploy PHP on Vercel with Docker."*

### 1.2 PHP versions offered

| Runtime tag | PHP version | Laravel 8 compatible? |
|---|---|---|
| `vercel-php@0.3.8` | 7.4.x | ✅ (but PHP 7.4 security support ended 28 Nov 2022) |
| `vercel-php@0.4.5` | 8.0.x | ✅ (but PHP 8.0 security support ended 26 Nov 2023) |
| `vercel-php@0.5.5` | 8.1.x | ✅ (but PHP 8.1 security support ended 31 Dec 2025) |
| `vercel-php@0.6.2` | 8.2.x | ❌ Laravel 8 caps at PHP 8.1 |
| `vercel-php@0.7.4` | 8.3.x | ❌ |
| `vercel-php@0.8.0` | 8.4.x | ❌ |
| `vercel-php@0.9.0` | 8.5.x | ❌ |

**Consequence:** every PHP version Laravel 8 can run on is already end-of-life. There is no supported PHP for Laravel 8 anywhere — not on Vercel, not anywhere else. (Sources: Laravel release notes, https://laravel.com/php/docs/8.x/releases; PHP EOL data via https://webmavens.com/laravel/version-upgrade-checklist and https://isolution.org/blog/laravel-version-support-dates.)

### 1.3 Laravel 8 support status

- Laravel 8: PHP **7.3–8.1**, released 8 Sep 2020, bug fixes until 26 Jul 2022, **security fixes until 24 Jan 2023 — end of life**.
- A school-management system stores student/parent/staff personal data. Running it on a framework + runtime that will never receive another security patch is a real risk, independent of the host.

### 1.4 Extensions

The runtime ships `pdo_pgsql` and `pgsql`, plus `redis`, `mbstring`, `intl`, `zip`, `opcache`, `bcmath`, `gd`-adjacent libs, etc. — enough for a standard Laravel 8 install. Extension list is in the README; custom `php.ini` overrides go in `api/php.ini`.

### 1.5 What `vercel.json` needs (vercel-php route)

- One serverless function: `api/index.php` that forwards to Laravel's front controller:
  ```php
  <?php
  // api/index.php — forward Vercel requests to Laravel's normal entry point
  require __DIR__ . '/../public/index.php';
  ```
- `vercel.json` declares the runtime, routes everything to that function, and sets the serverless-safe env:
  ```json
  {
    "version": 2,
    "framework": null,
    "functions": {
      "api/index.php": { "runtime": "vercel-php@0.4.5", "maxDuration": 30 }
    },
    "routes": [
      { "src": "/(.*)", "dest": "/api/index.php" }
    ],
    "env": {
      "APP_ENV": "production",
      "APP_DEBUG": "false",
      "APP_URL": "https://sunriseschools.vercel.app",
      "APP_CONFIG_CACHE": "/tmp/config.php",
      "APP_EVENTS_CACHE": "/tmp/events.php",
      "APP_PACKAGES_CACHE": "/tmp/packages.php",
      "APP_ROUTES_CACHE": "/tmp/routes.php",
      "APP_SERVICES_CACHE": "/tmp/services.php",
      "VIEW_COMPILED_PATH": "/tmp",
      "CACHE_DRIVER": "array",
      "LOG_CHANNEL": "stderr",
      "SESSION_DRIVER": "cookie"
    }
  }
  ```
- `.vercelignore` containing `/vendor` (the runtime runs `composer install` at build time; do not upload `vendor/`).
- Composer is supported; a `vercel` script in `composer.json` (`"scripts": { "vercel": [...] }`) runs at build time and can run artisan commands that do not need a database.
- Static assets in `public/` are served by Vercel's CDN automatically; only PHP requests hit the function.

### 1.6 Known limitations of the vercel-php route

1. **Archived, unmaintained runtime.** No future fixes; if Vercel changes its runtime API, this breaks with no upgrade path.
2. **Read-only filesystem.** The deployment directory is read-only; only `/tmp` (512 MB, per-instance, wiped on recycle) is writable. Every Laravel disk write (compiled views, bootstrap caches, logs, file cache, file sessions, uploads) must be redirected or it fails.
3. **Function bundle size.** Serverless function limit is **250 MB uncompressed / ~50 MB compressed**. A Laravel app with a fat `vendor/` (Filament, Dompdf, Excel, etc.) can exceed this — documented in the wild (Medium, Mar 2026: "Deploy Heavy Laravel Apps on Vercel for Free — Bypassing the 250MB Limit", https://medium.com/@epafroditus.kristian/deploy-heavy-laravel-apps-on-vercel-for-free-bypassing-the-250mb-limit-cea31590b774). Mitigations exist (Go wrapper that compresses vendor) but are hacks on top of a hack.
4. **Max execution time.** Hobby: 300 s max with Fluid compute (legacy pre-Fluid: 60 s max, 10 s default). Pro: up to 800 s. Long exports/imports/report generation will be cut off. Request body max **4.5 MB** on serverless functions — large uploads cannot go through the app.
5. **Cold starts.** Runtime claims ~250 ms cold / ~5 ms warm, but real Laravel apps report **~2–3 s cold starts** (same Medium article above). Every cold start re-boots the whole framework and rebuilds the `/tmp` caches.
6. **No background processes.** No `queue:work`, no `schedule:run`, no Horizon, no Reverb/websockets. See §2.
7. **No fixed outbound IP.** Vercel functions have dynamic IPs, so IP-allowlisted databases reject them (Supabase pooler is public, so this is not a blocker here — but it rules out IP-locking the DB).
8. **Region/latency.** Functions run in one region per deployment; every DB query pays a round trip to Supabase's region. Keep function region = DB region (Vercel project Settings → Functions region).

---

## 2. Findings: Laravel on serverless Vercel (applies to routes A and B)

Source: runxbuild.com, "Vercel Laravel: Running Laravel on Vercel, and Where It Breaks", published 30 Sep 2026, updated ~Oct 2026 — https://www.runxbuild.com/blog/vercel-laravel/

### 2.1 Sessions

- **`file` driver does NOT work** — sessions written to disk on instance A are invisible to instance B and vanish on recycle.
- Working options: **`cookie`** (simplest; entire session in an encrypted cookie — size limit ~4 KB, fine for login state, bad for large session payloads), **`database`** (sessions table in Supabase — recommended for a school app), or **Redis** (needs an external Redis, e.g. Upstash).
- Set `SESSION_DRIVER=database` (or `cookie`) and `SESSION_SECURE_COOKIE=true`.

### 2.2 File uploads / storage

- **Local disk is not storage.** `storage/app`, the `public` disk, and `php artisan storage:link` do not persist: files written to one instance are gone on the next request/instance.
- **Required change:** move all user uploads (student photos, documents, fee receipts, etc.) to an external disk — **Supabase Storage (S3-compatible)** is the natural fit since the DB is already Supabase, or AWS S3 / Cloudflare R2. Configure a `s3` disk in `config/filesystems.php` and set `FILESYSTEM_DISK=s3`. Generate public/signed URLs from the app instead of serving from `public/storage`.
- **Upload size:** 4.5 MB request-body cap on serverless functions (route A). For larger files, upload **direct from the browser to Supabase Storage** (presigned URL) and only send the resulting path to Laravel. On the container route (B) this cap is the container's own limit, but the ephemeral-disk rule still applies.

### 2.3 `.env` handling

- **There is no `.env` file on Vercel.** All config comes from **Vercel project → Settings → Environment Variables** (Production / Preview / Development scopes).
- **Never commit secrets in `vercel.json`** — its `env` block is for non-sensitive defaults only. `APP_KEY` and all `DB_*` credentials go in the dashboard (or `vercel env add` via CLI).
- `APP_KEY` must be the app's existing key (copy it from the current local `.env` — the owner must do this; it was not read during this research).
- `APP_URL` must be `https://sunriseschools.vercel.app`, `APP_ENV=production`, `APP_DEBUG=false`.

### 2.4 Artisan commands / migrations

- **Migrations do NOT run automatically on Vercel.** There is no deploy hook that runs `php artisan migrate`.
- Run them **externally**: from a local machine / CI job (GitHub Actions) with the Supabase **session-mode** connection string (see §3), or from a one-off container. Never trigger migrations from a web request.
- `config:cache` / `route:cache` / `view:cache` at **build time** capture empty env values (build has no production env) — cache them at **runtime** instead (or point the cache paths at `/tmp` and let them rebuild per cold start, as in the §1.5 sketch). On the container route, cache them in the container entrypoint script after env is present.

### 2.5 Logging

- `LOG_CHANNEL=stderr` so logs appear in Vercel Runtime Logs. File logging is useless (read-only FS / ephemeral).
- Log retention: **Hobby 1 hour**, Pro 1 day. For audit-worthy logs (a school app), ship logs to an external sink or accept the short retention.

### 2.6 Queues / cron / scheduler

- **No queue workers.** `QUEUE_CONNECTION=sync` runs jobs inside the web request (user waits; a failure becomes a 500; no retries) — acceptable only for trivial jobs. Real background work needs an external worker host.
- **Scheduler:** `schedule:run` needs cron every minute. Vercel Cron on **Hobby runs at most once per day** (per-hour timing, ±59 min drift; sub-daily schedules fail the deploy). Pro allows per-minute (40 jobs). Vercel **Schedules** (public beta, Nov 2026) allows every 15 min on Hobby with a 5,000-runs/month budget. Either way, the scheduler is triggered by **an authenticated HTTP endpoint** that calls `Artisan::call('schedule:run')` — it is not a real cron daemon.
- **Horizon / Reverb:** long-lived daemons, cannot run in a function. On the container route, Vercel **Daemons** can run a worker container (separate service in `vercel.json`).

### 2.7 What a school app specifically loses on serverless

- Fee receipts / report-card PDFs generated in-request must finish inside `maxDuration` and fit in memory (Hobby 2 GB / 1 vCPU fixed on Fluid).
- Bulk imports (CSV student lists) and large exports will time out — they need chunked/async processing, which needs a worker.
- Attendance/SMS/email notifications queued per request will either block the request (sync driver) or not run at all.

---

## 3. Findings: Laravel → Supabase Postgres from Vercel

Sources: Supabase docs, "Connect to your database", https://supabase.com/docs/guides/database/connecting-to-postgres; dev.to, "Laravel PostgreSQL Connection Pooling: Native PgBouncer Support Is Here", https://dev.to/hafiz619/laravel-postgresql-connection-pooling-native-pgbouncer-support-is-here-4ig7; pooler gotchas reference, https://github.com/dicklesworthstone/agent_flywheel_clawdbot_skills_and_integrations/blob/HEAD/skills/supabase/references/POOLER-GOTCHAS.md

### 3.1 Which connection string

| Mode | Host | Port | Username | IPv | Use for |
|---|---|---|---|---|---|
| Direct | `db.<PROJECT-REF>.supabase.co` | 5432 | `postgres` | **IPv6 only** | ❌ Do NOT use from Vercel (Vercel functions are IPv4-only) |
| Shared pooler, session | `aws-<N>-<REGION>.pooler.supabase.com` | 5432 | `postgres.<PROJECT-REF>` | IPv4 | Migrations, `pg_dump`, GUI tools, long-running jobs |
| Shared pooler, transaction | `aws-<N>-<REGION>.pooler.supabase.com` | 6543 | `postgres.<PROJECT-REF>` | IPv4 | ✅ **Runtime queries from Vercel functions** |
| Dedicated pooler (Pro+) | `db.<PROJECT-REF>.supabase.co` | 6543 | `postgres` | IPv6 (IPv4 with add-on) | High load; supports prepared statements on PgBouncer ≥ 1.21 |

- **Copy the strings from Dashboard → Connect.** The pooler host contains a cluster index (`aws-0-…`, `aws-1-…`) that cannot be derived from the region, and pooled usernames include the project ref with a **literal dot** (`postgres.<PROJECT-REF>`).
- **Runtime (Vercel functions): use the transaction pooler, port 6543.** Serverless functions open many short-lived connections; transaction mode multiplexes them over a small set of real Postgres connections.

### 3.2 SSL

- Supabase requires TLS. Laravel's `pgsql` connection accepts `'sslmode' => 'require'` in `config/database.php` (or `DB_SSLMODE=require` if the app reads it). Set it explicitly — do not rely on defaults.
- `pdo_pgsql` is present in the vercel-php extension list, and in any FrankenPHP/Docker image you must `install-php-extensions pdo_pgsql pgsql`.

### 3.3 The prepared-statements gotcha (the big one for Laravel 8)

- **Transaction mode does NOT support server-side prepared statements.** A query prepared on one real connection may execute on a different one → `prepared statement "s1" does not exist` / `prepared statement already exists`.
- Laravel uses PDO prepared statements for (almost) everything.
- **The fix in modern Laravel (13.17+, PR #60425):** a native `'pooled' => true` config flag that turns on emulated prepares for the pooled connection, fixes boolean binding, and routes migrations to a separate `direct` connection automatically.
- **Laravel 8 does NOT have this.** The manual equivalent is:
  1. In `config/database.php`, `pgsql.options`: `'options' => [PDO::ATTR_EMULATE_PREPARES => true]`.
  2. **Then the boolean bug appears:** with emulated prepares, PDO sends PHP booleans as `1`/`0`, and Postgres rejects them as integer-vs-boolean type mismatches in bound queries. The community workaround is a package that patches boolean binding (or casting booleans in queries) — fragile, and it must be applied everywhere the app binds a boolean.
  3. **Migrations must use a separate connection** pointing at the **session-mode pooler (port 5432)** — never run migrations through the transaction pooler.
- Net: Laravel 8 + Supabase transaction pooler is a known-painful combination. It can be made to work, but it is hand-maintained glue on an EOL framework.

### 3.4 Connection-count note

- Each function instance opens its own connection(s). Under load this exhausts Postgres' connection limit fast — another reason the pooler (not direct) is mandatory. Supabase free tier has a small pool; watch `pg_stat_activity` during load testing.

---

## 4. Credible current source (2024–2026) — Laravel on Vercel working / failing

**Primary source — runxbuild.com, "Vercel Laravel: Running Laravel on Vercel, and Where It Breaks", published 30 Sep 2026:**
https://www.runxbuild.com/blog/vercel-laravel/

> "You can run Laravel on Vercel by adding an api/index.php that forwards to public/index.php and a vercel.json that loads the community vercel-php runtime, but the filesystem is read-only, there are no queue workers or scheduler, and the database must live somewhere else."
> "It suits small stateless apps, APIs and prototypes. A full application with uploads, queues, a scheduler and a database is easier on a platform that runs long-lived containers."

It also documents Vercel's newer official path: Laravel on **FrankenPHP inside a container-backed function** (Dockerfile + Caddyfile + `vercel.json` container service), while noting the container filesystem is still not durable and queue workers/scheduler still need other services.

**Corroborating source — dev.to, "Where to host a Laravel app with a queue worker in 2026: Laravel Cloud vs Forge vs Railway vs Fly.io vs Render", Dec 2026 (checked 1 Dec 2026):**
https://dev.to/hpoyrazk/where-to-host-a-laravel-app-with-a-queue-worker-in-2026-laravel-cloud-vs-forge-vs-railway-vs-48nd

> "Vercel has no PHP runtime of its own: the community `vercel-php` runtime was archived on October 29, 2026, and Vercel now runs Laravel in a container. … Vercel stops background workers when a container scales down. Its Laravel guide says long-running queue workers and the scheduler 'assume the container stays active', and points to Vercel Cron and Vercel Queues instead."

**Older tutorial baseline (for contrast):** Caleb Porzio, "Easy, Free, Serverless Laravel With Vercel" (Oct 2020), https://calebporzio.com/easy-free-serverless-laravel-with-vercel — the post most tutorials descend from; it predates the archive and the Fluid-compute limits, so its "easy and free" framing no longer reflects 2026 reality.

---

## 5. Draft `vercel.json` sketch (vercel-php route — TEXT ONLY, do not create in repo)

```json
{
  "version": 2,
  "framework": null,
  "functions": {
    "api/index.php": {
      "runtime": "vercel-php@0.4.5",
      "maxDuration": 60,
      "memory": 1024
    }
  },
  "routes": [
    { "src": "/(.*)", "dest": "/api/index.php" }
  ],
  "env": {
    "APP_NAME": "Sunrise Schools",
    "APP_ENV": "production",
    "APP_DEBUG": "false",
    "APP_URL": "https://sunriseschools.vercel.app",
    "APP_CONFIG_CACHE": "/tmp/config.php",
    "APP_EVENTS_CACHE": "/tmp/events.php",
    "APP_PACKAGES_CACHE": "/tmp/packages.php",
    "APP_ROUTES_CACHE": "/tmp/routes.php",
    "APP_SERVICES_CACHE": "/tmp/services.php",
    "VIEW_COMPILED_PATH": "/tmp",
    "CACHE_DRIVER": "database",
    "SESSION_DRIVER": "database",
    "QUEUE_CONNECTION": "sync",
    "LOG_CHANNEL": "stderr",
    "FILESYSTEM_DISK": "s3",
    "DB_CONNECTION": "pgsql",
    "DB_HOST": "aws-0-<REGION>.pooler.supabase.com",
    "DB_PORT": "6543",
    "DB_DATABASE": "postgres",
    "DB_USERNAME": "postgres.<PROJECT-REF>",
    "DB_SSLMODE": "require"
  }
}
```

Notes on the sketch:
- `vercel-php@0.4.5` = PHP 8.0.x, the newest PHP Laravel 8 supports that is still offered (0.5.5 / PHP 8.1 is the alternative; both are EOL).
- `DB_PASSWORD` and `APP_KEY` are deliberately **absent** — they must be set in the Vercel dashboard, never in the file.
- `SESSION_DRIVER`/`CACHE_DRIVER` = `database` assumes the `sessions` and `cache` tables exist in Supabase (run migrations externally first).
- `QUEUE_CONNECTION=sync` is a stopgap, not a solution (see §2.6).
- `FILESYSTEM_DISK=s3` assumes a Supabase-Storage-backed `s3` disk is configured in `config/filesystems.php`.
- `maxDuration: 60` is the legacy Hobby ceiling; on Fluid compute Hobby allows up to 300 — verify the project's actual plan/limits in the dashboard before relying on either number.
- Companion files needed: `api/index.php` (forwarder), `api/php.ini` (optional overrides), `.vercelignore` (`/vendor`), plus the `PDO::ATTR_EMULATE_PREPARES` patch in `config/database.php` and a separate session-mode connection for migrations.

---

## 6. Session / Storage / Env / DB checklist

### Before any deploy
- [ ] `config/database.php`: add `'options' => [PDO::ATTR_EMULATE_PREPARES => true]` to the pooled `pgsql` connection; add a second `pgsql_session` connection (session pooler, port 5432) for migrations; add `'sslmode' => 'require'`.
- [ ] Boolean-binding workaround for emulated prepares (package or query casts) — test every boolean `where()` in the app.
- [ ] `SESSION_DRIVER=database` (or `cookie`); create `sessions` table via migration.
- [ ] `CACHE_DRIVER=database` (or Redis via Upstash); create `cache` table if using database cache.
- [ ] Uploads moved to Supabase Storage (S3-compatible disk); `FILESYSTEM_DISK=s3`; remove reliance on `storage:link` / `public/storage`.
- [ ] `LOG_CHANNEL=stderr`.
- [ ] `QUEUE_CONNECTION=sync` accepted as a limitation, or queue work moved off Vercel.
- [ ] Trusted proxies: `App\Http\Middleware\TrustProxies` — trust all proxies (`protected $proxies = '*'`) so `https` scheme / client IP are correct behind Vercel's edge.
- [ ] `APP_URL=https://sunriseschools.vercel.app`, `APP_ENV=production`, `APP_DEBUG=false`.
- [ ] `.vercelignore` contains `/vendor` (and `/node_modules`, `.env`).
- [ ] Confirm the deployed function bundle stays under the size limit (watch build output; a fat `vendor/` is the usual failure).

### Env vars to set in Vercel dashboard (Production scope)
`APP_KEY` (copy from existing `.env` — owner only), `DB_HOST`, `DB_PORT=6543`, `DB_DATABASE`, `DB_USERNAME=postgres.<PROJECT-REF>`, `DB_PASSWORD`, `DB_SSLMODE=require`, plus a second set for migrations (`DB_SESSION_HOST`, `DB_SESSION_PORT=5432`, same credentials), and Supabase Storage keys (`AWS_ACCESS_KEY_ID`, `AWS_SECRET_ACCESS_KEY`, `AWS_BUCKET`, `AWS_ENDPOINT`, `AWS_URL`, `AWS_DEFAULT_REGION`) if using the S3 disk.

### Migrations
- [ ] Run `php artisan migrate --force` **from a local machine or CI** using the **session-mode (5432)** connection string — never through the transaction pooler, never from a web request.
- [ ] Same for `db:seed` if needed.

---

## 7. Verdict

### Route A — `vercel-php` serverless: ❌ NOT VIABLE for production use

The pieces can be assembled — the runtime exists, the forwarder pattern is documented, and demo apps run. But for a **school-management system holding student data**, the stack fails on four independent grounds, any one of which is disqualifying:

1. **The runtime is archived and unmaintained** (29 Oct 2026). Its own README redirects new projects to Docker. There is no one to fix the next breakage.
2. **No supported PHP exists for Laravel 8.** Laravel 8 caps at PHP 8.1, and PHP 8.0/8.1 security support has ended (Nov 2023 / Dec 2025). The framework itself lost security fixes in Jan 2023. Deploying a student-data app on this is a security decision, not just a hosting decision.
3. **Serverless shape mismatch.** No durable disk (uploads must be re-architected), no workers, no per-minute scheduler on Hobby, 4.5 MB upload cap, bundle-size risk, multi-second cold starts.
4. **Supabase pooler friction is worst on Laravel 8.** No native pooled-connection support (that arrived in Laravel 13.17); the manual emulated-prepares fix introduces the boolean-binding bug and a two-connection setup.

**Use route A only for a throwaway demo/preview**, never as the production home of the school app.

### Route B — Vercel container (Docker + FrankenPHP): ⚠️ VIABLE BUT NOT RECOMMENDED AS FIRST CHOICE

This is Vercel's current official PHP path (Vercel docs: container images / "Run any Dockerfile on Vercel", https://vercel.com/blog/dockerfile-on-vercel). It removes the archived-runtime problem and lets you pick the exact PHP build. It does **not** remove: the non-durable container filesystem, the lack of a built-in always-on worker (needs a Vercel Daemon service), the scheduler-via-HTTP-endpoint pattern, usage-based billing (active CPU + memory + invocations), or the Laravel 8 / PHP 8.1 EOL problem. It is a legitimate fallback if the domain must be served by Vercel compute, but it is more expensive and more complex than hosting Laravel where Laravel is at home.

### Recommendation

**Do not deploy the Laravel 8 app on Vercel compute (routes A/B) for production. Use route C below.** In parallel, plan a Laravel/PHP upgrade (Laravel 11/12/13 + PHP 8.3/8.4) before the school app carries real student data — no host fixes the EOL problem.

---

## 8. Fallback: keep `sunriseschools.vercel.app`, host Laravel elsewhere (RECOMMENDED)

### Why a proxy is the only way to keep the exact domain

`sunriseschools.vercel.app` is a **Vercel-assigned subdomain**. It can only be served by a Vercel project — you cannot point it at another host with DNS (there is no DNS record you control for `*.vercel.app`). So the domain stays on a Vercel project, and that project **reverse-proxies** all traffic to the real Laravel host.

### How it works

1. **Laravel host:** deploy the Laravel 8 app normally on a Laravel-friendly host — Railway, Render, Fly.io, or Laravel Cloud (see costs below). It gets its own origin URL, e.g. `https://sunrise-sms-production.up.railway.app`. There it runs as a normal long-lived PHP process: writable disk (or mounted volume), real `queue:work` worker, real cron for `schedule:run`, migrations run at deploy time, no bundle limits, no cold starts.
2. **Vercel project:** keep the existing `sunriseschools.vercel.app` project (or a minimal one) with **only a `vercel.json`** — no app code. Every request is rewritten to the origin:
   ```json
   {
     "rewrites": [
       { "source": "/(.*)", "destination": "https://<laravel-origin-host>/$1" }
     ]
   }
   ```
   Vercel fetches the response from the Laravel host server-side and returns it under `sunriseschools.vercel.app`. The browser never sees the origin host. (Vercel rewrites to external destinations are a documented feature — see https://vercel.com/docs/projects/project-configuration#rewrites; live example pattern: https://posthog.com/docs/advanced/proxy/vercel.)
3. **Laravel config for proxied operation:**
   - `APP_URL=https://sunriseschools.vercel.app` (all generated URLs, redirects, and password-reset links must use the public domain).
   - Trust Vercel's proxy: `TrustProxies` middleware with `protected $proxies = '*'` (Laravel 8) so `request()->secure()` and client IPs are correct.
   - Session cookie domain: leave default (host-only) — the cookie is set on `sunriseschools.vercel.app`, which is what the browser sees, so sessions work unchanged.
   - If the app validates `Host`, allow the Vercel domain (it is the `Host` the origin receives — Vercel forwards the original host header by default).
4. **Static assets:** served through the proxy too (fine for a school admin app), or point asset URLs at the origin/CDN directly. Either way they are cacheable at Vercel's edge.

### Costs (approx., Dec 2026 — verify before committing)

| Host | Indicative cost | Notes |
|---|---|---|
| **Railway** (Hobby) | ~$5/mo + usage | One-click Laravel deploy, persistent volumes, built-in cron/worker services, Postgres available (but Supabase stays the DB). |
| **Render** (Web Service) | ~$7/mo | Free tier exists but sleeps; paid instance stays awake; background worker is a separate paid service. |
| **Fly.io** | ~$2–5/mo for a small VM | Full VM, persistent volume, `fly machines` for worker; most hands-on of the three. |
| **Laravel Cloud** (Starter) | $5/mo + usage, first month free | Laravel's own platform; managed queues, sleeps when idle, wakes in ~500 ms median (vendor figure). Best Laravel-native fit. |
| **Vercel** (proxy project) | Hobby $0 within limits | Proxied bytes count as Fast Data Transfer (Hobby: 100 GB/mo). A school admin panel is low-traffic; unlikely to exceed. Pro is $20/seat/mo if ever needed. |
| **Supabase** | Free tier likely sufficient to start | DB + Storage + pooler included; watch pool/connection limits under concurrent school use. |

Sources for host pricing/positioning: dev.to Dec 2026 comparison above; Vercel Hobby limits (https://dev.to/abhijais1/is-vercel-free-what-the-hobby-plan-covers-in-2026-2ke).

### Complications / trade-offs of the proxy

- **Extra hop = extra latency** (user → Vercel edge → Laravel host → Supabase). Usually 50–200 ms; acceptable for an admin panel, noticeable but tolerable.
- **Upload size:** proxied request bodies pass through Vercel — the 4.5 MB serverless body limit can apply to proxied POSTs on some paths. Mitigation: upload files **directly from the browser to Supabase Storage** (presigned URL) and send only metadata to Laravel. (This is good practice on any host.)
- **WebSockets / long-lived connections** (e.g. Reverb) do not proxy cleanly through Vercel rewrites. If the app needs realtime features, serve them from the origin host directly or drop them.
- **Streaming / SSE / very long responses** can be cut off by Vercel's proxy timeouts; keep admin responses short.
- **Two systems to monitor:** Vercel (edge/proxy) + the Laravel host. Failures can come from either side; keep the origin URL documented so a future operator can bypass the proxy for diagnosis.
- **Vercel usage billing:** all proxied traffic counts toward the Vercel project's bandwidth. Fine at school scale; re-check if the app ever serves large files publicly.
- **No Vercel preview deployments for the Laravel app** — previews come from the Laravel host's own preview URLs; the Vercel domain only ever shows production (or a chosen branch's origin if you re-point the rewrite).
- **SSL:** Vercel terminates TLS for `*.vercel.app` automatically; the origin should also be HTTPS (all listed hosts provide it). No certificate work needed on either side.

### If a custom domain is ever bought

Then the proxy becomes optional: point the custom domain's DNS at the Laravel host (or at Vercel, keeping the proxy). The `.vercel.app` address can stay as a redirect to the custom domain.

---

## 9. Exact production-swap steps (for later — NOT to be done now)

### Option C (recommended proxy) — swap checklist

**On the Laravel host (Railway / Render / Fly.io / Laravel Cloud):**
1. Create the project from the Laravel repo; set the PHP version to **8.0 or 8.1** (matching `composer.json`) — note both are EOL; record this as accepted risk / schedule upgrade.
2. Set env vars: `APP_KEY`, `APP_ENV=production`, `APP_DEBUG=false`, `APP_URL=https://sunriseschools.vercel.app`, `DB_CONNECTION=pgsql`, Supabase **session-mode** host/port (5432) for the app server (a long-running server does not need the transaction pooler — session mode supports prepared statements natively, avoiding the §3.3 mess entirely), `DB_SSLMODE=require`, `SESSION_DRIVER=database`, `CACHE_DRIVER=database`, `QUEUE_CONNECTION=database`, `LOG_CHANNEL=stderr` (or `stack`), Supabase Storage keys.
3. Add a worker service/process running `php artisan queue:work` and a cron entry `* * * * * php artisan schedule:run` (or the host's scheduler).
4. Deploy; run `php artisan migrate --force` as a deploy/release step; verify the app on its origin URL (login, one upload, one queued job).
5. Confirm `TrustProxies` trusts the Vercel edge.

**On Vercel (project currently serving the static site):**
6. In the Vercel dashboard, open the `sunriseschools` project → **Settings → General**: note the current framework preset / root directory (static site). Do **not** delete the project — the `sunriseschools.vercel.app` domain belongs to it.
7. Replace the connected repo/branch (or the project content) with a minimal repo containing only the proxy `vercel.json` (§8), **or** keep the static site's repo and add the rewrite there. Either way, the production deployment must contain the rewrite.
8. **Remove/ignore the old static build settings** (build command, output directory) — a proxy-only project needs no build.
9. **Env vars:** none needed on the Vercel side for the proxy itself (all app secrets live on the Laravel host).
10. Deploy and verify: `https://sunriseschools.vercel.app/` serves the Laravel app; login works; an upload works; a password-reset link points at the `.vercel.app` domain.
11. Keep the old static site's repo/deployment available for instant rollback (redeploy the previous production deployment from the Vercel dashboard if the proxy fails).

**DNS:** **None.** `sunriseschools.vercel.app` is Vercel-assigned; no DNS change is possible or needed. (If a custom domain is added later, add it in Vercel project → Settings → Domains and point its DNS at Vercel.)

### Option A/B (only if Vercel compute is insisted upon) — swap checklist
1. Connect the Laravel repo to the Vercel project (or replace the static repo); set Framework Preset to **Other**.
2. Add `api/index.php`, `vercel.json` (§5), `.vercelignore` to the repo.
3. Set all env vars from §6 in the dashboard (Production scope); `APP_KEY` copied by the owner from the current `.env`.
4. Run migrations **externally** against the session-mode pooler before the first deploy.
5. Deploy; verify login, upload (to Supabase Storage), a queued job, and a scheduled task; watch Runtime Logs for `/tmp` / read-only-FS errors.
6. Rollback = redeploy the previous static production deployment from the dashboard.

---

## 10. Sources

1. vercel-community/php repo + README — https://github.com/vercel-community/php (archived; version table; extension list; Docker recommendation)
2. RunxBuild, "Vercel Laravel: Running Laravel on Vercel, and Where It Breaks" (30 Sep 2026) — https://www.runxbuild.com/blog/vercel-laravel/
3. dev.to, "Where to host a Laravel app with a queue worker in 2026" (Dec 2026; archive date of vercel-php; Laravel Cloud pricing) — https://dev.to/hpoyrazk/where-to-host-a-laravel-app-with-a-queue-worker-in-2026-laravel-cloud-vs-forge-vs-railway-vs-48nd
4. Vercel, "Run any Dockerfile on Vercel" — https://vercel.com/blog/dockerfile-on-vercel
5. Vercel docs, container images / project configuration (rewrites) — https://vercel.com/docs/projects/project-configuration#rewrites
6. Supabase docs, "Connect to your database" — https://supabase.com/docs/guides/database/connecting-to-postgres
7. dev.to, "Laravel PostgreSQL Connection Pooling: Native PgBouncer Support Is Here" (Laravel 13.17 `pooled` flag; emulated-prepares boolean bug) — https://dev.to/hafiz619/laravel-postgresql-connection-pooling-native-pgbouncer-support-is-here-4ig7
8. Supabase pooler gotchas reference — https://github.com/dicklesworthstone/agent_flywheel_clawdbot_skills_and_integrations/blob/HEAD/skills/supabase/references/POOLER-GOTCHAS.md
9. Laravel 8 release notes / support policy — https://laravel.com/php/docs/8.x/releases
10. Laravel/PHP EOL matrix — https://webmavens.com/laravel/version-upgrade-checklist ; https://isolution.org/blog/laravel-version-support-dates
11. Medium, "Deploy Heavy Laravel Apps on Vercel for Free — Bypassing the 250MB Limit" (2026; bundle-size failure + cold starts) — https://medium.com/@epafroditus.kristian/deploy-heavy-laravel-apps-on-vercel-for-free-bypassing-the-250mb-limit-cea31590b774
12. Caleb Porzio, "Easy, Free, Serverless Laravel With Vercel" (Oct 2020; origin of the pattern) — https://calebporzio.com/easy-free-serverless-laravel-with-vercel
13. Vercel Hobby limits / Cron limits (2026) — https://dev.to/abhijais1/is-vercel-free-what-the-hobby-plan-covers-in-2026-2ke ; https://runhooks.app/blog/vercel-hobby-cron-job-limits-explained/
14. Vercel reverse-proxy pattern example — https://posthog.com/docs/advanced/proxy/vercel
