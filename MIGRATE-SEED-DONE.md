# Sunrise lav_sms — Migrate + Seed VERIFIED (verify-only)

Date: 2026-12-05 ~02:25 PKT. Project: sunrise-school-system (kzsbqbwazizzsqyewqvq).
Working copy: `~/workspace/sunrise-lav-sms/`.

## Scope note — NO migrate/seed run by this agent

Per parent scope change, this agent ran **NO** `php artisan migrate` and **NO**
`php artisan db:seed` in any form. The verify agent (69bb8553) had already
applied all 29 migrations + full seed data to Supabase via the Management API
query endpoint before the handover arrived (see `SETUP-READY.md` disclosure).
This file records an **independent re-verification** of that state by the
seed-data agent, via the Supabase Management API query endpoint
(`POST /v1/projects/kzsbqbwazizzsqyewqvq/database/query`).

**Result: ALL CHECKS PASS. No blockers. Security + QA agents may proceed.**

## 1. Migrate path used (by verify agent, before handover)

- Direct Postgres TCP from this VM to Supabase is BLOCKED by the egress proxy
  (confirmed in `SETUP-READY.md`: SSL negotiation failure on port 5432).
- Migrations were therefore applied via the Management API query endpoint:
  DDL in migration order + 29 rows inserted into `migrations` manually.
- Seed data was applied the same way (377 INSERTs from a local `pg_dump`;
  70 "duplicate key" reports were re-applied rows from partial batches, not
  missing rows — final counts verified identical to local, and re-verified
  independently below).

## 2. Old ERP tables — baseline vs post-migrate (IDENTICAL)

Baseline source: `DB-BASELINE.md` (captured 2026-12-05 ~02:05 PKT).
Re-verified 2026-12-05 ~02:22 PKT. Total 143 rows in both cases.

| table | baseline | now | match |
|---|---|---|---|
| admissions | 5 | 5 | ✓ |
| attendance | 27 | 27 | ✓ |
| certificate_requests | 0 | 0 | ✓ |
| classes | 12 | 12 | ✓ |
| fees | 27 | 27 | ✓ |
| notices | 4 | 4 | ✓ |
| results | 18 | 18 | ✓ |
| school_settings | 1 | 1 | ✓ |
| students | 27 | 27 | ✓ |
| teachers | 22 | 22 | ✓ |

All 10 old tables untouched — counts identical to baseline.

## 3. New Laravel tables — 31 present (30 + `migrations`)

`blood_groups`, `book_requests`, `books`, `class_types`, `dorms`,
`exam_records`, `exams`, `grades`, `lgas`, `marks`, `migrations`,
`my_classes`, `nationalities`, `password_resets`, `payment_records`,
`payments`, `pins`, `promotions`, `receipts`, `sections`, `settings`,
`skills`, `staff_records`, `states`, `student_records`, `subjects`,
`time_slots`, `time_table_records`, `time_tables`, `user_types`, `users`.

`migrations` table: **29 rows** — all 29 migration names present, matching the
29 files under `database/migrations/` (2013_09_20 through 2019_09_26).

## 4. Seed verification (re-checked 2026-12-05 ~02:22–02:25 PKT)

| check | expected | actual | result |
|---|---|---|---|
| users | exactly 1 | 1 | ✓ |
| users row | Nouman Asif / nodrits@gmail.com / super_admin / username `nouman` | matches exactly | ✓ |
| demo accounts (cj@cj.com, admin@admin.com, teacher@teacher.com, parent@parent.com, accountant@accountant.com) | 0 | 0 | ✓ |
| settings rows | 17 | 17 | ✓ |
| settings `system_name` | Sunrise School System | Sunrise School System | ✓ |
| settings `address` | I-14, Islamabad | I-14, Islamabad | ✓ |
| settings `phone` | +92 312 5913027 | +92 312 5913027 | ✓ |
| settings `current_session` | 2026-2027 | 2026-2027 | ✓ |
| settings fees (N/P/M/S) | 3000 / 3500 / 4000 / 5000 PKR | 3000 / 3500 / 4000 / 5000 | ✓ |
| my_classes | 12 (Nursery, KG, Class 1–10) | 12, names verified in order | ✓ |
| sections | 12, all 'A' | 12, distinct name = 'A' only | ✓ |
| subjects | 72 (6 × 12) | 72 | ✓ |
| states | 7 Pakistani provinces/territories | 7, names verified (Punjab, Sindh, Khyber Pakhtunkhwa, Balochistan, Gilgit-Baltistan, Azad Jammu & Kashmir, Islamabad Capital Territory) | ✓ |
| lgas (districts) | 24 | 24 | ✓ |
| student_records | 0 | 0 | ✓ |
| nationalities / blood_groups / grades / class_types / user_types / dorms / skills | 193 / 8 / 6 / 4 / 5 / 2 / 14 | 193 / 8 / 6 / 4 / 5 / 2 / 14 | ✓ |

Seeder validation (this agent, before scope change): `php -l` over all 46
files under `database/seeders/` + `database/migrations/` — **0 failures**.
Logic reviewed and confirmed: SettingsTableSeeder (Sunrise/PKR/session
2026-2027), UsersTableSeeder (ONLY the Super Admin, random bcrypt password,
no demo accounts), States (7), Lgas (24 districts, parallel arrays verified
equal length), MyClasses (12), Sections (12 × 'A'), Subjects (6 × 12 = 72,
assigned to super_admin id 1 as placeholder teacher), StudentRecords (seeds
zero rows by design). No demo emails exist anywhere under `database/`.

## 5. `.env` DB_HOST finding (report only — `.env` NOT changed)

- `~/workspace/sunrise-lav-sms/.env`: `DB_CONNECTION=pgsql`,
  `DB_HOST=db.kzsbqbwazizzsqyewqvq.supabase.co` (DIRECT host), `DB_PORT=5432`,
  `DB_DATABASE=postgres`, `DB_USERNAME=postgres`, `DB_SSLMODE=require`.
- Confirmed: the ERP `~/workspace/sunrise-school-erp/.env` also holds the
  DIRECT host (`SUPABASE_DB_HOST=db.kzsbqbwazizzsqyewqvq.supabase.co`,
  `SUPABASE_DB_USER=postgres`) — **no pooler hostname anywhere in either file**.
- **Render recommendation:** Render env vars should use the session-mode
  pooler host (`aws-0-ap-south-1.pooler.supabase.com`) with username
  `postgres.<project-ref>`, since Render outbound is IPv4 and the direct host
  is IPv6-only. This agent did NOT change `.env`; the deploy agent should set
  the pooler host/username in Render's env vars (and in `.env` only if/when
  the parent approves).

## 6. Errors / caveats during verification

- The Management API query endpoint is flaky as documented: one `SELECT`
  (users detail) failed 5 consecutive attempts (`Remote end closed connection`
  / HTTP 404) and then succeeded on a fresh retry with the expected row.
  All counts above were obtained from successful responses; no result was
  inferred from a failed call.
- No migrate/seed was re-run, so no duplicate-key or "already exists" noise
  was produced by this agent.
- Principal password on Supabase is set but UNKNOWN/unrecorded (verify agent
  disclosure) — security agent must set a fresh known password at swap time.
  This agent did not set, read, or record any password.
- Test data from the verify agent's local boot test (teacher/student/parent
  test accounts, exam, marks, payments) exists ONLY in the local Postgres
  (`sunrise_local`), NOT on Supabase — confirmed by the users count of 1.

## 7. Blockers

**None.** Old-table counts identical, all 31 new tables present, migrations
29/29, seed counts exact, no demo accounts, no errors requiring action.

No secrets are printed in this file.
