import { json, readJsonBody, serializeGame } from '../../_lib/http.js';
import { checkRateLimit, getClientIp, logAudit, requireAdmin } from '../../_lib/auth.js';
import { validateGamePayload } from '../../_lib/validate.js';

export async function onRequestGet({ env, request }) {
  await requireAdmin(env, request);
  const res = await env.DB.prepare('SELECT * FROM games ORDER BY updated_at DESC, title ASC LIMIT 500').all();
  return json({ games: (res.results || []).map(serializeGame) });
}

export async function onRequestPost({ env, request }) {
  const session = await requireAdmin(env, request, { requireCsrf: true });
  const ip = getClientIp(request);
  const rl = await checkRateLimit(env.DB, `admin-write:${session.user_id}`, 60, 60);
  if (!rl.allowed) return json({ error: 'Rate limit exceeded' }, 429);

  const raw = await readJsonBody(request);
  const g = validateGamePayload(raw);

  try {
    const result = await env.DB
      .prepare(
        `INSERT INTO games (
          slug, title, title_ar, primary_platform, platforms_json, genre, license_type,
          developer, release_year, source_label, official_url, cover_url, summary, summary_ar,
          featured, published
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      )
      .bind(
        g.slug, g.title, g.title_ar, g.primary_platform, g.platforms_json, g.genre, g.license_type,
        g.developer, g.release_year, g.source_label, g.official_url, g.cover_url, g.summary, g.summary_ar,
        g.featured, g.published
      )
      .run();

    await logAudit(env.DB, session.email, 'GAME_CREATE', g.slug, ip);
    return json({ id: result.meta.last_row_id, slug: g.slug }, 201);
  } catch (err) {
    if (String(err?.message || '').includes('UNIQUE')) {
      return json({ error: 'A game with that slug already exists.' }, 409);
    }
    throw err;
  }
}
