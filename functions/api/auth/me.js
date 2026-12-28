import { json } from '../../_lib/http.js';
import { randomToken, sha256Hex } from '../../_lib/crypto.js';
import { requireAdmin } from '../../_lib/auth.js';

export async function onRequestGet({ env, request }) {
  const session = await requireAdmin(env, request, { requireCsrf: false });
  // Rotate CSRF token on every session fetch so raw CSRF tokens are never stored at rest
  const csrfToken = randomToken(24);
  const csrfHash = await sha256Hex(csrfToken);
  await env.DB.prepare('UPDATE sessions SET csrf_hash = ? WHERE id = ?').bind(csrfHash, session.session_id).run();

  return json({
    user: { id: session.user_id, email: session.email, role: session.role },
    csrf_token: csrfToken
  });
}
