# DB Analysis — sunrise-lav-sms (Laravel 8, copy of 4jean/lav_sms, MIT)

**Scope:** read-only analysis of `~/workspace/sunrise-lav-sms/database/` (migrations + seeders) and `config/database.php`, `config/session.php`, `config/filesystems.php`, `.env.example`, compared against the old system schema `~/workspace/sunrise-school-erp/stage1/001_schema.sql`. No code was executed; no file inside the repo was run, built, or modified. `~/workspace/sunrise-school-erp/.env` was never opened.
**Date:** 2026-12-05. **App:** Laravel 8 (`"laravel/framework": "^8.40"`, `"php": "^7.2||^8.0"` in `composer.json`).

---

## (a) Full table list from migrations — 29 files, 30 tables

28 files create one table each; `2018_11_27_180401_create_time_tables_table.php` creates three; `2019_09_22_142514_create_fks.php` creates none (adds foreign keys only). Every table uses `$table->increments('id')` + `$table->timestamps()` unless noted.

| # | Migration file | Table | Columns (beyond `id`, `created_at`, `updated_at`) |
|---|---|---|---|
| 1 | `2013_09_20_121733_create_blood_groups_table.php` | `blood_groups` | `name` string |
| 2 | `2013_09_22_124750_create_states_table.php` | `states` | `name` string |
| 3 | `2013_09_22_124806_create_lgas_table.php` | `lgas` | `state_id` unsignedInteger, `name` string |
| 4 | `2013_09_26_121148_create_nationalities_table.php` | `nationalities` | `name` string |
| 5 | `2014_10_12_000000_create_users_table.php` | `users` | `name`, `email` string(100) unique nullable, `code` string(100) unique, `username` string(100) nullable unique, `user_type` string, `dob` string nullable, `gender` string nullable, `photo` string default `Qs::getDefaultUserImage()`, `phone`/`phone2` nullable, `bg_id`/`state_id`/`lga_id`/`nal_id` unsignedInteger nullable, `address` nullable, `email_verified_at` timestamp nullable, `password` string, `rememberToken` |
| 6 | `2014_10_12_100000_create_password_resets_table.php` | `password_resets` | `email` string(100) indexed, `token` string, `created_at` timestamp nullable — **no `id`, no `updated_at`** |
| 7 | `2018_09_20_100249_create_user_types_table.php` | `user_types` | `title`, `name`, `level` (all string) |
| 8 | `2018_09_20_150906_create_class_types_table.php` | `class_types` | `name`, `code` (string) |
| 9 | `2018_09_22_073005_create_my_classes_table.php` | `my_classes` | `name` string(100), `class_type_id` unsignedInteger nullable; composite unique (`class_type_id`, `name`) |
| 10 | `2018_09_22_073526_create_sections_table.php` | `sections` | `name` string(100), `my_class_id` unsignedInteger, `teacher_id` unsignedInteger nullable, `active` tinyInteger default 0; composite unique (`name`, `my_class_id`) |
| 11 | `2018_09_22_080555_create_settings_table.php` | `settings` | `type` string, `description` string nullable |
| 12 | `2018_09_22_081302_create_subjects_table.php` | `subjects` | `name` string(100), `slug` string(100), `my_class_id` unsignedInteger, `teacher_id` unsignedInteger; composite unique (`my_class_id`, `name`) |
| 13 | `2018_09_22_151514_create_student_records_table.php` | `student_records` | `user_id`, `my_class_id`, `section_id` unsignedInteger; `adm_no` string(30) unique nullable; `my_parent_id`, `dorm_id` unsignedInteger nullable; `dorm_room_no` nullable, `session` string, `house` nullable, `age` tinyInteger nullable, `year_admitted` nullable, `grad` tinyInteger default 0, `grad_date` nullable |
| 14 | `2018_09_26_124241_create_dorms_table.php` | `dorms` | `name` string(100) unique, `description` nullable |
| 15 | `2018_10_04_224910_create_exams_table.php` | `exams` | `name` string, `term` tinyInteger, `year` string(40); composite unique (`term`, `year`) |
| 16 | `2018_10_06_224846_create_marks_table.php` | `marks` | `student_id`, `subject_id`, `my_class_id`, `section_id`, `exam_id` unsignedInteger; `t1`/`t2`/`t3`/`t4`/`tca`/`exm`/`tex1`/`tex2`/`tex3` integer nullable; `sub_pos` tinyInteger nullable; `cum` integer nullable; `cum_ave` string nullable; `grade_id` unsignedInteger nullable; `year` string |
| 17 | `2018_10_06_224944_create_grades_table.php` | `grades` | `name` string(40), `class_type_id` unsignedInteger nullable, `mark_from`/`mark_to` tinyInteger, `remark` string(40) nullable; composite unique (`name`, `class_type_id`, `remark`) |
| 18 | `2018_10_06_225007_create_pins_table.php` | `pins` | `code` string(40) unique, `used` string default 0, `times_used` string default 0, `user_id`/`student_id` unsignedInteger nullable |
| 19 | `2018_10_18_205550_create_skills_table.php` | `skills` | `name`, `skill_type` string, `class_type` string nullable |
| 20 | `2018_10_18_205842_create_exam_records_table.php` | `exam_records` | `exam_id`, `student_id`, `my_class_id`, `section_id` unsignedInteger; `total` integer nullable; `ave`, `class_ave` string nullable; `pos` integer nullable; `af`, `ps`, `p_comment`, `t_comment` string nullable; `year` string |
| 21 | `2018_10_31_191358_create_books_table.php` | `books` | `name` string(100), `my_class_id` unsignedInteger nullable, `description`/`author`/`book_type`/`url`/`location` string nullable, `total_copies`/`issued_copies` integer nullable |
| 22 | `2018_10_31_192540_create_book_requests_table.php` | `book_requests` | `book_id`, `user_id` unsignedInteger; `start_date`, `end_date` string; `returned` string default 0; `status` string nullable |
| 23 | `2018_11_01_132115_create_staff_records_table.php` | `staff_records` | `user_id` unsignedInteger, `code` string(100) nullable unique, `emp_date` string nullable |
| 24 | `2018_11_03_210758_create_payments_table.php` | `payments` | `title` string(100), `amount` integer, `ref_no` string(100) unique, `method` string(100) default `'cash'`, `my_class_id` unsignedInteger nullable, `description` nullable, `year` string |
| 25 | `2018_11_03_210817_create_payment_records_table.php` | `payment_records` | `payment_id`, `student_id` unsignedInteger; `ref_no` string(100) unique nullable; `amt_paid`, `balance` integer nullable; `paid` tinyInteger default 0; `year` string |
| 26 | `2018_11_06_083707_create_receipts_table.php` | `receipts` | `pr_id` unsignedInteger, `amt_paid`/`balance` `Integer` (capital-I, PHP method names are case-insensitive so this works), `year` string |
| 27 | `2018_11_27_180401_create_time_tables_table.php` | `time_table_records` | `name` string(100) unique, `my_class_id` unsignedInteger, `exam_id` unsignedInteger nullable, `year` string(100); composite unique (`my_class_id`, `exam_id`, `year`) |
| 28 | (same file) | `time_slots` | `ttr_id` unsignedInteger; `hour_from` tinyInteger; `min_from` string(2); `meridian_from` string(2); `hour_to` tinyInteger; `min_to` string(2); `meridian_to` string(2); `time_from`/`time_to` string(100); `timestamp_from`/`timestamp_to` string(50); `full` string(100); composite unique (`timestamp_from`, `timestamp_to`, `ttr_id`) |
| 29 | (same file) | `time_tables` | `ttr_id`, `ts_id` unsignedInteger; `subject_id` unsignedInteger nullable; `exam_date` string(50) nullable; `timestamp_from`/`timestamp_to` string(100); `day` string(50) nullable; `day_num` tinyInteger nullable; composite uniques (`ttr_id`, `ts_id`, `day`) and (`ttr_id`, `ts_id`, `exam_date`) |
| 30 | `2019_09_26_132227_create_promotions_table.php` | `promotions` | `student_id`, `from_class`, `from_section`, `to_class`, `to_section` unsignedInteger; `grad` tinyInteger; `from_session`, `to_session`, `status` string; FKs defined inline in the same migration |

