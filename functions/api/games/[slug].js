import { json, errorJson, serializeGame } from '../../_lib/http.js';

export async function onRequestGet({ env, params }) {
  if (!env.DB) return errorJson('Database binding DB is not configured', 503);
  const slug = String(params.slug || '').toLowerCase();
  if (!/^[a-z0-9-]{2,80}$/.test(slug)) return errorJson('Invalid game slug', 400);

  const row = await env.DB.prepare('SELECT * FROM games WHERE slug = ? AND published = 1').bind(slug).first();
  if (!row) return errorJson('Game not found', 404);

  return json({ game: serializeGame(row) }, 200, {
    'Cache-Control': 'public, max-age=120, stale-while-revalidate=300'
  });
}
