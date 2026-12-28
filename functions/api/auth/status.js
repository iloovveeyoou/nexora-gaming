import { json, errorJson } from '../../_lib/http.js';

export async function onRequestGet({ env }) {
  if (!env.DB) return errorJson('Database binding DB is not configured', 503);
  const row = await env.DB.prepare('SELECT COUNT(*) AS cnt FROM users').first();
  return json({ needs_setup: Number(row?.cnt || 0) === 0 });
}
