import { json, errorJson } from '../../_lib/http.js';
import { randomToken } from '../../_lib/crypto.js';
import { getClientIp, logAudit, requireAdmin } from '../../_lib/auth.js';

const MAX_BYTES = 4 * 1024 * 1024; // 4 MB
const MIME_TO_EXT = {
  'image/png': 'png',
  'image/jpeg': 'jpg',
  'image/webp': 'webp'
};

function matchesMagicBytes(bytes, mime) {
  if (mime === 'image/png') {
    return bytes.length >= 8 &&
      bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47;
  }
  if (mime === 'image/jpeg') {
    return bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
  }
  if (mime === 'image/webp') {
    return bytes.length >= 12 &&
      bytes[0] === 0x52 && bytes[1] === 0x49 && bytes[2] === 0x46 && bytes[3] === 0x46 &&
      bytes[8] === 0x57 && bytes[9] === 0x45 && bytes[10] === 0x42 && bytes[11] === 0x50;
  }
  return false;
}

export async function onRequestPost({ env, request }) {
  const session = await requireAdmin(env, request, { requireCsrf: true });
  if (!env.MEDIA_BUCKET) {
    return errorJson('R2 bucket binding MEDIA_BUCKET is not configured.', 503);
  }

  const form = await request.formData();
  const file = form.get('file');
  if (!file || typeof file === 'string') {
    return errorJson('Missing file field.', 400);
  }

  const ext = MIME_TO_EXT[file.type];
  if (!ext) {
    return errorJson('Only PNG, JPEG, and WebP images are allowed.', 415);
  }
  if (file.size > MAX_BYTES || file.size === 0) {
    return errorJson('Image must be between 1 byte and 4 MB.', 413);
  }

  const buffer = await file.arrayBuffer();
  const bytes = new Uint8Array(buffer);
  if (!matchesMagicBytes(bytes, file.type)) {
    return errorJson('Uploaded file content does not match its declared image type.', 400);
  }

  const key = `cover-${randomToken(12)}.${ext}`;
  await env.MEDIA_BUCKET.put(key, buffer, {
    httpMetadata: {
      contentType: file.type,
      cacheControl: 'public, max-age=31536000, immutable'
    }
  });

  await logAudit(env.DB, session.email, 'MEDIA_UPLOAD', key, getClientIp(request));
  return json({ key, url: `/api/media/${key}` }, 201);
}
