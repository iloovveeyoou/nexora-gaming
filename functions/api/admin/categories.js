import { json, readJsonBody } from '../../_lib/http.js';
import { getClientIp, logAudit, requireAdmin } from '../../_lib/auth.js';
import { cleanSlug, cleanText } from '../../_lib/validate.js';

export async function onRequestGet({ env, request }) {
  await requireAdmin(env, request);
  const res = await env.DB.prepare('SELECT id, slug, name_en, name_ar FROM categories ORDER BY name_en ASC').all();
  return json({ categories: res.results || [] });
}

export async function onRequestPost({ env, request }) {
  const session = await requireAdmin(env, request, { requireCsrf: true });
  const raw = await readJsonBody(request);
  const slug = cleanSlug(raw.slug, 'slug');
  const name_en = cleanText(raw.name_en, 'name_en', { required: true, max: 50 });
  const name_ar = cleanText(raw.name_ar, 'name_ar', { required: true, max: 50 });

  try {
    const res = await env.DB
      .prepare('INSERT INTO categories (slug, name_en, name_ar) VALUES (?, ?, ?)')
      .bind(slug, name_en, name_ar)
      .run();
    await logAudit(env.DB, session.email, 'CATEGORY_CREATE', slug, getClientIp(request));
    return json({ id: res.meta.last_row_id, slug }, 201);
  } catch (err) {
    if (String(err?.message || '').includes('UNIQUE')) {
      return json({ error: 'Category slug already exists.' }, 409);
    }
    throw err;
  }
}
