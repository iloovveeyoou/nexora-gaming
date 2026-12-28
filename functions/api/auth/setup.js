import { json, errorJson, readJsonBody } from '../../_lib/http.js';
import { hashPassword, timingSafeEqualStr } from '../../_lib/crypto.js';
import {
  assertSameOrigin,
  buildSessionCookie,
  checkRateLimit,
  createSession,
  getClientIp,
  logAudit
} from '../../_lib/auth.js';
import { cleanEmail } from '../../_lib/validate.js';

export async function onRequestPost({ env, request }) {
  if (!env.DB) return errorJson('Database binding DB is not configured', 503);
  assertSameOrigin(request);

  const ip = getClientIp(request);
  const rl = await checkRateLimit(env.DB, `setup:${ip}`, 5, 3600);
  if (!rl.allowed) {
    return errorJson('Too many setup attempts. Try again later.', 429, { 'Retry-After': String(rl.retryAfter) });
  }

  const configuredToken = String(env.SETUP_TOKEN || '');
  if (configuredToken.length < 16) {
    return errorJson('SETUP_TOKEN environment secret is not configured (min 16 chars).', 503);
  }

  const countRow = await env.DB.prepare('SELECT COUNT(*) AS cnt FROM users').first();
  if (Number(countRow?.cnt || 0) > 0) {
    return errorJson('Initial setup is already completed.', 409);
  }

  const body = await readJsonBody(request);
  const providedToken = String(body.setup_token || '');
  if (!timingSafeEqualStr(providedToken, configuredToken)) {
    return errorJson('Invalid setup token.', 403);
  }

  const email = cleanEmail(body.email);
  const password = String(body.password || '');
  if (password.length < 12 || password.length > 128) {
    return errorJson('Password must be between 12 and 128 characters.', 400);
  }

  const { hash, salt } = await hashPassword(password);
  const insert = await env.DB
    .prepare('INSERT INTO users (email, password_hash, password_salt, role) VALUES (?, ?, ?, ?)')
    .bind(email, hash, salt, 'admin')
    .run();

  const userId = insert.meta.last_row_id;
  const session = await createSession(env.DB, userId);
  await logAudit(env.DB, email, 'ADMIN_SETUP', `user:${userId}`, ip);

  return json(
    {
      user: { id: userId, email, role: 'admin' },
      csrf_token: session.csrfToken
    },
    201,
    { 'Set-Cookie': buildSessionCookie(session.token, request) }
  );
}
