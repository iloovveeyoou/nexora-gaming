import { json } from '../../_lib/http.js';
import { requireAdmin } from '../../_lib/auth.js';

export async function onRequestGet({ env, request }) {
  await requireAdmin(env, request);
  const res = await env.DB
    .prepare('SELECT id, actor_email, action, target, ip_hint, created_at FROM audit_logs ORDER BY id DESC LIMIT 100')
    .all();
  return json({ logs: res.results || [] });
}
