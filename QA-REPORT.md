# Sunrise School System (lav_sms) — QA Report

**Date:** 2026-12-05 ~02:30–02:45 PKT
**App under test:** `~/workspace/sunrise-lav-sms/` (Laravel 8, PHP 8.0.30)
**Seed state:** `MIGRATE-SEED-DONE.md` present before QA started — seed-data agent verified
migrate + seed complete on Supabase (29 migrations, seed counts exact, 1 user).
**QA verdict: 13 PASS, 2 FAIL, 2 BLOCKED (not feasible with authorized test accounts).**
No secrets or passwords are printed in this file.

**UPDATE — fixes verified 2026-12-05 ~03:05 PKT (see §8): both failures fixed,
full checklist re-run 24/24 PASS. New verdict: 15 PASS, 0 FAIL, 2 BLOCKED
(unchanged — §5).**

## 0. Environment caveat — read first

Direct Postgres TCP from this VM to Supabase is **blocked by the egress proxy**
(`SQLSTATE[08006] … received invalid response to SSL negotiation`, confirmed by
QA with a live tinker query against the Supabase `.env`). This is a known,
pre-existing limitation documented in `SETUP-READY.md` and
`MIGRATE-SEED-DONE.md` §5 — Supabase-backed boot testing is impossible from
this VM. QA therefore ran against the **local Postgres mirror
(`sunrise_local`)**, which the verify agent migrated + seeded with counts
verified identical to Supabase (users 1, settings 17, my_classes 12,
sections 12, subjects 72, states 7, lgas 24, student_records 0 at seed time).

Consequences:
- All QA test accounts below exist **only in the local DB, never on Supabase**.
  No Supabase row was created, changed, or deleted by QA.
- The seeded principal record was verified on the local mirror (identical seed).
  A Supabase-side login was **not** possible from this VM and was not attempted.
- `.env` was temporarily switched to `.env.localpg` for QA and **restored to the
  Supabase config afterwards** (verified: `DB_HOST` is the Supabase direct host
  again). Local `php artisan serve` was stopped; port 8000 is free.
- QA ran **no** `migrate` / `db:seed`, pushed nothing, and created no account
  outside the three test accounts below.

## 1. Test accounts created (via `php artisan tinker`, local DB only)

Passwords were random, generated in memory, never printed or written anywhere.
Only usernames / emails / roles are recorded here.

| # | Name | Username | Email | user_type | Linked record |
|---|---|---|---|---|---|
| 1 | QA Teacher | `qa.teacher` | qa.teacher@sunrise.test | teacher | — (users.id 6) |
| 2 | QA Student | `qa.student` | qa.student@sunrise.test | student | student_records.id 3, adm_no `QA-001`, Class 1 / section A, session `2026-2027`, year_admitted 2026 (users.id 7) |
| 3 | QA Parent | `qa.parent` | qa.parent@sunrise.test | parent | `my_parent_id` of the QA Student record (users.id 8) |

Seeded principal (verified read-only, **no** password tested — security agent owns it):
- Nouman Asif / username `nouman` / email `nodrits@gmail.com` / `user_type super_admin`
  (users.id 1; matches `MIGRATE-SEED-DONE.md` §4 exactly).

