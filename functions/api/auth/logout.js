import { json, errorJson } from '../../_lib/http.js';
import {
  clearSessionCookie,
  getClientIp,
  logAudit,
  requireAdmin
} from '../../_lib/auth.js';

export async function onRequestPost({ env, request }) {
  if (!env.DB) return errorJson('Database binding DB is not configured', 503);
  const session = await requireAdmin(env, request, { requireCsrf: true });
  await env.DB.prepare('DELETE FROM sessions WHERE id = ?').bind(session.session_id).run();
  await logAudit(env.DB, session.email, 'LOGOUT', `session:${session.session_id}`, getClientIp(request));
  return json({ ok: true }, 200, { 'Set-Cookie': clearSessionCookie(request) });
}
