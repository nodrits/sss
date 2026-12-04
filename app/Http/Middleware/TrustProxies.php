<?php

namespace App\Http\Middleware;

use Illuminate\Http\Request;
use Fideloper\Proxy\TrustProxies as Middleware;

class TrustProxies extends Middleware
{
    /**
     * The trusted proxies for this application.
     *
     * '*' = trust the calling IP (Render's edge + the Vercel rewrite proxy)
     * and honour its X-Forwarded-Proto / X-Forwarded-Host headers.
     *
     * REQUIRED for the Vercel rewrite setup: without this, Laravel sees
     * every request as plain http://sunrise-sms.onrender.com (the proxy's
     * view), so all generated URLs and the / -> /login redirect leak off
     * the public https://sunriseschools.vercel.app domain. Verified:
     * with $proxies null and no config/trustedproxy.php, fideloper/proxy
     * trusts NO proxy at all (vendor/fideloper/proxy/src/TrustProxies.php).
     *
     * @var array
     */
    protected $proxies = '*';

    /**
     * The headers that should be used to detect proxies.
     *
     * @var int
     */
    protected $headers = Request::HEADER_X_FORWARDED_ALL;
}