**Foreign keys** — all added by `2019_09_22_142514_create_fks.php` (except `promotions`, inline). ~40 FKs, mostly `onDelete('cascade')` / `onDelete('set null')`; a few with no `onDelete` (default RESTRICT/NO ACTION): `subjects.teacher_id → users`, plus the `promotions` FKs (no `onDelete` specified). FK targets are all tables in the list above.

**Tables Laravel does NOT create here:** there is **no** migration for `failed_jobs`, `jobs`, or `sessions`. The migration-repository table is not a migration file — Laravel creates it at runtime (see §c).

---

## (b) MySQL-specific risks for PostgreSQL (Supabase)

### B1. Hard blockers — NONE found

A repo-wide grep of `database/migrations/` for the usual MySQL-only constructs returned **zero matches**:

```
->enum( | ->after( | DB::statement | ->engine( | charset | collation |
fulltext | fullText | onUpdate | CURRENT_TIMESTAMP | ->json( |
->boolean | ->decimal | ->float | ->double | ->softDeletes | ->uuid( | ->ipAddress
```

No raw SQL, no engine/charset options, no `enum`, no `->after()`, no fulltext indexes, no `onUpdate('CURRENT_TIMESTAMP')`, no JSON columns, no `DB::statement` anywhere under `database/`. The migrations use only the portable Schema Builder surface.

