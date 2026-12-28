import { errorJson } from '../../_lib/http.js';

const ALLOWED_KEY = /^[a-zA-Z0-9._-]{4,120}$/;

export async function onRequestGet({ env, params }) {
  if (!env.MEDIA_BUCKET) return errorJson('R2 storage is not configured', 503);
  const key = String(params.key || '');
  if (!ALLOWED_KEY.test(key)) return errorJson('Invalid media key', 400);

  const object = await env.MEDIA_BUCKET.get(key);
  if (!object) return errorJson('Not found', 404);

  const headers = new Headers();
  object.writeHttpMetadata(headers);
  if (!headers.get('Content-Type')) headers.set('Content-Type', 'application/octet-stream');
  headers.set('X-Content-Type-Options', 'nosniff');
  headers.set('Cache-Control', 'public, max-age=31536000, immutable');

  return new Response(object.body, { headers });
}
