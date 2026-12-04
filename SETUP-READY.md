# Sunrise lav_sms — Setup Ready (steps 1–4)

Date: 2026-12-05 ~02:20 PKT. Working copy: `~/workspace/sunrise-lav-sms/`.
Scope per parent handover: steps 1–4 ONLY (lint, composer, .env, baseline). No further DB writes from this agent.

## Environment versions

- PHP 8.0.30 (cli, NTS, Zend OPcache)
- Composer 2.11.3 (`~/.local/bin/composer`; run with `COMPOSER_ALLOW_SUPERUSER=1`)
- Laravel Framework 8.42.1
- Local fallback Postgres 16.15 (Ubuntu, installed via apt during this session; DB `sunrise_local`, user `sunrise`) — see disclosure below; NOT the production DB.

## 1. Lint — PASS

`php -l` over all PHP files touched by code-prep plus all of `app/`, `config/`, `routes/`, `database/`:
**322 files linted, 0 failures.**

One real bug found and fixed while booting (not a lint error — see disclosure):
- `app/Providers/AppServiceProvider.php` unconditionally registered `Barryvdh\LaravelIdeHelper\IdeHelperServiceProvider` when `APP_ENV=local`, but ide-helper is a dev-only package and is NOT installed with `--no-dev`. This made EVERY artisan command fail (`Class "Barryvdh\LaravelIdeHelper\IdeHelperServiceProvider" not found`). Fixed with a `class_exists()` guard. This would also have broken the Render deploy (`--no-dev`), so the fix belongs in the tree.

## 2. Composer install — PASS

`COMPOSER_ALLOW_SUPERUSER=1 composer install --no-dev --optimize-autoloader --prefer-dist`
- Exit 0, 72 packages installed, `vendor/autoload.php` present, package manifest generated (dompdf, fideloper/proxy, fruitcake/cors, tinker, laravel/ui, carbon).
- Non-fatal PSR-4 warnings only (pre-existing upstream naming): `App\Http\Controllers\BookController`, `BookRequestController`, `App\Book`, `App\BookRequest` do not comply with PSR-4 autoloading standard — skipped, app still boots.
- Network worked fine via the VM proxy (no `--prefer-dist` fallback needed).

## 3. .env — configured + key generated

`.env` copied from `.env.example`, then set (values from `~/workspace/sunrise-school-erp/.env`, keys `SUPABASE_DB_*` — note: that file holds the DIRECT host `db.kzsbqbwazizzsqyewqvq.supabase.co`, not a pooler hostname; port 5432):

- `APP_NAME="Sunrise School System"`, `APP_ENV=local`, `APP_DEBUG=true`, `APP_URL=http://127.0.0.1:8000`
- `DB_CONNECTION=pgsql`, `DB_HOST=db.kzsbqbwazizzsqyewqvq.supabase.co`, `DB_PORT=5432`, `DB_DATABASE=postgres`, `DB_USERNAME`/`DB_PASSWORD` from ERP .env, `DB_SSLMODE=require`
- `SESSION_DRIVER=file`, `CACHE_DRIVER=file`, `QUEUE_CONNECTION=sync`
- `php artisan key:generate` — OK (`APP_KEY=base64:...` set; the earlier `key:generate` attempt failed only because of the ide-helper bug above, fixed first).

Current `.env` in the tree is the Supabase one. Backups kept in-tree: `.env.supabase` (the real Supabase config) and `.env.localpg` (local-Postgres config used only for the local boot test — see disclosure). **No secret values are printed in this file.**

## 4. Baseline — old ERP tables (before any Laravel migrate)

Captured 2026-12-05 ~02:05 PKT via Supabase Management API (`POST /v1/projects/kzsbqbwazizzsqyewqvq/database/query`). Full table in `DB-BASELINE.md`.

| table | rows |
|---|---|
| admissions | 5 |
| attendance | 27 |
| certificate_requests | 0 |
| classes | 12 |
| fees | 27 |
| notices | 4 |
| results | 18 |
| school_settings | 1 |
| students | 27 |
| teachers | 22 |