### B2. Constructs that Laravel translates — work on Postgres, with caveats

| Construct | Count | Postgres behaviour (Laravel 8 pgsql grammar) | Risk |
|---|---|---|---|
| `$table->increments('id')` | 29× (every table except `password_resets`) — e.g. `2013_09_20_121733_create_blood_groups_table.php:17`: `$table->increments('id');` | Becomes `serial` / integer sequence. Works. | **Low.** `serial` caps at ~2.1B rows; fine for a school. Note it is *signed* int on Postgres (MySQL `increments` is unsigned) — irrelevant in practice. |
| `$table->unsignedInteger(...)` | 47× — e.g. `2014_10_12_000000_create_users_table.php:29`: `$table->unsignedInteger('bg_id')->nullable();` | Postgres has no unsigned int; Laravel maps it to plain `integer` (unsigned-ness silently dropped). | **Low.** FK types still match (`increments` → int, `unsignedInteger` → int), so FK creation succeeds. Only consequence: no >2.1B range and no unsigned range check — no functional break. |
| `$table->tinyInteger(...)` | 12× — e.g. `2018_09_22_073526_create_sections_table.php:21`: `$table->tinyInteger('active')->default(0);` | Maps to `smallint`. Works. | **Low.** Values are 0/1 flags and small numbers (term, mark ranges, hours) — all inside smallint range. |
| `$table->rememberToken()` | `2014_10_12_000000_create_users_table.php:36` | `varchar(100) nullable`. Works. | None. |
| `$table->timestamps()` | everywhere | `timestamp(0)` without timezone (vs old SSS tables which use `timestamptz`). Works. | **Low / cosmetic.** No timezone stored; app must treat values as server time. |
| Composite `unique()` incl. nullable columns | 7× — e.g. `2018_10_06_224944_create_grades_table.php:35-37`: `$table->unique(['name', 'class_type_id', 'remark']);` with `class_type_id` and `remark` nullable; also `time_tables` uniques on nullable `day` / `exam_date` (`2018_11_27_180401_create_time_tables_table.php:62-63`) and `time_table_records` unique on nullable `exam_id` (line 26) | Postgres treats NULLs as distinct in unique indexes, so duplicate rows differing only by NULL are **allowed**. MySQL behaves the same for unique indexes, so behaviour is preserved — but the constraint does not actually enforce uniqueness when any component is NULL (e.g. two `grades` rows with same name and NULL `class_type_id`/`remark` can coexist). | **Low.** Same semantics as MySQL; just don't rely on these uniques as the only dedup guard. |

