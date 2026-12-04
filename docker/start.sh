#!/bin/sh
# Sunrise School System — Render container start script.
# Starts php-fpm (background) and nginx (foreground).
#
# NOTE: migrations are deliberately NOT run here. They are run from the VM
# (php artisan migrate --force) against the Supabase session-mode connection
# before/after deploy — never from a web container boot.
set -e

# --- Port ---------------------------------------------------------------
# Render injects $PORT (default 10000) and routes traffic + health checks
# to it. nginx.conf ships with "listen 80;" as a local-dev default; rewrite
# it to $PORT at boot. (EXPOSE in the Dockerfile is only metadata — the
# listen socket is what actually matters.)
NGINX_PORT="${PORT:-80}"
sed -i "s/listen 80;/listen ${NGINX_PORT};/" /etc/nginx/sites-enabled/default

# --- Laravel caches ------------------------------------------------------
# Env vars exist only at runtime, so caches are built here, not at build time.
# package:discover: the Dockerfile builds with `composer install --no-scripts`,
# so the post-autoload-dump package:discover never ran at build time. Run it
# explicitly so package providers (dompdf, cors, ...) are registered.
php artisan package:discover --ansi || echo "WARNING: package:discover failed — continuing"

# config:cache / view:cache are best-effort: if one fails (e.g. a Blade
# compile error in a rarely-used view) the container must still boot, so a
# failure only warns and clears any half-written config cache.
php artisan config:cache || { echo "WARNING: config:cache failed — continuing uncached"; rm -f bootstrap/cache/config.php; }
php artisan view:cache || echo "WARNING: view:cache failed — continuing uncached"

# NOTE: route:cache is DELIBERATELY NOT run here. routes/api.php contains a
# Closure route (GET /api/user) and `php artisan route:cache` throws
# "Unable to prepare route [api/user] for serialization. Uses Closure."
# With `set -e` that would kill this script and the container would never
# start nginx. Route caching is a minor optimisation for an admin panel;
# if it is ever wanted, convert the api/user closure to a controller first.

# --- Start servers --------------------------------------------------------
php-fpm -t
php-fpm -D
exec nginx -g 'daemon off;'
