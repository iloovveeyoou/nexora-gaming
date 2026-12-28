import { json, readJsonBody } from '../../_lib/http.js';
import { getClientIp, logAudit, requireAdmin } from '../../_lib/auth.js';
import { cleanText } from '../../_lib/validate.js';

const ALLOWED_KEYS = new Set(['site_name', 'default_lang', 'announcement_en', 'announcement_ar']);

export async function onRequestGet({ env, request }) {
  await requireAdmin(env, request);
  const res = await env.DB.prepare('SELECT key, value FROM settings').all();
  const settings = {};
  for (const row of res.results || []) settings[row.key] = row.value;
  return json({ settings });
}

export async function onRequestPut({ env, request }) {
  const session = await requireAdmin(env, request, { requireCsrf: true });
  const raw = await readJsonBody(request);

  const updates = [];
  for (const [k, v] of Object.entries(raw)) {
    if (!ALLOWED_KEYS.has(k)) continue;
    let cleaned = cleanText(String(v ?? ''), k, { max: k === 'site_name' ? 60 : 180 });
    if (k === 'default_lang' && cleaned !== 'ar' && cleaned !== 'en') {
      cleaned = 'en';
    }
    updates.push(
      env.DB
        .prepare('INSERT INTO settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value')
        .bind(k, cleaned)
    );
  }

  if (updates.length) {
    await env.DB.batch(updates);
  }

  await logAudit(env.DB, session.email, 'SETTINGS_UPDATE', Object.keys(raw).filter((k) => ALLOWED_KEYS.has(k)).join(','), getClientIp(request));
  return json({ ok: true });
}
