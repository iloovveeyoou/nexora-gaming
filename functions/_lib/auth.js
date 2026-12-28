import { randomToken, sha256Hex, timingSafeEqualHex } from './crypto.js';
import { HttpError } from './http.js';

export const SESSION_COOKIE = 'nexora_session';
const SESSION_TTL_SECONDS = 60 * 60 * 12; // 12 hours

export function getClientIp(request) {
  return (
    request.headers.get('CF-Connecting-IP') ||
    request.headers.get('X-Forwarded-For')?.split(',')[0]?.trim() ||
    'unknown'
  );
}

export function parseCookies(headerValue) {
  const out = {};
  if (!headerValue) return out;
  for (const part of headerValue.split(';')) {
    const idx = part.indexOf('=');
    if (idx === -1) continue;
    const k = part.slice(0, idx).trim();
    const v = part.slice(idx + 1).trim();
    if (k) out[k] = decodeURIComponent(v);
  }
  return out;
}

export function buildSessionCookie(token, request) {
  const isHttps = new URL(request.url).protocol === 'https:';
  const parts = [
    `${SESSION_COOKIE}=${encodeURIComponent(token)}`,
    'Path=/',
    'HttpOnly',
    'SameSite=Strict',
    `Max-Age=${SESSION_TTL_SECONDS}`
  ];
  if (isHttps) parts.push('Secure');
  return parts.join('; ');
}

export function clearSessionCookie(request) {
  const isHttps = new URL(request.url).protocol === 'https:';
  const parts = [
    `${SESSION_COOKIE}=`,
    'Path=/',
    'HttpOnly',
    'SameSite=Strict',
    'Max-Age=0'
  ];
  if (isHttps) parts.push('Secure');
  return parts.join('; ');
}

export function assertSameOrigin(request) {
  const origin = request.headers.get('Origin');
  if (!origin) return;
  const reqOrigin = new URL(request.url).origin;
  if (origin !== reqOrigin) {
    throw new HttpError('Cross-origin request blocked', 403);
  }
}

export async function createSession(db, userId) {
  const token = randomToken(32);
  const csrfToken = randomToken(24);
  const tokenHash = await sha256Hex(token);
  const csrfHash = await sha256Hex(csrfToken);
  const expiresAt = Math.floor(Date.now() / 1000) + SESSION_TTL_SECONDS;

  // Opportunistic expired session cleanup
  await db.prepare('DELETE FROM sessions WHERE expires_at < ?').bind(Math.floor(Date.now() / 1000)).run();

  await db
    .prepare('INSERT INTO sessions (user_id, token_hash, csrf_hash, expires_at) VALUES (?, ?, ?, ?)')
    .bind(userId, tokenHash, csrfHash, expiresAt)
    .run();

  return { token, csrfToken, expiresAt };
}

export async function getSession(db, request) {
  const cookies = parseCookies(request.headers.get('Cookie'));
  const rawToken = cookies[SESSION_COOKIE];
  if (!rawToken || rawToken.length < 20) return null;

  const tokenHash = await sha256Hex(rawToken);
  const now = Math.floor(Date.now() / 1000);

  const row = await db
    .prepare(
      `SELECT s.id AS session_id, s.csrf_hash, s.expires_at,
              u.id AS user_id, u.email, u.role
       FROM sessions s
       JOIN users u ON u.id = s.user_id
       WHERE s.token_hash = ? AND s.expires_at > ?`
    )
    .bind(tokenHash, now)
    .first();

  return row || null;
}

export async function requireAdmin(env, request, { requireCsrf = false } = {}) {
  if (!env.DB) throw new HttpError('Database binding DB is not configured', 503);
  const session = await getSession(env.DB, request);
  if (!session) throw new HttpError('Authentication required', 401);
  if (session.role !== 'admin') throw new HttpError('Forbidden', 403);

  if (requireCsrf) {
    assertSameOrigin(request);
    const provided = request.headers.get('X-CSRF-Token') || '';
    if (!provided) throw new HttpError('Missing CSRF token', 403);
    const providedHash = await sha256Hex(provided);
    if (!timingSafeEqualHex(providedHash, session.csrf_hash)) {
      throw new HttpError('Invalid CSRF token', 403);
    }
  }
  return session;
}

export async function checkRateLimit(db, bucketKey, maxHits, windowSeconds) {
  const now = Math.floor(Date.now() / 1000);
  const existing = await db
    .prepare('SELECT hits, reset_at FROM rate_limits WHERE bucket_key = ?')
    .bind(bucketKey)
    .first();

  if (!existing || existing.reset_at <= now) {
    await db
      .prepare(
        'INSERT INTO rate_limits (bucket_key, hits, reset_at) VALUES (?, 1, ?) ON CONFLICT(bucket_key) DO UPDATE SET hits = 1, reset_at = excluded.reset_at'
      )
      .bind(bucketKey, now + windowSeconds)
      .run();
    return { allowed: true, remaining: maxHits - 1, retryAfter: 0 };
  }

  if (existing.hits >= maxHits) {
    return { allowed: false, remaining: 0, retryAfter: Math.max(1, existing.reset_at - now) };
  }

  await db
    .prepare('UPDATE rate_limits SET hits = hits + 1 WHERE bucket_key = ?')
    .bind(bucketKey)
    .run();

  return { allowed: true, remaining: maxHits - (existing.hits + 1), retryAfter: 0 };
}

export async function logAudit(db, actorEmail, action, target, ip) {
  const ipHint = ip && ip !== 'unknown' ? await sha256Hex(ip).then((h) => h.slice(0, 10)) : null;
  await db
    .prepare('INSERT INTO audit_logs (actor_email, action, target, ip_hint) VALUES (?, ?, ?, ?)')
    .bind(actorEmail || 'system', String(action).slice(0, 60), String(target || '').slice(0, 120), ipHint)
    .run();
}
