# Sunrise lav_sms — SETUP (reproducible install steps)

> STATUS 5 Dec 2026: the lav_sms repo content failed an execution-risk check.
> NOTHING below has been run yet. Do NOT run `composer install`, `php artisan`,
> or any command inside the repo until the user explicitly approves processing
> this code. This file documents the steps so the build can start immediately
> after approval.

## 1. Working copy
- Fresh clone: `git clone https://github.com/4jean/lav_sms ~/workspace/sunrise-lav-sms`
- Reference-only copy (pristine, do not modify): `~/workspace/lav-sms-inspect`
- Upstream: https://github.com/4jean/lav_sms — Laravel 8, MIT license.

## 2. PHP 8.0 + Composer on this VM (Ubuntu 24.04)
> ✅ **DONE — 5 Dec 2026.** PHP 8.0.30 (cli, NTS, built 19 Nov 2026) from ondrej/php
> PPA (package 1:8.0.30-31+ubuntu24.04.1+deb.sury.org+1); `php` and `php8.0`
> both resolve to 8.0.30. Composer 2.11.3 (2026-11-24) at
> `$HOME/.local/bin/composer`, verified working (`composer --version` in a
> login shell). All 11 required extensions present: pdo_pgsql, mbstring, xml,
> curl, zip, bcmath, gd, tokenizer, fileinfo, dom, intl (plus pdo_mysql, pgsql).
> **Deviations from the steps below:**
> 1. `add-apt-repository -y ppa:ondrej/php` FAILS on this VM: the stock
>    `/etc/apt/sources.list.d/ubuntu.sources` is owned by `nobody:nogroup`
>    and immutable (chown/chmod/append all "Operation not permitted"), and
>    `add-apt-repository` rewrites it on save. Workaround used: wrote the PPA
>    manually to `/etc/apt/sources.list.d/ondrej-ubuntu-php-noble.sources`
>    (DEB822, `Signed-By: /etc/apt/keyrings/ondrej-php.gpg`) with both PPA
>    signing keys fetched from keyserver.ubuntu.com — new key
>    `B8DC7E53946656EFBCE4C1DD71DAEAAB4AD4CAB6` (fingerprint verified against
>    the Launchpad API) and legacy key `14AA40EC0831756756D7F66C4F4EA0AAE5267A6C`
>    — then `chmod 644` on the keyring (apt's `_apt` user could not read the
>    default 660) and `apt update`.
> 2. PHP's own HTTPS is broken in this sandbox: `php -r copy('https://…')`
>    and the Composer installer both fail with OpenSSL "wrong version number".
>    curl works fine. So: installer + phar were fetched with curl instead.
>    Installer SHA-384 verified against `composer.github.io/installer.sig`;
>    `composer.phar` 2.11.3 SHA-256 verified against getcomposer.org's
>    published `.sha256sum` before install.
> 3. The installer could not download the phar (same PHP-HTTPS failure), so
>    `composer.phar` was downloaded directly with curl to
>    `$HOME/.local/bin/composer` and `chmod +x`'d (hash-verified, see 2).
> 4. `~/.local/bin` was NOT on the default PATH in fresh shells, so
>    `export PATH="$HOME/.local/bin:$PATH"` was appended to `~/.bashrc` and
>    `~/.profile` (both files were created — they did not exist). Non-login
>    shells still need the full path or an explicit export.
> 5. The `php8.0` meta-package pulled in `apache2` + `libapache2-mod-php8.0`
>    as dependencies; services were not started (policy-rc.d denies it) —
>    harmless, CLI-only use. Composer warns about running as root
>    ("Do not run Composer as root"); the app-install step may need
>    `COMPOSER_ALLOW_SUPERUSER=1`.
> Re-run this section after a VM replacement (PPA source + keyring live in
> /etc and will NOT survive one; Composer + PATH export live under $HOME and will).

Ubuntu 24.04 ships PHP 8.3 by default; Laravel 8 targets PHP ^7.2||^8.0
(composer.json). PHP 8.1 is the fallback (watch for Laravel 8 deprecation
warnings under 8.1; 8.2/8.3 are NOT supported by Laravel 8).
```bash
sudo apt update
sudo apt install -y software-properties-common
sudo add-apt-repository -y ppa:ondrej/php
sudo apt update
sudo apt install -y php8.0 php8.0-cli php8.0-mbstring php8.0-xml php8.0-curl \
  php8.0-zip php8.0-bcmath php8.0-intl php8.0-pgsql php8.0-mysql \
  php8.0-gd php8.0-tokenizer php8.0-fileinfo php8.0-dom
php8.0 -v   # expect PHP 8.0.x
```
Composer (install to ~/.local/bin so VM replacements of /usr/local/bin don't matter):
```bash
php -r "copy('https://getcomposer.org/installer', 'composer-setup.php');"
php composer-setup.php --install-dir=$HOME/.local/bin --filename=composer
php -r "unlink('composer-setup.php');"
composer --version
```
NOTE: VM replacements wipe /usr/local/bin and /tmp — keep Composer and any
tooling under $HOME. Re-run this section after a VM replacement.

## 3. App install (ONLY after approval)
```bash
cd ~/workspace/sunrise-lav-sms
cp .env.example .env
# edit .env: APP_NAME="Sunrise School System", APP_URL, DB_CONNECTION=pgsql
#   + Supabase host/port/database/username/password (from the .env in
#   ~/workspace/sunrise-school-erp/.env — NEVER print values)
composer install
php artisan key:generate
php artisan migrate --force
php artisan db:seed --force
php artisan serve --host=127.0.0.1 --port=8000
```
Verify: login pages render; seeded Super Admin / Teacher / Student / Parent
logins authenticate. Replace ALL weak seeder defaults before anything goes live.

## 4. Frontend assets
```bash
npm install && npm run dev   # or npm run prod (see package.json / webpack.mix.js)
```
Check whether compiled assets already exist under public/ first.

## 5. Vercel preview (ONLY after approval; NEVER production yet)
See VERCEL-ANALYSIS.md for the vercel-php route, vercel.json sketch,
session/storage handling and the exact production-swap steps.
