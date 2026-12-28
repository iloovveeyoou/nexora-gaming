import { json, errorJson, readJsonBody } from '../../../_lib/http.js';
import { checkRateLimit, getClientIp, logAudit, requireAdmin } from '../../../_lib/auth.js';
import { validateGamePayload } from '../../../_lib/validate.js';

function parseId(raw) {
  const id = Number(raw);
  return Number.isInteger(id) && id > 0 ? id : null;
}

export async function onRequestPatch({ env, request, params }) {
  const session = await requireAdmin(env, request, { requireCsrf: true });
  const id = parseId(params.id);
  if (!id) return errorJson('Invalid game id', 400);

  const rl = await checkRateLimit(env.DB, `admin-write:${session.user_id}`, 60, 60);
  if (!rl.allowed) return errorJson('Rate limit exceeded', 429);

  const raw = await readJsonBody(request);
  const g = validateGamePayload(raw);

  let result;
  try {
    result = await env.DB
      .prepare(
        `UPDATE games SET
          slug = ?, title = ?, title_ar = ?, primary_platform = ?, platforms_json = ?,
          genre = ?, license_type = ?, developer = ?, release_year = ?, source_label = ?,
          official_url = ?, cover_url = ?, summary = ?, summary_ar = ?,
          featured = ?, published = ?, updated_at = strftime('%Y-%m-%dT%H:%M:%SZ', 'now')
         WHERE id = ?`
      )
      .bind(
        g.slug, g.title, g.title_ar, g.primary_platform, g.platforms_json,
        g.genre, g.license_type, g.developer, g.release_year, g.source_label,
        g.official_url, g.cover_url, g.summary, g.summary_ar,
        g.featured, g.published, id
      )
      .run();
  } catch (err) {
    if (String(err?.message || '').includes('UNIQUE')) {
      return errorJson('Another game already uses that slug.', 409);
    }
    throw err;
  }

  if (!result.meta.changes) return errorJson('Game not found', 404);
  await logAudit(env.DB, session.email, 'GAME_UPDATE', `${id}:${g.slug}`, getClientIp(request));
  return json({ ok: true, id });
}

export async function onRequestDelete({ env, request, params }) {
  const session = await requireAdmin(env, request, { requireCsrf: true });
  const id = parseId(params.id);
  if (!id) return errorJson('Invalid game id', 400);

  const result = await env.DB.prepare('DELETE FROM games WHERE id = ?').bind(id).run();
  if (!result.meta.changes) return errorJson('Game not found', 404);
  await logAudit(env.DB, session.email, 'GAME_DELETE', `id:${id}`, getClientIp(request));
  return json({ ok: true });
}
