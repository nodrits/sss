# lav_sms — Branding + App-Structure Analysis (for Sunrise School System rebrand)

- **Source repo:** `~/workspace/sunrise-lav-sms/` — copy of https://github.com/4jean/lav_sms (Laravel 8, MIT). Read-only analysis, 5 Dec 2026. No code was executed.
- **Rules this build must preserve:** `~/workspace/sunrise-school-erp/RULES-KEPT.md` (fees: admission Rs 2,000 one-time; monthly Nursery–KG Rs 3,000, Class 1–5 Rs 3,500, Class 6–8 Rs 4,000, Class 9–10 Rs 5,000 — partially public; teachers see only their own class; WhatsApp click-to-open only; parent-data privacy; GitHub → Vercel only; **no dark-glossy theme** — use lav_sms's own default theme).
- **Target identity (from RULES-KEPT.md):** Sunrise School System, Principal Nouman Asif, I-14 Islamabad, phone/WhatsApp +92 312 5913027, Mon–Fri 8:00 AM–2:30 PM, Nursery age 3+, classes Nursery, KG, Class 1–10 (12 classes).

---

## (a) Branding inventory

Good news: almost all school identity is **data-driven** via the `settings` table — change the seeder (or the admin Settings page) and most of the UI follows. Hard-coded "CJ" strings are the exception.

| Item | File:line | Current value | Notes |
|---|---|---|---|
| App name (fallback) | `config/app.php:17` | `'name' => env('APP_NAME', 'Laravel')` | `.env.example:1` has `APP_NAME=Laravel` — set to `Sunrise School System` |
| App URL | `config/app.php:45` | `env('APP_URL', 'http://localhost')` | Set to production URL |
| Timezone | `config/app.php:68` | `'UTC'` | Change to `Asia/Karachi` |
| Locale | `config/app.php:71` | `'en'` | Fine as-is |
| School short title / acronym | `database/seeders/SettingsTableSeeder.php:18` | `system_title = 'CJIA'` | Shown via `Qs::getAppCode()` (`app/Helpers/Qs.php:29`, fallback `'CJ'`) |
| School full name | `database/seeders/SettingsTableSeeder.php:19` | `system_name = 'CJ INSPIRED ACADEMY'` | Rendered everywhere via `Qs::getSystemName()` / `Qs::getSetting('system_name')` — navbar `resources/views/partials/top_menu.blade.php:9`, print headers (marksheet `resources/views/pages/support_team/marks/print/index.blade.php:15`, tabulation `.../marks/tabulation/print.blade.php:15`, receipt `.../payments/receipt.blade.php:15`), login footer `resources/views/partials/login/footer.blade.php:13` |
| School phone | `database/seeders/SettingsTableSeeder.php:23` | `phone = '0123456789'` (dummy) | Used in privacy/terms pages via `app/Http/Controllers/HomeController.php:26,34` (`Qs::getSetting('phone')`) |
| School address | `database/seeders/SettingsTableSeeder.php:24` | `18B North Central Park, Behind Central Square Tourist Center` | Printed on receipt/marksheet/tabulation via `$s['address']` |
| School email | `database/seeders/SettingsTableSeeder.php:25` | `system_email = 'cjacademy@cj.com'` | Editable in Settings page |
| Alt email / SMTP creds | `database/seeders/SettingsTableSeeder.php:26-28` | `alt_email`, `email_host`, `email_pass` all empty | Unused-looking; do not put real SMTP password here |
| Logo | `database/seeders/SettingsTableSeeder.php:30` | `logo = ''` (empty) | Uploaded via Settings page; stored as `storage/.../logo.<ext>` (`app/Http/Controllers/SuperAdmin/SettingController.php:41-47`); shown as faint watermark on receipt (`receipt.blade.php:29-31`, `$s['logo']`). Navbar logo image is **commented out** (`top_menu.blade.php:10-14`, references `global_assets/images/logo_light.png`) — navbar shows school name text instead |
| Current session | `database/seeders/SettingsTableSeeder.php:17` | `current_session = '2018-2019'` | Header badge (`resources/views/partials/header.blade.php:13`); drives exam year, student session, promotions |
| Term dates | `database/seeders/SettingsTableSeeder.php:20-21` | `term_ends` / `term_begins = '7/10/2018'` | US M/D/Y format, editable in Settings |
| Exam lock | `database/seeders/SettingsTableSeeder.php:29` | `lock_exam = 0` | Gates mark entry (`app/Http/Middleware/Custom/ExamIsLocked.php`) |
| Next-term fees (per class type) | `database/seeders/SettingsTableSeeder.php:31-36` | `next_term_fees_j=20000, _pn=25000, _p=25000, _n=25600, _s=15600, _c=1600` (bare numbers, no currency symbol) | Keys = class-type codes J/PN/P/N/S/C; editable per class type in Settings page (`resources/views/pages/super_admin/settings.blade.php:113-126`). **These are Nigerian Naira amounts for a 6-type system — must be replaced with Sunrise PKR fee structure (see §d)** |
| Favicon | `resources/views/partials/inc_top.blade.php:1` | `global_assets/images/favicon.png` | Generic Limitless favicon — replace |
| Login cover image | `public/global_assets/images/login_cover.jpg` | stock image | Replace with Sunrise branding |
| Default user avatar | `app/Helpers/Qs.php:33` | `global_assets/images/user.png` | Generic placeholder |
| Hard-coded "CJ Inspired" author | `resources/views/layouts/master.blade.php:9` | `<meta name="author" content="CJ Inspired">` | Must edit |
| Hard-coded login-page title fallback | `resources/views/layouts/login_master.blade.php:10` | `config('app.name', 'CJ INSPIRED ACADEMY')` | Falls back correctly once `APP_NAME` is set, but the literal should be removed |
| Hard-coded "by CJ Inspired" | `resources/views/partials/login/footer.blade.php:13` | `© {{ date('Y') }}. {{ Qs::getSystemName() }} by CJ Inspired` | Must edit → "by Nodrits Solutions" or remove |
| Hash salt string "CJ" | `app/Helpers/Qs.php:66, 118` | `date('dMY').'CJ'` in `hash()` / `decodeHash()` | Only affects Hashids encoding of record IDs in URLs — cosmetic, safe to change to e.g. `'SSS'` (note: changes existing hashed URLs, irrelevant pre-launch) |
| Principal name | **nowhere** | — | No "principal" field exists anywhere in settings, seeders or views. The Super Admin account is the de-facto principal. If the UI must show "Principal Nouman Asif", add a setting (e.g. `principal_name`) or use the Super Admin user's name |
| Seeded Super Admin identity | `database/seeders/UsersTableSeeder.php:29-37` | name `CJ Inspired`, email `cj@cj.com`, username `cj`, password `cj` | **Must be replaced before any deploy** (see §b) |
| Seeded demo accounts | `database/seeders/UsersTableSeeder.php:39-84` | Admin KORA `admin@admin.com`, Teacher Chike `teacher@teacher.com`, Parent Kaba `parent@parent.com`, Accountant Jeff `accountant@accountant.com` — all password `cj` | Plus `createManyUsers(3)` (lines 86-115) auto-creates 3× librarian/student accounts with password = user type |
| Seeded demo student | `database/seeders/StudentRecordsTableSeeder.php:51-58` | `Student CJ`, `student@student.com`, password `cj` | Plus factory students (3 per section, password `student`) |
| Mail defaults | `.env.example:22-27` | Mailtrap SMTP (`smtp.mailtrap.io:2525`) | Replace with real mail config for password resets |
| DB default | `config/database.php:16` | `env('DB_CONNECTION', 'mysql')` | MySQL default (per RULES-KEPT.md); SQLite/Postgres possible via env |

### Where branding is edited at runtime (no code change needed)
- **Settings page** — `GET/PUT /super_admin/settings` (`routes/web.php`, SuperAdmin group; controller `app/Http/Controllers/SuperAdmin/SettingController.php:31-47`): school name, acronym, phone, email, address, session, term dates, exam lock, **next-term fees per class type**, logo upload. View: `resources/views/pages/super_admin/settings.blade.php` (fields at lines 19, 36, 48, 60, 48-60, logo upload lines 129-141).
- **Settings model** — `app/Models/Setting.php`: trivial key/value model (`type`, `description`); read via `Qs::getSetting($type)` (`app/Helpers/Qs.php:259-261`).

---

## (b) Roles / auth summary

### Role model — a single string column, no roles table, no Gates/Policies
- `users.user_type` is a plain string (`app/User.php:23` fillable; note the model lives at `app/User.php`, **not** `app/Models/User.php`). Valid values enumerated in `app/Helpers/Qs.php:184-189` `getAllUserTypes()`: `super_admin, admin, teacher, accountant, librarian, student, parent`.
- **Levels** are seeded in `database/seeders/UserTypesTableSeeder.php:13-19` (`user_types` table: super_admin=1, admin=2, teacher=3, parent=4, accountant=5; **librarian row is commented out, line 18** — yet `librarian` is still a valid `user_type` string). The `user_types` table is used only to populate the "user type" dropdown in the admin user form (`UserController@create`, `app/Http/Controllers/SupportTeam/UserController.php:36`); it does **not** drive authorization.
- Authorization = `Qs::userIsX()` helpers (`app/Helpers/Qs.php:118-201`) doing `Auth::user()->user_type == '...'` or `in_array(...)` against hard-coded groups:
  - `getTeamSA()` = admin, super_admin (line 56-59)
  - `getTeamSAT()` = admin, super_admin, teacher (line 66-69)
  - `getTeamAccount()` = admin, super_admin, accountant (line 61-64)
  - `getTeamAcademic()` = admin, super_admin, teacher, student (line 71-74)
  - `getTeamAdministrative()` = admin, super_admin, accountant (line 76-79)
  - `getStaff()` = super_admin, admin, teacher, accountant, librarian (line 176-180)
  - `headSA()` (line 192-195): user id **1** is "Head of Super Admins (Untouchable)" — the first seeded user (Super Admin) cannot be deleted/altered by other admins; check where it is enforced before relying on it.
- Middleware (all in `app/Http/Middleware/Custom/`, registered `app/Http/Kernel.php:66-76`): `super_admin`, `admin`, `teamSA`, `teamSAT`, `teamAccount`, `my_parent`, plus `student`, `teacher`, `examIsLocked`. Each redirects to `login` on failure. **Note:** `student` and `teacher` middleware classes exist but are **not registered in Kernel** (no `student`/`teacher` aliases) — student/teacher-only areas rely on the sidebar/menu and dashboard logic instead, not route middleware.
- Menus are role-filtered in `resources/views/partials/menu.blade.php` (`@if(Qs::userIsAcademic())` line 55, `userIsAdministrative()` line 68, `userIsTeamAccount()` line 75, `userIsTeamSAT()` line 94, `userIsTeamSA()` lines 100/117/136/169, and per-role menu include line 215: `@include('pages.'.Qs::getUserType().'.menu')` — one `menu.blade.php` per role under `resources/views/pages/{admin,librarian,accountant,teacher,student,parent}/`).

### Login flow
- Standard Laravel UI auth: `Auth::routes()` (`routes/web.php:3`), `LoginController` uses `AuthenticatesUsers` trait, redirects to `/home` (`app/Http/Controllers/Auth/LoginController.php`). **Login accepts username OR email**: `username()` (lines 44-51) detects email vs username from the `identity` field. Login form: `resources/views/auth/login.blade.php` (fields `identity` + `password`, "Remember", "Forgot password?").
- **Registration is OPEN by default**: `Auth::routes()` registers `/register`, and `RegisterController` (`app/Http/Controllers/Auth/RegisterController.php`) creates a user with **no `user_type` set** (only name/email/password) — a self-registered account has `user_type = NULL` and can log in but passes no role check. **For a school system this route should be disabled** (`Auth::routes(['register' => false])`) — accounts must be created by admins.
- Password reset: stock Laravel (`ForgotPasswordController`, `ResetPasswordController`, `passwords/*` views) — needs working mail (see .env note above).
- **Principal / Super Admin creation:** **seeder only**. `UsersTableSeeder::createNewUsers()` creates the Super Admin (`cj@cj.com` / password `cj`). There is no installer, no first-run setup, and no "create principal" UI. Admin UI path: an existing Super Admin/Admin creates users via `UserController@store` (`app/Http/Controllers/SupportTeam/UserController.php:67-90`) — password defaults to the user-type string if left blank (line 83: `$pass = $req->password ?: $user_type`), i.e. a new teacher's password is literally `teacher` unless changed. Student accounts are created via `StudentRecordController` (creates a linked `User` + `StudentRecord`); student password reset endpoint exists (`students/reset_pass/{st_id}`). **Action for Sunrise: replace the seeder Super Admin with Nouman Asif (principal), strong password, and rotate/delete all demo accounts; decide the per-teacher password policy (RULES-KEPT.md #13: temporary shared passwords must be changed before real use).**

### Role → capability map (from routes + menus)
| Role | Access |
|---|---|
| Super Admin | Everything + `/super_admin/settings` (only route behind `super_admin` middleware); user id 1 is untouchable head SA |
| Admin | Support-team area (students, users, classes, sections, subjects, grades, exams, dorms, payments, timetables, marks, pins) via `teamSA`/`teamSAT` |
| Teacher | Marks entry/management (`teamSAT`), timetable viewing, own subjects (`Qs::findTeacherSubjects()`, `Qs.php:287`) — **no built-in "own class only" scoping; teacher sees any class's marks UI if they know the URL. RULES-KEPT.md #2 (teacher sees only own class) needs enforcement work** |
| Accountant | Payments area via `teamAccount` |
| Librarian | Has a menu (`resources/views/pages/librarian/menu.blade.php`) and `BookController`/`BookRequestController` exist — **but no book routes are registered in `routes/web.php`** (grep finds no `Book` route), so the library is currently unreachable/dead code |
| Student | Dashboard + own marksheet view (`marks/show`, `marks/print`); PIN-gated result checking (`/pins/*`) |
| Parent | `/my_children` only (`MyParent\MyController@children`, `my_parent` middleware) |

---

## (c) Feature / route map (`routes/web.php`)

All authenticated routes sit under `Route::group(['middleware' => 'auth'])` (line 10). Public routes: `/privacy-policy`, `/terms-of-use`, plus auth routes.

| Feature | URL prefix | Controller / notes |
|---|---|---|
| Dashboard | `/`, `/home`, `/dashboard` | `HomeController@dashboard` — one dashboard view for all roles (`pages/support_team/dashboard.blade.php`), includes a FullCalendar "School Events Calendar" widget (lines 69-77, display-only, no event CRUD routes) |
| My account | `/my_account` | `MyAccountController` — edit profile, change password |
| Students | `/students` (resource) + `students/list/{class_id}`, `students/graduated`, `students/promotion/*`, `students/promote_selector`, `students/reset_pass/{st_id}` | `StudentRecordController`, `PromotionController` — CRUD, class lists, graduation, year-to-year promotion |
| Users (staff/admin accounts) | `/users` (resource) + `users/reset_pass/{id}` | `UserController` |
| Classes | `/classes` (resource) | `MyClassController` |
| Sections | `/sections` (resource) | `SectionController` |
| Subjects | `/subjects` (resource) | `SubjectController` |
| Grades | `/grades` (resource) | `GradeController` — grade bands A–F |
| Exams | `/exams` (resource) | `ExamController` |
| Marks / results | `/marks` — index, `manage/{exam}/{class}/{section}/{subject}`, `bulk`, `tabulation/{exam?}/{class?}/{sec_id?}`, `tabulation/print/...`, `show/{id}/{year}`, `print/{id}/{exam_id}/{year}`, `batch_fix`, `batch_update`, `skills_update`, `comment_update`, year selector | `MarkController` — mark entry, marksheet + PDF print (DomPDF), tabulation sheet, skills (affective/psychomotor) |
| Result PINs | `/pins` — create/index/store/enter/verify/destroy | `PinController` — scratch-card style PINs gate student result checking |
| Fees / payments | `/payments` (resource) + `payments/manage/{class_id?}`, `payments/invoice/{id}/{year?}`, `payments/receipts/{id}`, `payments/pdf_receipts/{id}`, `payments/pay_now/{id}`, `select_year`, `select_class`, `reset_record/{id}` | `PaymentController` — invoices, receipts + PDF receipts, partial payments (`amt_paid`/`balance`) |
| Timetable | `/timetables` + `timetables/records/*` (manage/show/print), `timetables/time_slots/*` | `TimeTableController` — weekly slots, per-class timetable print |
| Dorms / hostels | `/dorms` (resource) | `DormController` |
| Library | — (no routes) | `BookController`, `BookRequestController` + librarian menu exist but are **unrouted** |
| Parent portal | `/my_children` | `MyParent\MyController@children` |
| System settings | `/super_admin/settings` (GET/PUT) | `SettingController` — Super Admin only |
| AJAX helpers | `/ajax/get_lga/{state_id}`, `get_class_sections/{class_id}`, `get_class_subjects/{class_id}` | `AjaxController` — LGA dropdown depends on state (Nigeria-specific, see §d) |
| Privacy / Terms | `/privacy-policy`, `/terms-of-use` | Public; use `config('app.name')` + settings phone |

**Not present (vs RULES-KEPT.md old system):** no noticeboard module (only the dashboard calendar widget), no admissions/enrolment flow, no certificate flow, no study-materials module despite the README claim, no attendance module in routes (check `app/Http/Controllers` — no Attendance controller), no public website (this is an admin portal only; the public site is a separate concern).

---

## (d) Nigeria-specific items to change for a Pakistani school (Rawalpindi/Islamabad, PKR)

| # | Item | Location | Change needed |
|---|---|---|---|
| 1 | **School identity** | `SettingsTableSeeder.php:17-25` | CJ INSPIRED ACADEMY → Sunrise School System; address → I-14 Islamabad; phone `0123456789` → +92 312 5913027; email `cjacademy@cj.com` → school email; session `2018-2019` → current session (e.g. `2026-2027`) |
| 2 | **Currency symbol — Naira "N"** | `resources/views/pages/support_team/payments/create.blade.php:46`, `.../payments/edit.blade.php:38` | Label `Amount (<del>N</del>)` — the double-struck N is the Naira sign. Replace with `Rs` / `PKR`. **No `₦`/`NGN` literal exists anywhere** — amounts elsewhere are bare numbers (`payments/index.blade.php:82,131`, `invoice.blade.php:42-48`, `receipt.blade.php:86,109`), so a currency label/format helper is the clean fix |
| 3 | **Fee amounts (Naira)** | `SettingsTableSeeder.php:31-36` | 20,000 / 25,000 / 25,600 / 15,600 / 1,600 → Sunrise PKR fees per RULES-KEPT.md #1 (admission Rs 2,000; monthly Nursery–KG 3,000, 1–5: 3,500, 6–8: 4,000, 9–10: 5,000). Note the settings keys are per **class type** (J/PN/P/N/S/C), not per Sunrise class band — mapping needed |
| 4 | **States (37 Nigerian states + FCT)** | `database/seeders/StatesTableSeeder.php:15-17` | 37 entries (Abia … Zamfara + FCT) → Pakistani provinces/territories (Punjab, Sindh, KPK, Balochistan, Gilgit-Baltistan, AJK, Islamabad Capital Territory) — or drop states entirely if unused |
| 5 | **LGAs (774 Nigerian local govt areas)** | `database/seeders/LgasTableSeeder.php` | ~774 LGAs mapped to the 37 states via parallel `$state_id`/`$lgas` arrays → replace with Pakistani districts/tehsils or remove; the `/ajax/get_lga/{state_id}` endpoint and the state→LGA dropdowns in user/student forms depend on this |
| 6 | **"MINNA, NIGER STATE"** | `resources/views/pages/support_team/marks/print/index.blade.php:16`, `.../marks/tabulation/print.blade.php:16`, `.../payments/receipt.blade.php:16`, `.../timetables/print.blade.php:42` | Currently **commented out** (Blade comments) — delete the lines rather than leaving them; the live address comes from settings |
| 7 | **Phone placeholder + format** | `resources/views/pages/support_team/users/index.blade.php:75,82` | Placeholder `+2341234567` → `+92 3XX XXXXXXX`; validation is only `string|min:6|max:20` (`app/Http/Requests/UserRequest.php:28,40`) so no code change strictly needed, but placeholder + any input masks should change |
| 8 | **Class structure (Nigerian 6-3-3-4)** | `database/seeders/ClassTypesTableSeeder.php:19-26`, `MyClassesTableSeeder.php:20-31` | Class types Creche/Pre-Nursery/Nursery/Primary/Junior Secondary/Senior Secondary; classes Nursery 1–3, Primary 1–2, JSS 2–3, SSS 1–3 (note: Primary 3–6, JSS 1 missing even in the original) → Sunrise: Nursery, KG, Class 1–10 (12 classes). This also changes mark-type logic `Qs::getMarkType()` (`app/Helpers/Qs.php:299-308`: J/S/N/P/PN/C) and the `next_term_fees_*` settings keys |
| 9 | **Subjects** | `database/seeders/SubjectsTableSeeder.php:28-29` | Only English Language + Mathematics seeded for every class → replace with Sunrise subject list |
| 10 | **Grade bands** | `database/seeders/GradesTableSeeder.php:33-40` | A 70–100 / B 60–69 / C 50–59 / D 45–49 / E 40–44 / F 0–39 — Nigerian-style bands; confirm against Sunrise grading policy (may be fine, but verify) |
| 11 | **Term/session model** | Settings `current_session` (`2018-2019`), `term_ends`/`term_begins` M-D-Y | Nigerian 3-term year vs Pakistani academic year (typically 2 terms / annual). Session format `YYYY-YYYY` works, but term logic/labels should be reviewed |
| 12 | **Dorm names** | `database/seeders/DormsTableSeeder.php:17-23` | Faith/Peace/Grace/Success/Trust Hostel — Christian-Nigerian naming; rename or drop if Sunrise has no boarding |
| 13 | **Demo names** | `UsersTableSeeder.php`, `StudentRecordsTableSeeder.php:51` | CJ Inspired, KORA, Chike, Kaba, Jeff, "Student CJ" → replace with real/neutral seed data or remove |
| 14 | **Nationalities list** | `database/seeders/NationalitiesTableSeeder.php:14` | Global list (~190, includes Pakistani) — usable as-is; default could be Pakistani |
| 15 | **Timezone** | `config/app.php:68` | UTC → Asia/Karachi |
| 16 | **"CJ" strings** | `master.blade.php:9`, `login_master.blade.php:10`, `login/footer.blade.php:13`, `Qs.php:29,66,118` | See branding table — all must be scrubbed |
| 17 | **Date format** | Settings page hints `M-D-Y or M/D/Y` (`settings.blade.php:71,83`) | Consider D-M-Y, standard in Pakistan |

---

## (e) Frontend asset notes

- **UI theme is Limitless (Bootstrap 4 admin template), NOT the lav_sms Mix build.** The live UI loads pre-compiled vendor assets: `public/global_assets/` (Limitless core: `css/`, `js/`, `images/`, `scss/`, `locales/`) + `public/assets/css/` (`bootstrap.min.css`, `bootstrap_limitless.min.css`, `layout.min.css`, `components.min.css`, `colors.min.css`, `qs.css`, `receipt.css`, `my_print.css`, `print_tabulation.css`, …) and `public/assets/js/` (`app.js`, `custom.js`). Layout includes: `resources/views/partials/inc_top.blade.php` (favicon, Roboto font, icomoon icons, Limitless CSS, jQuery + core JS) and `inc_bottom.blade.php`.
- **Laravel Mix exists but is effectively unused by the running UI**: `webpack.mix.js` compiles `resources/js/app.js` → `public/js` and `resources/sass/app.scss` → `public/css` (Bootstrap 4 + Vue 2.5 scaffold, `package.json`: `bootstrap ^4.0.0`, `vue ^2.5.7`, `laravel-mix ^2.0`, `axios`, `jquery ^3.2`). **No compiled output exists**: `public/css/` and `public/js/` do **not** exist in the repo (only `public/assets/`, `public/global_assets/`, `public/index.php`, `public/robots.txt`, `public/favicon.ico`). The Mix output is only used by the unused default `layouts/app.blade.php` (the stock Laravel auth scaffolding layout). No `node_modules/` present.
- **Implication:** no `npm run dev/prod` step is needed to run the app as shipped — the Limitless assets are committed and served directly. Do **not** run `npm install`/`npm run prod` expecting to change the visible theme; the Mix bundle is dead weight unless the layouts are switched to it. If the theme is ever rebuilt, the Mix/Vue/Bootstrap scaffold is Laravel 8-era (Mix 2, Vue 2) and dated.
- **PDF printing:** `barryvdh/laravel-dompdf ^0.8.3` (`composer.json:9`, provider + `PDF` alias in `config/app.php`) powers marksheet/tabulation/receipt PDFs. Print-specific CSS lives in `public/assets/css/` (`receipt.css`, `my_print.css`, `print_tabulation.css`).
- **Other deps:** `hashids/hashids ^4.1`, `fakerphp/faker ^1.14` (seeders/factories), PHP `^7.2||^8.0`, `laravel/framework ^8.40`.
- **Fonts:** Google Fonts Roboto (loaded from CDN in `inc_top.blade.php`) + Nunito in the unused `resources/sass/app.scss`.

---

## Top rebrand actions (checklist)

1. `SettingsTableSeeder.php` — school name/address/phone/email, session, fees (PKR), logo.
2. `.env` / `.env.example` — `APP_NAME`, `APP_URL`, `APP_TIMEZONE`→`Asia/Karachi` in `config/app.php:68`, real mail + MySQL creds.
3. Scrub "CJ" literals: `master.blade.php:9`, `login_master.blade.php:10`, `login/footer.blade.php:13`, `Qs.php:29,66,118`; replace favicon + `login_cover.jpg`.
4. `UsersTableSeeder.php` — replace Super Admin with Nouman Asif (principal), strong password; delete/rotate all demo accounts; set librarian row decision (seeded type exists as string but `user_types` row commented out).
5. Disable public registration (`Auth::routes(['register' => false])`).
6. Replace States/LGAs seeders with Pakistani provinces/districts (or remove); fix phone placeholders (`+234` → `+92`).
7. Replace class types/classes with Nursery, KG, Class 1–10; remap `next_term_fees_*` keys and `Qs::getMarkType()` codes; replace subjects + dorm names; confirm grade bands.
8. Currency: replace Naira "N" labels in payment create/edit views; add a currency label/format (Rs/PKR) — amounts are bare numbers everywhere else.
9. Decide library: `BookController`/`BookRequestController` exist but have **no routes** — either wire routes or remove.
10. Enforce RULES-KEPT.md #2 (teacher sees only own class) — not currently enforced by middleware or query scoping.
11. Confirm no noticeboard/attendance modules exist — they must be built new if Sunrise needs them (only a display-only calendar widget exists on the dashboard).
