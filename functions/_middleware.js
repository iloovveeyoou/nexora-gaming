import { HttpError, errorJson } from './_lib/http.js';

const SECURITY_HEADERS = {
  'Strict-Transport-Security': 'max-age=31536000; includeSubDomains; preload',
  'X-Content-Type-Options': 'nosniff',
  'X-Frame-Options': 'DENY',
  'Referrer-Policy': 'strict-origin-when-cross-origin',
  'Permissions-Policy': 'camera=(), microphone=(), geolocation=(), payment=(), usb=()',
  'Cross-Origin-Opener-Policy': 'same-origin',
  'Cross-Origin-Resource-Policy': 'same-origin'
};

export async function onRequest(context) {
  const { request, next } = context;
  const url = new URL(request.url);
  const isApi = url.pathname.startsWith('/api/');

  try {
    const response = await next();
    const headers = new Headers(response.headers);
    for (const [k, v] of Object.entries(SECURITY_HEADERS)) {
      if (!headers.has(k)) headers.set(k, v);
    }
    return new Response(response.body, {
      status: response.status,
      statusText: response.statusText,
      headers
    });
  } catch (err) {
    if (err instanceof HttpError) {
      return errorJson(err.message, err.status, SECURITY_HEADERS);
    }
    console.error('Unhandled error:', JSON.stringify({ path: url.pathname, method: request.method, msg: String(err?.message || err) }));
    if (isApi) {
      return errorJson('Internal server error', 500, SECURITY_HEADERS);
    }
    return new Response('Internal server error', { status: 500, headers: SECURITY_HEADERS });
  }
}
