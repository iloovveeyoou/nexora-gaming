import { json, errorJson } from '../../../_lib/http.js';
import { getClientIp, logAudit, requireAdmin } from '../../../_lib/auth.js';

export async function onRequestDelete({ env, request, params }) {
  const session = await requireAdmin(env, request, { requireCsrf: true });
  const id = Number(params.id);
  if (!Number.isInteger(id) || id <= 0) return errorJson('Invalid category id', 400);

  const res = await env.DB.prepare('DELETE FROM categories WHERE id = ?').bind(id).run();
  if (!res.meta.changes) return errorJson('Category not found', 404);
  await logAudit(env.DB, session.email, 'CATEGORY_DELETE', `id:${id}`, getClientIp(request));
  return json({ ok: true });
}
