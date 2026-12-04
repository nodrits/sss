# Sunrise lav_sms — Security Verification DONE

Date: 2026-12-05 ~02:24 PKT. Project: sunrise-school-system (Supabase ref kzsbqbwazizzsqyewqvq).
Working copy: `~/workspace/sunrise-lav-sms/`.

## 1. Registration status — CLOSED

- `routes/web.php:3`: `Auth::routes(['register' => false]);`
- `php artisan route:list --name=register`: no routes match — the `register` route does not exist.
- Grep over `routes/` and `app/Http/Controllers/Auth/`: no other registration route. Only comment text mentions "register" (api.php, channels.php, VerificationController docblock).
- `resources/views/layouts/app.blade.php:47-48`: the Register link is wrapped in `@if (Route::has('register'))` — since the route does not exist, the link never renders.
- Note: `resources/views/auth/register.blade.php` still exists on disk but is unreachable (no route serves it). No fix needed; no change made.
- **Result: open registration is disabled. No fix was required.**

## 2. Users table verification (post-seed, via Supabase Management API)

`MIGRATE-SEED-DONE.md` appeared at ~02:23 PKT; verification ran immediately after.

| check | result |
|---|---|
| Total users | **1** |
| User | id 1 — Nouman Asif, nodrits@gmail.com, username `nouman`, user_type `super_admin` |
| Demo accounts (cj@cj.com, admin@admin.com, teacher@teacher.com, parent@parent.com, accountant@accountant.com) | **0** |
| Factory/demo-like accounts (username/email containing demo/factory) | **0** |

**Demo accounts deleted: none — none existed. Nothing was deleted.**

## 3. Principal password status

- **Principal password set via Management API SQL on 2026-12-05 ~02:24 PKT, value not recorded anywhere.**
- Strong random 24-character password generated in memory (mixed case, digits, symbols); never written to any file, never passed as a CLI argument, never printed.
- Stored as a bcrypt hash (cost 10, Laravel `Hash::make`-compatible).
- Verified: local `password_verify` returned true, and the hash stored in Supabase matches the generated hash (boolean comparison only — no hash or password value printed or logged).
- User count re-checked after the update: still exactly 1 (`nodrits@gmail.com`).

## 4. Password-change route (user can change his own password later)

- **PUT `/my_account/change_password`** — route name `my_account.change_pass`
- Controller: `App\Http\Controllers\MyAccountController@change_pass` (verifies current password, then `Hash::make`s the new one)
- UI: My Account page (`GET /my_account`, route `my_account`) has a "Change Password" tab with a form posting to `my_account.change_pass` (`resources/views/pages/support_team/my_account.blade.php`).
- Password-reset-by-email routes also exist (`password.email` / `password.reset`), standard Laravel auth.

## 5. Method deviation — tinker could not be used (documented, no blocker)

- `php artisan tinker` cannot reach the database from this VM: direct Postgres TCP to `db.kzsbqbwazizzsqyewqvq.supabase.co:5432` is blocked by the egress proxy ("received invalid response to SSL negotiation"), same as documented in `SETUP-READY.md`.
- All DB reads and the password update were therefore done via the Supabase Management API query endpoint (`POST /v1/projects/kzsbqbwazizzsqyewqvq/database/query`), using `SUPABASE_ACCESS_TOKEN` from `~/workspace/sunrise-school-erp/.env` (token value never printed). The endpoint is flaky (occasional IncompleteRead); retries succeed.
- No migrate/seed was run. No accounts were created. No git push. No Vercel / old-site / old-Supabase contact. No secrets printed in this file or any output.

## 6. Blockers

**None.** Registration closed, exactly one user (the principal), no demo accounts, principal password set (value unrecorded by design), in-app password change available.