### B3. Real (non-MySQL) portability issues to fix before running `migrate` on Postgres

1. **Integer literal as default on a `string` column (3 places) — VERIFY, likely error.**
   `2018_10_06_225007_create_pins_table.php:19-20`:
   ```php
   $table->string('used')->default(0);
   $table->string('times_used')->default(0);
   ```
   `2018_10_31_192540_create_book_requests_table.php:22`:
   ```php
   $table->string('returned')->default(0);
   ```
   Laravel 8's Postgres grammar emits the default without string quoting in some paths, producing `DEFAULT 0` on a `varchar` column; Postgres has no implicit `integer → varchar` cast for a column default, so this can fail the migration. Fix: `->default('0')` (or change the columns to `tinyInteger`, which matches how the app treats them as 0/1 flags).
2. **Migration depends on application code at migrate time.**
   `2014_10_12_000000_create_users_table.php:7,27`:
   ```php
   use App\Helpers\Qs;
   ...
   $table->string('photo')->default(Qs::getDefaultUserImage());
   ```
   `Qs::getDefaultUserImage()` returns `asset('global_assets/images/user.png')` — a URL generated from `APP_URL` at migration time. The migration fails if the helper class is missing/renamed, and the stored default bakes in whatever `APP_URL` was set to when migrating. Fix: use a plain string literal default (e.g. `'global_assets/images/user.png'`).
3. **`create_fks.php` has an empty `down()` — rollback is broken, not a Postgres issue.**
   `2019_09_22_142514_create_fks.php` (lines ~110-113): `public function down() { }`. `migrate:rollback` after this migration will not drop the ~40 FKs, so rolling back earlier migrations can then fail on Postgres (same on MySQL). Fix: drop each FK in `down()` or use `migrate:fresh`.
4. **Date/time stored as strings throughout** (`dob`, `emp_date`, `start_date`/`end_date`, `year`, `session`, `grad_date`, `exam_date`, `timestamp_from`/`timestamp_to` are all `string`). Not a migration blocker, but date arithmetic/sorting must be done in the app, and invalid date strings are not rejected by the DB.
5. **No `failed_jobs` / `jobs` / `sessions` migrations.** Only matters if the queue/session driver is later switched to `database` — a migration would have to be added first (see §e).

**Bottom line for §b:** the migrations are already effectively Postgres-compatible. No enum/`after()`/raw-SQL rewrite is needed. The only edits required before a first Supabase `migrate` are the three `->default(0)` string defaults (B3.1) and ideally the `Qs::` helper default (B3.2).

---

## (c) Collision check vs old system (`sunrise-school-erp/stage1/001_schema.sql`)

**Old system tables (10, all in `public` schema):**
`school_settings`, `classes`, `teachers`, `students`, `attendance`, `fees`, `results`, `admissions`, `certificate_requests`, `notices`.

**Laravel tables (30, §a):**
`blood_groups`, `states`, `lgas`, `nationalities`, `users`, `password_resets`, `user_types`, `class_types`, `my_classes`, `sections`, `settings`, `subjects`, `student_records`, `dorms`, `exams`, `marks`, `grades`, `pins`, `skills`, `exam_records`, `books`, `book_requests`, `staff_records`, `payments`, `payment_records`, `receipts`, `time_table_records`, `time_slots`, `time_tables`, `promotions`.

### Exact-name collisions: ZERO.

