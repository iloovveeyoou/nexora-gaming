import { json, errorJson, readJsonBody } from '../../_lib/http.js';
import { hashPassword, timingSafeEqualHex } from '../../_lib/crypto.js';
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
  const ipRl = await checkRateLimit(env.DB, `login-ip:${ip}`, 10, 900);
  if (!ipRl.allowed) {
    return errorJson('Too many login attempts. Please wait before retrying.', 429, {
      'Retry-After': String(ipRl.retryAfter)
    });
  }

  const body = await readJsonBody(request);
  const email = cleanEmail(body.email);
  const password = String(body.password || '');
  if (!password || password.length > 128) {
    return errorJson('Invalid email or password.', 401);
  }

  const emailRl = await checkRateLimit(env.DB, `login-email:${email}`, 6, 900);
  if (!emailRl.allowed) {
    return errorJson('Account temporarily locked due to repeated attempts.', 429, {
      'Retry-After': String(emailRl.retryAfter)
    });
  }

  const user = await env.DB
    .prepare('SELECT id, email, password_hash, password_salt, role FROM users WHERE email = ?')
    .bind(email)
    .first();

  // Always compute PBKDF2 to minimize user-enumeration timing leaks
  const dummySalt = '00112233445566778899aabbccddeeff';
  const computed = await hashPassword(password, user ? user.password_salt : dummySalt);
  const valid = user ? timingSafeEqualHex(computed.hash, user.password_hash) : false;

  if (!user || !valid) {
    await logAudit(env.DB, email, 'LOGIN_FAILED', 'auth', ip);
    return errorJson('Invalid email or password.', 401);
  }

  // Clear email rate limit on successful auth
  await env.DB.prepare('DELETE FROM rate_limits WHERE bucket_key = ?').bind(`login-email:${email}`).run();

  const session = await createSession(env.DB, user.id);
  await logAudit(env.DB, user.email, 'LOGIN_SUCCESS', `session:${session.expiresAt}`, ip);

  return json(
    {
      user: { id: user.id, email: user.email, role: user.role },
      csrf_token: session.csrfToken
    },
    200,
    { 'Set-Cookie': buildSessionCookie(session.token, request) }
  );
}
