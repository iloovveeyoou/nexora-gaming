import { json, readJsonBody } from '../../_lib/http.js';
import { getClientIp, logAudit, requireAdmin } from '../../_lib/auth.js';
import { cleanHttpsUrl, cleanText } from '../../_lib/validate.js';

export async function onRequestGet({ env, request }) {
  await requireAdmin(env, request);
  const res = await env.DB
    .prepare('SELECT id, tag, title_en, title_ar, body_en, body_ar, official_url, published_at FROM news ORDER BY published_at DESC LIMIT 100')
    .all();
  return json({ news: res.results || [] });
}

export async function onRequestPost({ env, request }) {
  const session = await requireAdmin(env, request, { requireCsrf: true });
  const raw = await readJsonBody(request);
  const tag = cleanText(raw.tag || 'UPDATE', 'tag', { max: 30 }).toUpperCase();
  const title_en = cleanText(raw.title_en, 'title_en', { required: true, max: 140 });
  const title_ar = cleanText(raw.title_ar, 'title_ar', { max: 140 });
  const body_en = cleanText(raw.body_en, 'body_en', { required: true, max: 500 });
  const body_ar = cleanText(raw.body_ar, 'body_ar', { max: 500 });
  const official_url = cleanHttpsUrl(raw.official_url, 'official_url', { required: false });

  const res = await env.DB
    .prepare('INSERT INTO news (tag, title_en, title_ar, body_en, body_ar, official_url) VALUES (?, ?, ?, ?, ?, ?)')
    .bind(tag, title_en, title_ar, body_en, body_ar, official_url)
    .run();

  await logAudit(env.DB, session.email, 'NEWS_CREATE', title_en.slice(0, 60), getClientIp(request));
  return json({ id: res.meta.last_row_id }, 201);
}
