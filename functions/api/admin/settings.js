import { json, readJsonBody, HttpError } from '../../_lib/http.js';
import { getClientIp, logAudit, requireAdmin } from '../../_lib/auth.js';
import { cleanHttpsUrl, cleanText } from '../../_lib/validate.js';

const TEXT_LIMITS = {
  site_name: 60,
  default_lang: 4,
  brand_tagline_en: 60,
  brand_tagline_ar: 60,
  announcement_en: 180,
  announcement_ar: 180,
  hero_eyebrow_en: 90,
  hero_eyebrow_ar: 90,
  hero_title_en: 90,
  hero_title_ar: 90,
  hero_desc_en: 300,
  hero_desc_ar: 300,
  hero_cta_en: 50,
  hero_cta_ar: 50,
  footer_copy_en: 160,
  footer_copy_ar: 160,
  legal_note_en: 350,
  legal_note_ar: 350,
  ad_top_banner_label: 100,
  ad_gate_1_title: 100,
  ad_gate_2_title: 100,
  ad_gate_3_title: 100
};

const URL_KEYS = new Set([
  'ad_top_banner_url',
  'ad_top_banner_img',
  'ad_gate_1_url',
  'ad_gate_1_img',
  'ad_gate_2_url',
  'ad_gate_2_img',
  'ad_gate_3_url',
  'ad_gate_3_img'
]);

export async function onRequestGet({ env, request }) {
  await requireAdmin(env, request);
  const res = await env.DB.prepare('SELECT key, value FROM settings').all();
  const settings = {};
  for (const row of res.results || []) settings[row.key] = row.value;
  return json({ settings });
}

export async function onRequestPut({ env, request }) {
  const session = await requireAdmin(env, request, { requireCsrf: true });
  const raw = await readJsonBody(request, 65536);

  const updates = [];
  const changed = [];

  for (const [k, v] of Object.entries(raw)) {
    let val = null;
    if (k in TEXT_LIMITS) {
      val = cleanText(String(v ?? ''), k, { max: TEXT_LIMITS[k] });
      if (k === 'default_lang' && val !== 'ar' && val !== 'en') val = 'en';
    } else if (URL_KEYS.has(k)) {
      const cleaned = cleanHttpsUrl(String(v ?? ''), k, { required: false, allowMediaPath: true });
      val = cleaned || '';
    } else if (k === 'gate_enabled') {
      val = String(v) === '0' ? '0' : '1';
    } else if (k === 'gate_steps') {
      const n = parseInt(String(v), 10);
      if (!Number.isInteger(n) || n < 1 || n > 5) throw new HttpError('gate_steps must be 1–5', 400);
      val = String(n);
    } else if (k === 'gate_seconds') {
      const n = parseInt(String(v), 10);
      if (!Number.isInteger(n) || n < 1 || n > 30) throw new HttpError('gate_seconds must be 1–30', 400);
      val = String(n);
    } else if (k === 'adsense_client') {
      const s = String(v ?? '').trim();
      if (s && !/^ca-pub-\d{10,20}$/.test(s)) throw new HttpError('Invalid AdSense Publisher ID', 400);
      val = s;
    } else if (k === 'adsense_slot_top' || k === 'adsense_slot_gate') {
      const s = String(v ?? '').trim();
      if (s && !/^\d{6,16}$/.test(s)) throw new HttpError(`Invalid ${k}`, 400);
      val = s;
    } else {
      continue;
    }

    changed.push(k);
    updates.push(
      env.DB
        .prepare('INSERT INTO settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value')
        .bind(k, val)
    );
  }

  if (updates.length) await env.DB.batch(updates);
  await logAudit(env.DB, session.email, 'SETTINGS_UPDATE', changed.slice(0, 12).join(','), getClientIp(request));
  return json({ ok: true });
}
