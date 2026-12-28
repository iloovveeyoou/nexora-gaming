import { json, errorJson } from '../_lib/http.js';

export async function onRequestGet({ env }) {
  if (!env.DB) return errorJson('Database binding DB is not configured', 503);

  const [catRes, newsRes, setRes] = await Promise.all([
    env.DB.prepare('SELECT id, slug, name_en, name_ar FROM categories ORDER BY name_en ASC').all(),
    env.DB.prepare('SELECT id, tag, title_en, title_ar, body_en, body_ar, official_url, published_at FROM news ORDER BY published_at DESC LIMIT 12').all(),
    env.DB.prepare('SELECT key, value FROM settings').all()
  ]);

  const settings = {};
  for (const row of setRes.results || []) {
    settings[row.key] = row.value;
  }

  return json(
    {
      categories: catRes.results || [],
      news: newsRes.results || [],
      settings
    },
    200,
    { 'Cache-Control': 'public, max-age=60, stale-while-revalidate=300' }
  );
}
