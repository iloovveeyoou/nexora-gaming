import { json, errorJson, serializeGame } from '../_lib/http.js';
import { ALLOWED_PLATFORMS, ALLOWED_LICENSES } from '../_lib/validate.js';

export async function onRequestGet({ env, request }) {
  if (!env.DB) return errorJson('Database binding DB is not configured', 503);

  const url = new URL(request.url);
  const platform = (url.searchParams.get('platform') || 'all').toLowerCase();
  const genre = (url.searchParams.get('genre') || 'all').toLowerCase();
  const license = (url.searchParams.get('license') || 'all').toLowerCase();
  const sort = (url.searchParams.get('sort') || 'featured').toLowerCase();
  const q = (url.searchParams.get('q') || '').trim().slice(0, 80).toLowerCase();
  const limit = Math.min(Math.max(parseInt(url.searchParams.get('limit') || '100', 10) || 100, 1), 200);
  const offset = Math.max(parseInt(url.searchParams.get('offset') || '0', 10) || 0, 0);

  const clauses = ['published = 1'];
  const binds = [];

  if (platform !== 'all') {
    if (!ALLOWED_PLATFORMS.has(platform)) return errorJson('Invalid platform filter', 400);
    clauses.push('(primary_platform = ? OR platforms_json LIKE ?)');
    binds.push(platform, `%"${platform}"%`);
  }

  if (genre !== 'all') {
    if (!/^[a-z0-9-]{2,40}$/.test(genre)) return errorJson('Invalid genre filter', 400);
    clauses.push('genre = ?');
    binds.push(genre);
  }

  if (license !== 'all') {
    if (!ALLOWED_LICENSES.has(license)) return errorJson('Invalid license filter', 400);
    clauses.push('license_type = ?');
    binds.push(license);
  }

  if (q) {
    const like = `%${q}%`;
    clauses.push('(LOWER(title) LIKE ? OR LOWER(title_ar) LIKE ? OR LOWER(developer) LIKE ? OR LOWER(summary) LIKE ? OR LOWER(summary_ar) LIKE ?)');
    binds.push(like, like, like, like, like);
  }

  const orderMap = {
    featured: 'featured DESC, title ASC',
    newest: 'COALESCE(release_year, 0) DESC, title ASC',
    title: 'title ASC',
    platform: 'primary_platform ASC, title ASC'
  };
  const orderBy = orderMap[sort] || orderMap.featured;

  const sql = `SELECT * FROM games WHERE ${clauses.join(' AND ')} ORDER BY ${orderBy} LIMIT ? OFFSET ?`;
  const result = await env.DB.prepare(sql).bind(...binds, limit, offset).all();
  const games = (result.results || []).map(serializeGame);

  return json({ games, count: games.length }, 200, {
    'Cache-Control': 'public, max-age=60, stale-while-revalidate=300'
  });
}