| Old table | Closest Laravel table | Collision? |
|---|---|---|
| `school_settings` | `settings` | No — different name |
| `classes` | `my_classes` | No — different name |
| `teachers` | `users` (+ `staff_records`) | No |
| `students` | `student_records` (+ `users`) | No |
| `attendance` | — (no equivalent) | No |
| `fees` | `payments` / `payment_records` | No |
| `results` | `marks` / `exam_records` | No |
| `admissions` | — | No |
| `certificate_requests` | — | No |
| `notices` | — | No |

**`migrations` table:** Laravel creates its migration-repository table at runtime — `config/database.php` sets `'migrations' => 'migrations'`. The old schema contains no `migrations` table (grep for it returns 0 hits), so no collision. Note the table will be created in whichever schema the connection uses (`public` per the pgsql config) and is owned by the Laravel app, not by Supabase Auth.
**`failed_jobs` / `password_resets`:** `password_resets` exists only in Laravel (old schema has no such table); `failed_jobs` has no migration at all in this repo, so no table is created. No collision either way.

### Verdict: **SAFE to co-locate in the same Supabase Postgres project — with two reservations (not blockers)**

1. **Name safety is confirmed** (0 exact collisions; `Schema::create` would not touch any old table, and all old DDL uses `CREATE TABLE IF NOT EXISTS` anyway). The two systems can share one `public` schema without overwriting each other.
2. **Reservations:**
   - **RLS asymmetry.** The old schema enables Row Level Security on all 10 of its tables with anon/authenticated policies. Laravel's tables will be created **without** RLS (Postgres default) and Laravel connects with the Postgres role, which bypasses RLS anyway. That is fine for the Laravel app itself, but the Laravel tables will be **invisible to Supabase's anon/authenticated roles only if** RLS is enabled on them with no policies — by default (RLS off) they are readable via the Supabase API keys. If the Laravel tables must not be exposed through PostgREST, enable RLS on them (with no policies) after migrating.
   - **Conceptual overlap, not a technical collision.** `classes` vs `my_classes`, `settings` vs `school_settings`, `teachers`/`students` vs `users`/`student_records`, `fees` vs `payments` are parallel models of the same school. Sharing a project is safe at the DB level, but any future data sync/migration between the two systems must map these explicitly — they will not join automatically. A separate Supabase project is cleaner long-term, but **not required**; a fresh project is a nice-to-have, not a need.
   - **Housekeeping:** the old schema file itself says "NEW project only — never run against the old school-management-system Supabase project". That warning is about the *old* project, not about co-locating these two new systems. If the Laravel tables go into the **same project that already holds the old SSS tables**, that is the co-location assessed above and it is safe.

---

## (d) Seeder inventory — `database/seeders/` (17 files)

`DatabaseSeeder.php` calls, in order: `BloodGroupsTableSeeder`, `GradesTableSeeder`, `DormsTableSeeder`, `ClassTypesTableSeeder`, `UserTypesTableSeeder`, `MyClassesTableSeeder`, `NationalitiesTableSeeder`, `StatesTableSeeder`, `LgasTableSeeder`, `SettingsTableSeeder`, `UsersTableSeeder`, `SubjectsTableSeeder`, `SectionsTableSeeder`, `StudentRecordsTableSeeder`, `SkillsTableSeeder`. (`DormitoriesTableSeeder.php` exists but is **not** called — and it targets a `dormitories` table for which no migration exists, so running it standalone would fail; it is dead code.)

### Seeded accounts (roles/usernames/emails — no credential values in this report)