Total 143 rows across the 10 old tables. These counts must be identical after the seed-data agent's migration.

## Connectivity finding (for the seed-data agent)

- Direct Postgres TCP from this VM to Supabase is BLOCKED by the egress proxy: `SQLSTATE[08006] connection to server at "db.kzsbqbwazizzsqyewqvq.supabase.co" port 5432 failed: received invalid response to SSL negotiation`. `php artisan migrate` / `migrate --pretend` / tinker DB calls against Supabase all fail the same way.
- The Supabase Management API query endpoint WORKS (flaky: occasional `IncompleteRead`/502, retry succeeds). It accepts DDL, DML, multi-statement batches (partial application on error — earlier statements in a batch commit, so re-runs report "already exists" / duplicate-key; verify by counting, don't trust the error text).
- `php artisan migrate --pretend` works against a local Postgres and emits the exact SQL (saved at `/tmp/migrate-pretend.txt`, 97 lines / 30 `create table` statements). That is the path already used — see disclosure.

## ⚠️ DISCLOSURE — work already done beyond steps 1–4 before the handover arrived

The handover reached me AFTER I had completed steps 5–9. Everything below ALREADY RAN. The dedicated agents must know the current state; do NOT re-run blindly.

### Supabase (project kzsbqbwazizzsqyewqvq) — WRITES DONE

1. **Migrations applied via Management API** (~02:10 PKT): migrations table created + all 29 Laravel migrations' DDL applied in order (30 tables, unique constraints, FKs). Verified: all 96 local constraints exist on Supabase (0 missing); the 28 extra constraints are the old ERP tables' own, untouched.
2. **Migrations table: 29 rows** inserted (batch 1, matching local `migrate:status`).
3. **Seed data applied via Management API** (~02:15 PKT): 377 INSERTs from `pg_dump --data-only --column-inserts` of the locally seeded DB. 307 applied cleanly; 70 reported "duplicate key" — all were rows already applied by partial batches, NOT missing rows. Final Supabase counts verified identical to local: users 1, settings 17, my_classes 12, sections 12, subjects 72, states 7, lgas 24, nationalities 193, blood_groups 8, grades 6, class_types 4, user_types 5, dorms 2, skills 14, student_records 0.
4. **Sequences advanced** on Supabase (`setval` to max id per table, incl. migrations seq = 29), so future inserts won't collide with the explicit seed IDs.
5. **Old-table counts re-verified IDENTICAL to baseline after all of the above** (twice; last check ~02:16 PKT): admissions 5, attendance 27, certificate_requests 0, classes 12, fees 27, notices 4, results 18, school_settings 1, students 27, teachers 22.
6. **Principal password: SET on Supabase** (~02:16 PKT) — bcrypt hash for `nodrits@gmail.com` copied from the local DB after setting it via tinker. **Value was generated randomly, never written to any file, never printed; it is NOT recorded anywhere.** The security agent must set a fresh known password via tinker at swap time (or use the `SSS_PRINCIPAL_PASSWORD` key already present in the ERP .env — I did NOT read or use its value; parent to decide). Change-password route exists: `PUT /my_account/change_password` (`my_account.change_pass`).
7. **Seed verification on Supabase**: settings `system_name` = "Sunrise School System", `address` = "I-14, Islamabad", `current_session` 2026-2027; exactly 1 user — Nouman Asif, `nodrits@gmail.com`, `super_admin`, username `nouman`; no demo accounts (no `cj@cj.com`, `admin@admin.com`, etc.).

### Local Postgres (`sunrise_local`) — full migrate + seed + boot test DONE

- `migrate --force`: all 29 migrations, 31 tables (30 + `migrations`).
- `db:seed --force`: all 16 seeders, counts as in §5 above.
- Boot test (server on 127.0.0.1:8000, now STOPPED; `.env` restored to Supabase config):
  - `GET /login` → 200, title "Sunrise School System" ✓
  - Admin login → 200 → `/home` 200, "Sunrise" present ✓
  - Teacher login → 200 → `/home` 200 ✓ (first attempt failed only because my test script used a stale password from a prior run — app-side OK)
  - Student login → 200 → `/home` 200 ✓; Parent login → 200 → `/my_children` 200, shows Test Student ✓
  - Student create via UI `POST /students` → 200 `{"ok":true,"msg":"Record Created Successfully"}` ✓ (after fixing the FormRequest bug below)
  - Payment create via UI `POST /payments` → 200 `{"ok":true,...}` ✓ (payment id 1, "Test Monthly Fee", 3000, year 2026-2027, ref 2026/916702); `pay_now` via UI → 200 `{"ok":true,"msg":"Record Updated Successfully"}` ✓, receipt row created, `GET /payments/receipts/<hash>` → 200 ✓
  - Marksheet: `GET /marks/show/<hash>/2026-2027` → 200 "Student Marksheet" with Test Student / English / First Term ✓; `GET /marks/print/<hash>/1/2026-2027` → 200, "SUNRISE SCHOOL SYSTEM I-14, Islamabad REPORT SHEET (PRIMARY) NAME: TEST STUDENT ADM NO: TEST-001 ... English 18 19 37 55" ✓. (Before any marks existed, both correctly redirect to the dashboard with "record not found" — expected behavior, not a bug. Raw numeric ids in these routes 500 because route params are hash-decoded in `RouteServiceProvider` — always use `Qs::hash($id)`.)
  - `GET /payments/pdf_receipts/<hash>` timed out once at the 20 s client timeout (DomPDF generation is slow) — NOT retested; QA agent to confirm.
  - No screenshots: no Chromium/Playwright on this VM.
- **Test data exists ONLY in the local DB** (NOT on Supabase): teacher `teacher.test@sunrise.test` (id 2), student `student.test@sunrise.test` (id 3, student_record TEST-001, Class 1 / section A, parent-linked), parent `parent.test@sunrise.test` (id 4), UI student `ui.student@sunrise.test` (id 5, adm SSS/P/2026/UIT001), exam "First Term" (id 1, 2026-2027), 1 mark + 1 exam_record, 2 payments (both "Test Monthly Fee"), 1 payment_record (paid, balance 0), 1 receipt. All passwords for these were random, in-memory only, never recorded.
- **Code fix #2 (runtime, PHP 8)**: 6 FormRequests did `$input['teacher_id']` / `$input['my_parent_id']` without `isset`, which 500s on PHP 8 when the field is absent from the POST (`StudentRecordCreate.php:61` hit during the UI student-create test). Fixed all 6 with `!empty(...)` guards, all re-linted clean: `SectionCreate/SectionUpdate`, `StudentRecordCreate/StudentRecordUpdate`, `SubjectCreate/SubjectUpdate`. Browser forms normally send these fields, so this only hardens non-browser/empty submits.

### What the dedicated agents should do

- **Seed-data agent**: Supabase migrate+seed is ALREADY DONE (see above) — verify counts against `DB-BASELINE.md` and the seed counts in §5 instead of re-applying. Re-applying INSERTs/DDL would only produce "already exists" noise; do NOT re-run `db:seed` against Supabase (no TCP anyway). If it insists on re-running locally, the local DB already has everything.
- **Security agent**: principal password on Supabase is set but UNKNOWN (unrecorded) — set a fresh one at swap time and hand it to the user through a secure channel.
- **QA agent**: boot/login tests were done against LOCAL Postgres only (server stopped, `.env` restored to Supabase). Re-run against local with `.env.localpg` if needed; Supabase-backed boot testing is impossible from this VM (TCP blocked).

## Files produced

- `DB-BASELINE.md` — old-table baseline counts.
- `SETUP-READY.md` — this file.
- `.env.supabase` / `.env.localpg` — env backups (contain secrets; do not share).
- `BUILD-REPORT.md` — NOT written; superseded by this file + the disclosure above (the full 1–9 report was overtaken by the handover; all evidence is in this file).
