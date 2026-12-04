# Sunrise School System (lav_sms / Laravel 8) — Render Dockerfile
#
# Approach: PHP 8.0-fpm + nginx (NOT FrankenPHP).
# Why: composer.json requires PHP ^7.2||^8.0, so PHP 8.0 is the newest
# version guaranteed compatible with Laravel 8; FrankenPHP bundles PHP 8.2+,
# which Laravel 8 does not officially support. php-fpm + nginx is also the
# boring, well-understood shape on Render free tier (single container,
# no extra worker process needed — queue runs sync by default).
#
# Build: composer install --no-dev --optimize-autoloader
# Serve: nginx serves public/ and proxies PHP to php-fpm on 127.0.0.1:9000
# NOTE: migrations are NOT run here — they are run from the VM (see render.yaml).
# NOTE: no secrets are baked into this image; all config comes from Render env vars.

FROM php:8.0-fpm

# System deps: nginx + build tools + Postgres client libs for pdo_pgsql
RUN apt-get update && apt-get install -y --no-install-recommends \
        nginx \
        git \
        unzip \
        libpq-dev \
        libpng-dev \
        libjpeg-dev \
        libfreetype6-dev \
        libzip-dev \
        libonig-dev \
    && docker-php-ext-configure gd --with-freetype --with-jpeg \
    && docker-php-ext-install -j$(nproc) \
        pdo_pgsql \
        pgsql \
        mbstring \
        gd \
        zip \
        bcmath \
        opcache \
    && apt-get clean && rm -rf /var/lib/apt/lists/*

# Composer (from the official composer image — no composer install on the host)
COPY --from=composer:2 /usr/bin/composer /usr/bin/composer

WORKDIR /var/www/html

# Install PHP deps first (better layer caching)
COPY composer.json composer.lock ./
RUN composer install --no-dev --optimize-autoloader --no-interaction --no-scripts

# Copy the application
COPY . .

# nginx site config + start script
COPY docker/nginx.conf /etc/nginx/sites-available/default
COPY docker/start.sh /usr/local/bin/start.sh
RUN chmod +x /usr/local/bin/start.sh \
    && rm -f /etc/nginx/sites-enabled/default \
    && ln -s /etc/nginx/sites-available/default /etc/nginx/sites-enabled/default \
    && mkdir -p storage/framework/cache storage/framework/sessions storage/framework/views storage/logs bootstrap/cache \
    && chown -R www-data:www-data storage bootstrap/cache \
    && chmod -R 775 storage bootstrap/cache

# Render injects $PORT (default 10000) at runtime and routes traffic to it;
# docker/start.sh rewrites nginx's listen socket to $PORT at boot. EXPOSE
# here is metadata documenting that port (local fallback is 80 when $PORT
# is unset).
EXPOSE 10000

CMD ["/usr/local/bin/start.sh"]