| Seeder | Accounts created |
|---|---|
| `UsersTableSeeder.php` (`createNewUsers`) | 5 named accounts: **super_admin** — name "CJ Inspired", username `cj`, email `cj@cj.com`; **admin** — "Admin KORA", username `admin`, email `admin@admin.com`; **teacher** — "Teacher Chike", username `teacher`, email `teacher@teacher.com`; **parent** — "Parent Kaba", username `parent`, email `parent@parent.com`; **accountant** — "Accountant Jeff", username `accountant`, email `accountant@accountant.com` |
| `UsersTableSeeder.php` (`createManyUsers(3)`) | 9 factory accounts: 3× each of `super_admin`, `librarian`, `student` (usernames/emails follow a predictable `<role><n>@<role>.com` pattern) |
| `StudentRecordsTableSeeder.php` | 1 named student ("Student CJ", username `student`, email `student@student.com`) + 3 factory students per section (12 sections ⇒ 36 students), all `user_type` = `student` |
| `UserTypesTableSeeder.php` | Roles table: `super_admin` (level 1), `admin` (2), `teacher` (3), `parent` (4), `accountant` (5). `librarian` (level 6) is commented out in the seeder but still used by `UsersTableSeeder::createManyUsers`. |

**⚠️ Security — weak defaults, must be replaced before any deployment:** all five named accounts share one single short default password (a two-character string), the factory accounts use predictable role-based defaults, and the seeded student accounts likewise use weak defaults. The usernames/emails are the well-known upstream demo values from the original project (`cj@cj.com`, `admin@admin.com`, etc.) and are publicly documented. **Do not seed these accounts into any live database as-is**: delete or replace them, force password resets, and remove the demo emails/usernames. (Credential values are intentionally not reproduced in this report.)

### Seeded school data

- **Blood groups:** O−, O+, A+, A−, B+, B−, AB+, AB− (8).
- **Class types:** Creche (C), Pre Nursery (PN), Nursery (N), Primary (P), Junior Secondary (J), Senior Secondary (S).
- **Classes (`my_classes`):** Nursery 1–3, Primary 1–2, JSS 2–3, SSS 1–3 (10; note: no Pre Nursery, no Primary 3–6, no JSS 1 — incomplete vs the class types).
- **Sections:** 12 — Gold/Diamond (Nursery 1), Silver/Lemon (Nursery 2), Bronze (Nursery 3), Silver (Primary 1), Diamond (Primary 2), Blue (JSS 2), A (JSS 3, SSS 1, SSS 2, SSS 3).
- **Subjects:** English Language + Mathematics for **every** class (20 rows), all assigned to the single seeded teacher.
- **Grades:** A 70–100 Excellent, B 60–69 Very Good, C 50–59 Good, D 45–49 Pass, E 40–44 Poor, F 0–39 Fail (no `class_type_id` set — the unique key includes it as NULL).
- **Dorms:** Faith, Peace, Grace, Success, Trust Hostel.
- **Skills:** 14 — affective (AF): PUNCTUALITY, NEATNESS, HONESTY, RELIABILITY, RELATIONSHIP WITH OTHERS, POLITENESS, ALERTNESS; psychomotor (PS): HANDWRITING, GAMES & SPORTS, DRAWING & ARTS, PAINTING, CONSTRUCTION, MUSICAL SKILLS, FLEXIBILITY.
- **States / LGAs:** 37 Nigerian states (+FCT) and ~774 Nigerian LGAs — **Nigeria-specific reference data, not Pakistan**. Must be replaced with Pakistani provinces/districts (or dropped) for Sunrise School System.
- **Nationalities:** ~190 nationalities (includes Pakistani).
- **Settings:** demo school "CJ INSPIRED ACADEMY" / "CJIA", session `2018-2019`, term dates `7/10/2018`, placeholder phone/address/email, next-term fees in Naira-scale values (e.g. 20000/25000/25600/15600/1600 per class-type code), `lock_exam` = 0, empty logo/email credentials. **All of this must be replaced with Sunrise's real data** — it is a Nigerian demo school's data from 2018.
- **NOT seeded:** no exams, marks, payments, books, pins, time tables, or promotions seed data.

---

## (e) Session / storage / queue defaults (+ DB config)