Pre-existing local data reused read-only for the marksheet/payment checks
(from the verify agent's local boot test, NOT created by QA):
- Student `student.test@sunrise.test` (users.id 3, "Test Student", Class 1/A),
  exam id 1 "First Term" (term 1, year `2026-2027`), 1 mark + 1 exam_record.
- Payments: 2 rows; payment_records: 1; receipts: 1 (see check 3f).

## 2. Route inventory (before boot)

`php artisan route:list` confirms all required routes exist:
`GET/POST /login`, `GET /dashboard`, `GET /my_children`, `GET /students`
(+ `students/*`), `GET/POST /payments` (+ `payments/*`),
`GET /marks/show/{id}/{year}`, `GET /marks/print/{id}/{exam_id}/{year}`.
**No `/register` route exists** (`Auth::routes(['register' => false])` in
`routes/web.php`).

## 3. Checks

Base URL for all checks: `http://127.0.0.1:8000` (`php artisan serve`).

| # | Check | URL | Status | Result | Evidence (short excerpt) |
|---|---|---|---|---|---|
| 3a | Login page loads, branded | `GET /login` (guest) | 200 | **PASS** | Page contains "Sunrise School System" (×3 in HTML); screenshot `01-login.png` shows Sunrise login card, "Login ID or Email" + "Password" + "Sign in" |
| 3b | Guest root redirects to login | `GET /` (guest) | 302 → `/login` | **PASS** | `redirect=http://127.0.0.1:8000/login` |
| 3c | Registration disabled | `GET /register` (guest) | 404 | **PASS** | No route; `route:list` has no register entry |
| 3d | Principal auth is live (wrong-password probe, no valid password used) | `POST /login` identity `nodrits@gmail.com` + wrong password | 302 → `/login` | **PASS** | Follow-up `GET /login` shows "These credentials do not match our records."; `GET /dashboard` with that session → 302 → `/login` (still unauthenticated) |
| 3e | Teacher login → dashboard | `POST /login` as `qa.teacher@sunrise.test` → `GET /dashboard` | 302 → `/home`, then 200 | **PASS** | Dashboard HTML contains "Sunrise School System", "2026-2027", "Dashboard"; screenshot `02-teacher-dashboard.png`, title "My Dashboard \| Sunrise School System" |
| 3f | Student login → dashboard | `POST /login` as `qa.student@sunrise.test` → `GET /dashboard` | 302 → `/home`, then 200 | **PASS** | Dashboard contains "QA Student", "2026-2027", "Sunrise School System"; screenshot `07-student-dashboard.png` |
| 3g | Parent children page | `GET /my_children` as `qa.parent@sunrise.test` | 200 | **PASS** | Page contains "My Children" and "QA Student"; screenshot `06-parent-my-children.png`, title "My Children \| Sunrise School System" |
| 3h | Students index (teacher) | `GET /students` as teacher | **500** (×3 confirmations) | **FAIL** | See §4 failure F1 — **FIXED, see §8: now 200, re-verified** |
| 3i | Students list by class (teacher) | `GET /students/list/3` (Class 1) as teacher | 200 | **PASS** | Lists "QA Student" (×2) and "Test Student" (×4), "Class 1" (×9); screenshot `03-teacher-students-list.png`, title "Student Information - Class 1 \| Sunrise School System" |
| 3j | Student profile (teacher) | `GET /students/{hash}` (student_record id 3, hashed) as teacher | 200 | **PASS** | "Student Profile - QA Student", contains "QA Student" (×5), "Class 1", "2026-2027", "QA-001"; screenshot `05-teacher-student-show.png`. Note: raw numeric id (`/students/3`) → 302 to dashboard (hash required — by design, `Qs::decodeHash`) |
| 3k | App-flow student create (teacher) | `POST /students` as teacher, valid CSRF + full payload | 302 → `/login` | **PASS (access control) / BLOCKED (flow)** | Denied by `teamSA` middleware (admin/super_admin only). Student creation via the app flow is **not feasible** with any authorized QA account — see §5. The QA student record was instead created via tinker per §1 |
| 3l | App-flow payment record (teacher) | `POST /payments` as teacher, valid CSRF | 302 → `/login` | **PASS (access control) / BLOCKED (flow)** | Denied by `teamAccount` middleware (admin/super_admin/accountant only). Payment recording via the app flow is **not feasible** with any authorized QA account — see §5. Pre-existing local payment data verified read-only: payment id 1 "Test Monthly Fee", amount 3000, ref `2026/916702`, year `2026-2027`; payment_record id 1: `amt_paid` 3000, `balance` 0, `paid` 1; receipt id 1: `amt_paid` 3000, `balance` 0. The payment flow itself worked in the verify agent's local boot test |
| 3m | Payments pages (teacher) | `GET /payments`, `GET /payments/receipts/1`, `GET /payments/invoice/1` as teacher | 302 → `/login` (all three) | **PASS (access control)** | Denied by `teamAccount` middleware, as designed |
| 3n | Marksheet render (teacher) | `GET /marks/show/{hash}/2026-2027` (Test Student, has marks) as teacher | 200 | **PASS** | "Student Marksheet for => Test Student (Class 1 A)", "First Term - 2026-2027", "Current Session: 2026-2027", subject row "English", "TOTAL SCORES OBTAINED: 92"; screenshot `04-teacher-marksheet.png`, title "Student Marksheet \| Sunrise School System". Note: the marks table lives inside a collapsed accordion panel on first paint — data is present in the HTML |
| 3o | Marksheet, wrong year format | `GET /marks/show/{hash}/2026` as teacher | 302 → `/dashboard` | **PASS (expected)** | Year must be the session string `2026-2027`; `2026` yields "no student record" redirect — correct behaviour, not a bug |
| 3p | Marksheet, student with no marks | `GET /marks/show/{hash}/2026-2027` (QA Student) as teacher | 302 → `/dashboard` | **PASS (expected)** | No exam record exists for the QA student → "no student record" redirect (`msg.srnf`) |
| 3q | Marksheet print (teacher) | `GET /marks/print/{hash}/1/2026-2027` as teacher | 302 → `/dashboard` | **FAIL** | See §4 failure F2 — **FIXED, see §8: now 200, re-verified** |
| 3r | Marksheet access control | `GET /marks/show/{verify-student-hash}/2026-2027` as QA Student (other student) and as QA Parent (not own child) | 302 → `/dashboard` (both) | **PASS** | Other-student and non-child access correctly denied with "denied" flash |
| 3s | Marksheet, parent viewing own child | `GET /marks/show/{qa-student-hash}/2026-2027` as QA Parent | 302 → `/dashboard` | **PASS (expected)** | Parent is allowed through the access check but the child has no exam record → "no student record" redirect |

## 4. Failures (exact error text)

### F1 — `GET /students` returns 500: `StudentRecordController::index` does not exist
- **Reproduced 3×** as the teacher (and would affect any role — the method is
  missing outright, not a permission issue).
- `storage/logs/laravel.log`, 2026-12-05 02:25:57:
  `local.ERROR: Method App\Http\Controllers\SupportTeam\StudentRecordController::index does not exist. {"userId":6,"exception":"[object] (BadMethodCallException(code: 0): Method App\\Http\\Controllers\\SupportTeam\\StudentRecordController::index does not exist. at .../vendor/laravel/framework/src/Illuminate/Routing/Controller.php:68)"}`
- Cause: `Route::resource('students', 'StudentRecordController')` registers
  `GET /students → index`, but the controller defines `create, store, show,
  edit, update, destroy, graduated, listByClass, reset_pass, not_graduated` —
  **no `index()`**. Every other resource controller checked
  (`Book, BookRequest, Dorm, Exam, Grade, Mark, MyClass, Payment, Pin,
  Section`) **does** define `index()`. Workaround exists: `GET
  /students/list/{class_id}` (check 3i) lists students fine.
- **Fix:** add an `index()` method to `StudentRecordController` (or remove the
  index route from the resource).

### F2 — `GET /marks/print/...` denies Teacher (inconsistent with `marks/show`)
- As teacher: `GET /marks/print/{hash}/1/2026-2027` → 302 → `/dashboard`;
  following the redirect shows the flash **`DENIED` / `UNAUTHORIZED`**.
- Cause: `MarkController::print_view()` allow-list is
  `Auth::user()->id == $student_id || userIsTeamSA() || userIsMyChild(...)`,
  where `userIsTeamSA()` = admin/super_admin only. `marks/show()` instead
  allows `userIsTeamSAT()` (admin/super_admin/**teacher**). So a teacher can
  **view** a marksheet but cannot **print** it, even though the show page
  itself renders a "Print Marksheet" button linking to this route
  (`resources/views/pages/support_team/marks/show/index.blade.php:27`).
- **Fix (decision needed):** either add teacher to the print allow-list
  (mirror `show()`), or hide the Print button for teachers. The print view
  itself was not render-tested because no authorized QA account can reach it
  (needs admin/super_admin login, or the student/parent of a student *with*
  marks — the verify agent's test student/parent passwords are unrecorded).

## 5. Blocked / not feasible with the authorized test accounts

- **App-flow student creation (task 3f, first half):** `POST /students`
  requires `teamSA` (admin/super_admin). No admin account exists in the seed
  and QA was not authorized to create one; the principal password is held by
  the security agent. Attempted as teacher → correctly denied (check 3k).
  Retest needed once a super_admin/admin login is available.
- **App-flow payment recording (task 3f, second half):** `POST /payments`
  requires `teamAccount` (admin/super_admin/accountant). Same blocker
  (check 3l). Evidence that the payment flow works rests on the pre-existing
  local rows quoted in check 3l, not on a fresh QA-run submission.
- **Supabase-side login/boot:** impossible from this VM (egress proxy blocks
  Postgres TCP — see §0). All results above are local-mirror results.

## 6. Notes / minor observations

- Round-1 `POST /students` and `POST /payments` returned **419** — that was a
  QA-harness artifact (CSRF token extracted from a redirected, unauthenticated
  page). Re-run in round 2 with a token taken from an authenticated dashboard
  page gave the true responses (302 → `/login`, checks 3k/3l).
- `Route::bind('id')` in `RouteServiceProvider` decodes the Hashids `id`
  parameter before controllers run — this is why `marks/show` works with the
  hashed id. `StudentRecordController::show()` decodes its own `{student}`
  parameter the same way.
- Login page renders the Sunrise sunrise/school illustration and footer
  "© 2026. Sunrise School System by Nodrits Solutions" (screenshot 01).
- No `migrate`/`seed` was run by QA; no git push; no Supabase writes;
  no accounts created outside §1.

## 7. Screenshots

`~/workspace/sunrise-lav-sms/qa-screenshots/` (7 files, Chromium headless):

- `01-login.png` — guest login page
- `02-teacher-dashboard.png` — teacher dashboard
- `03-teacher-students-list.png` — `GET /students/list/3` (Class 1)
- `04-teacher-marksheet.png` — `GET /marks/show/{hash}/2026-2027` (Test Student)
- `05-teacher-student-show.png` — `GET /students/{hash}` (QA Student profile)
- `06-parent-my-children.png` — `GET /my_children` (parent)
- `07-student-dashboard.png` — student dashboard

- `08-students-index.png` — **§8 fix evidence:** `GET /students` as teacher, "Student Information - All Students", table lists QA Student (QA-001, Class 1 A), Test Student (TEST-001), UI Test Student; sidebar shows new "All Students" link under Student Information
- `09-marksheet-print-teacher.png` — **§8 fix evidence:** `GET /marks/print/{hash}/1/2026-2027` as teacher, full "SUNRISE SCHOOL SYSTEM — I-14, Islamabad — REPORT SHEET (PRIMARY)", Test Student / TEST-001 / Class 1 / 1st Term, English 92 / Grade A / Excellent, TOTAL SCORES OBTAINED: 92

## 8. Fix verification — both failures fixed (2026-12-05 ~02:50–03:05 PKT)

Same setup as §0 (local Postgres mirror `sunrise_local`, `.env` switched to
`.env.localpg` for the run, **restored to the Supabase config afterwards** —
verified byte-identical to `.env.supabase`; server stopped, port 8000 free).
No Supabase writes, no git push, no accounts created. QA test-account
passwords were re-randomised in-memory via tinker (never printed or written);
no new accounts exist beyond QA §1. Harness: `/tmp/qa-rerun.py` (results
`/tmp/qa-rerun-results.json`), screenshots `/tmp/qa-fix-shots.py`.

### F1 fix — `StudentRecordController::index` added
- `app/Http/Controllers/SupportTeam/StudentRecordController.php` — new
  `index()` method (after `__construct`, before `reset_pass`): fetches all
  active students via `StudentRepo::getAll()` with `my_class` + `section`
  eager loads, sorted by user name, renders new view
  `resources/views/pages/support_team/students/index.blade.php`.
- New view mirrors `list.blade.php` (same columns + row actions: View Profile,
  Edit / Reset password for teamSA, Marksheet, Delete for super_admin) plus a
  **Class** column and a Classes dropdown linking to each `students.list`.
- `resources/views/partials/menu.blade.php` — `students.index` added to the
  Students-menu active-route arrays and an **"All Students"** link added at the
  top of the Student Information submenu, so the page is reachable from the UI.
- Route unchanged (`Route::resource('students', ...)` still registers the
  index route — nothing removed).

### F2 fix — teacher added to the print allow-list
- `app/Http/Controllers/SupportTeam/MarkController.php`, `print_view()` access
  check only: `Qs::userIsTeamSA()` → `Qs::userIsTeamSAT()` (one line).
  Now mirrors `show()`: the same teacher who can view a marksheet can print
  it. Students/parents of other children are still denied (same check as
  before, plus `userIsMyChild` unchanged). The exam-locked PIN bypass line
  (`Mk::examIsLocked() && !Qs::userIsTeamSA()`) was intentionally left as-is,
  mirroring `show()` — teachers still verify PIN for locked exams.

### Lint
`php -l` over all of `app/`, `config/`, `routes/`, `database/` (same standard
as SETUP-READY.md §1): **0 failures.** Changed files individually clean.

### Re-run results — 24/24 PASS
Full §3 checklist re-run (3a–3s) + 3 new F2 access-control regressions:

| Check | Result |
|---|---|
| 3a login page 200, branded | PASS |
| 3b guest root → /login | PASS |
| 3c /register 404 | PASS |
| 3d principal wrong-password probe denied | PASS |
| 3e teacher login → dashboard 200 | PASS |
| 3f student dashboard 200 | PASS |
| 3g parent /my_children 200 | PASS |
| **3h F1 — GET /students as teacher** | **PASS — 200** (was 500), page contains "All Students", "QA Student", "Test Student" |
| 3i students/list/3 200 | PASS |
| 3j student profile (hashed id) 200; raw id → dashboard | PASS |
| 3k POST /students as teacher denied (teamSA) | PASS |
| 3l POST /payments as teacher denied (teamAccount) | PASS |
| 3m payments pages denied for teacher (×3) | PASS |
| 3n marksheet show 200 (Test Student, First Term) | PASS |
| 3o marksheet wrong year → dashboard | PASS |
| 3p marksheet, student with no marks → dashboard | PASS |
| **3q F2 — GET /marks/print/{hash}/1/2026-2027 as teacher** | **PASS — 200** (was 302 DENIED), title "Student Marksheet - Test Student", body contains English 92 / TOTAL 92 |
| 3r marksheet denied for other student / non-child parent | PASS |
| 3s parent own child, no exam record → dashboard | PASS |
| R1 print denied for other student (qa.student → Test Student) | PASS (302 → /dashboard) |
| R2 print denied for non-child parent | PASS (302 → /dashboard) |
| R3 teacher print, student with no marks → dashboard (record check intact) | PASS (302 → /dashboard) |

**New verdict: 15 PASS, 0 FAIL, 2 BLOCKED (§5, unchanged).** Both §4 failures
are closed. The two §5 blocked items (app-flow student create / payment
record — need a super_admin/admin login) still await an authorized admin
account and are unaffected by these fixes.
