/**
 * NEXORA v2 — Native Cloudflare Workers Entrypoint
 * Serves Static Assets via env.ASSETS and routes all /api/* endpoints to functions/.
 */
import { HttpError, errorJson } from './functions/_lib/http.js';

import * as apiGames from './functions/api/games.js';
import * as apiGameSlug from './functions/api/games/[slug].js';
import * as apiMeta from './functions/api/meta.js';
import * as apiMediaKey from './functions/api/media/[key].js';

import * as authStatus from './functions/api/auth/status.js';
import * as authSetup from './functions/api/auth/setup.js';
import * as authLogin from './functions/api/auth/login.js';
import * as authLogout from './functions/api/auth/logout.js';
import * as authMe from './functions/api/auth/me.js';

import * as adminGames from './functions/api/admin/games.js';
import * as adminGameId from './functions/api/admin/games/[id].js';
import * as adminCategories from './functions/api/admin/categories.js';
import * as adminCategoryId from './functions/api/admin/categories/[id].js';
import * as adminNews from './functions/api/admin/news.js';
import * as adminNewsId from './functions/api/admin/news/[id].js';
import * as adminSettings from './functions/api/admin/settings.js';
import * as adminAudit from './functions/api/admin/audit.js';
import * as adminUpload from './functions/api/admin/upload.js';

const SECURITY_HEADERS = {
  'Strict-Transport-Security': 'max-age=31536000; includeSubDomains; preload',
  'X-Content-Type-Options': 'nosniff',
  'X-Frame-Options': 'DENY',
  'Referrer-Policy': 'strict-origin-when-cross-origin',
  'Permissions-Policy': 'camera=(), microphone=(), geolocation=(), payment=(), usb=()',
  'Cross-Origin-Opener-Policy': 'same-origin',
  'Cross-Origin-Resource-Policy': 'same-origin',
  'Content-Security-Policy':
    "default-src 'self'; script-src 'self'; style-src 'self' https://fonts.googleapis.com; font-src 'self' https://fonts.gstatic.com; img-src 'self' data: https://shared.cloudflare.steamstatic.com https://cdn.akamai.steamstatic.com https://image.api.playstation.com; connect-src 'self'; base-uri 'self'; form-action 'self'; frame-ancestors 'none'; object-src 'none'; upgrade-insecure-requests"
};

function withSecurityHeaders(response, extra = {}) {
  const headers = new Headers(response.headers);
  for (const [k, v] of Object.entries(SECURITY_HEADERS)) {
    if (!headers.has(k)) headers.set(k, v);
  }
  for (const [k, v] of Object.entries(extra)) {
    headers.set(k, v);
  }
  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers
  });
}

function matchRoute(pathname) {
  const exact = {
    '/api/games': apiGames,
    '/api/meta': apiMeta,
    '/api/auth/status': authStatus,
    '/api/auth/setup': authSetup,
    '/api/auth/login': authLogin,
    '/api/auth/logout': authLogout,
    '/api/auth/me': authMe,
    '/api/admin/games': adminGames,
    '/api/admin/categories': adminCategories,
    '/api/admin/news': adminNews,
    '/api/admin/settings': adminSettings,
    '/api/admin/audit': adminAudit,
    '/api/admin/upload': adminUpload
  };
  if (exact[pathname]) return { mod: exact[pathname], params: {} };

  let m;
  if ((m = pathname.match(/^\/api\/games\/([^/]+)$/))) {
    return { mod: apiGameSlug, params: { slug: decodeURIComponent(m[1]) } };
  }
  if ((m = pathname.match(/^\/api\/media\/([^/]+)$/))) {
    return { mod: apiMediaKey, params: { key: decodeURIComponent(m[1]) } };
  }
  if ((m = pathname.match(/^\/api\/admin\/games\/([^/]+)$/))) {
    return { mod: adminGameId, params: { id: decodeURIComponent(m[1]) } };
  }
  if ((m = pathname.match(/^\/api\/admin\/categories\/([^/]+)$/))) {
    return { mod: adminCategoryId, params: { id: decodeURIComponent(m[1]) } };
  }
  if ((m = pathname.match(/^\/api\/admin\/news\/([^/]+)$/))) {
    return { mod: adminNewsId, params: { id: decodeURIComponent(m[1]) } };
  }
  return null;
}

const METHOD_MAP = {
  GET: 'onRequestGet',
  POST: 'onRequestPost',
  PUT: 'onRequestPut',
  PATCH: 'onRequestPatch',
  DELETE: 'onRequestDelete'
};

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    const { pathname } = url;

    try {
      // Clean /admin route handling with strict no-store / noindex
      if (pathname === '/admin' || pathname === '/admin/' || pathname === '/admin.html') {
        const assetUrl = new URL('/admin.html', url.origin);
        const res = await env.ASSETS.fetch(new Request(assetUrl.toString(), request));
        return withSecurityHeaders(res, {
          'Cache-Control': 'no-store',
          'X-Robots-Tag': 'noindex, nofollow'
        });
      }

      // API routing
      if (pathname.startsWith('/api/')) {
        const route = matchRoute(pathname);
        if (!route) return withSecurityHeaders(errorJson('Endpoint not found', 404));

        const handlerName = METHOD_MAP[request.method.toUpperCase()];
        const handler = handlerName ? route.mod[handlerName] : null;
        if (typeof handler !== 'function') {
          return withSecurityHeaders(errorJson('Method not allowed', 405));
        }

        const res = await handler({ request, env, ctx, params: route.params });
        return withSecurityHeaders(res);
      }

      // Block direct access to internal config/source paths if ever requested
      if (
        pathname.startsWith('/migrations/') ||
        pathname.startsWith('/functions/') ||
        pathname === '/wrangler.jsonc' ||
        pathname === '/package.json'
      ) {
        return withSecurityHeaders(new Response('Not Found', { status: 404 }));
      }

      const assetRes = await env.ASSETS.fetch(request);
      return withSecurityHeaders(assetRes);
    } catch (err) {
      if (err instanceof HttpError) {
        return withSecurityHeaders(errorJson(err.message, err.status));
      }
      console.error(
        JSON.stringify({
          level: 'error',
          path: pathname,
          method: request.method,
          message: String(err?.message || err)
        })
      );
      if (pathname.startsWith('/api/')) {
        return withSecurityHeaders(errorJson('Internal server error', 500));
      }
      return withSecurityHeaders(new Response('Internal server error', { status: 500 }));
    }
  }
};