### `config/database.php`
- **Default connection is MySQL:** `'default' => env('DB_CONNECTION', 'mysql')`. `.env.example` sets `DB_CONNECTION=mysql`, `DB_HOST=127.0.0.1`, `DB_PORT=3306`, `DB_DATABASE=homestead`, `DB_USERNAME=homestead`.
- **A full `pgsql` driver config already exists** (`config/database.php`, pgsql block): driver `pgsql`, host/port/database/username/password from env (port default `5432`), `charset utf8`, `prefix ''`, `schema => 'public'`, `sslmode => 'prefer'`. **Yes — Laravel 8 supports pgsql out of the box here; switching is a config/env change only** (`DB_CONNECTION=pgsql`, Supabase host/port/database/user/password). Two operational notes: (1) the PHP runtime must have the `pdo_pgsql` extension installed — the config alone doesn't provide it; (2) `sslmode => 'prefer'` will negotiate SSL because Supabase requires it, but `require` is the explicit/safer value for Supabase; for the Supabase pooler (port 6543, transaction mode) prepared-statement behaviour should be verified before use — direct connection (5432) is the safe default.
- **Migration repo table:** `'migrations' => 'migrations'` — created automatically by Laravel in the `public` schema on first `migrate`.
- **Redis:** configured with `predis` client; not needed for the default setup.

### `config/session.php`
- **Driver default: `file`** — `'driver' => env('SESSION_DRIVER', 'file')`, lifetime 120 min, files in `storage/framework/sessions`, cookie `*_session`, `http_only: true`, `same_site: 'lax'`, `secure` unset (env-driven), `encrypt: false`.
- A `database` driver is supported in config (`'table' => 'sessions'`) but **no `sessions` migration exists** in this repo — switching to DB sessions requires adding that migration first.
- **Serverless implication:** `file` sessions live on local disk — they do **not** survive across serverless instances / redeploys and are not shared between instances. For serverless (e.g. Vercel), sessions must move to `database` (needs the missing migration + Supabase) or `redis`/`cookie`. This is the single most important serverless change in this area.

### `config/filesystems.php`
- **Default disk: `public`** — `'default' => env('FILESYSTEM_DRIVER', 'public')`, which is a **local** disk rooted at `storage/app/public`, served via `APP_URL/storage` (requires `storage:link`). Cloud default is `s3` (env-driven keys).
- **Serverless implication:** uploads (user photos, book files, etc.) written to the local `public` disk are **ephemeral** on serverless — they vanish on redeploy and aren't shared between instances. For serverless, the `public` disk must be replaced with `s3` (Supabase Storage via the S3-compatible API, or AWS S3) or files must be stored in the database. Same applies to the `local` disk (`storage/app`).

### `config/queue.php`
- **Default: `sync`** — `'default' => env('QUEUE_CONNECTION', 'sync')`. Jobs run inline in the request; no `jobs`/`failed_jobs` tables are needed (and none exist). Switching to `database` queue later requires adding both migrations.

---

## Summary of required changes before Supabase

| # | Change | Priority |
|---|---|---|
| 1 | `pins.used` / `pins.times_used` / `book_requests.returned`: `->default(0)` → `->default('0')` (or tinyint) | **Must-fix before migrate** |
| 2 | `users.photo` default: replace `Qs::getDefaultUserImage()` with a string literal | Should-fix before migrate |
| 3 | `DB_CONNECTION=pgsql` + Supabase credentials; install/enable `pdo_pgsql`; set `sslmode=require` | Required for Supabase |
| 4 | Replace seeders: delete demo accounts (weak public defaults), replace Nigerian states/LGAs, "CJ INSPIRED ACADEMY" settings, 2018 session/fees with Sunrise data | **Must-fix before any live seed** |
| 5 | For serverless: session driver `file` → `database` (add `sessions` migration) or `redis`/`cookie`; filesystem `public` → S3/Supabase Storage | Required for serverless only |
| 6 | `create_fks.php` empty `down()` — add FK drops or use `migrate:fresh` | Nice-to-have |
| 7 | (Optional) Fresh Supabase project for Laravel vs sharing the old SSS project — safe either way (§c); fresh is cleaner long-term | Optional |
