export function json(data, status = 200, extraHeaders = {}) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
      'X-Content-Type-Options': 'nosniff',
      ...extraHeaders
    }
  });
}

export function errorJson(message, status = 400, extraHeaders = {}) {
  return json({ error: message }, status, extraHeaders);
}

export async function readJsonBody(request, maxBytes = 32768) {
  const len = Number(request.headers.get('content-length') || '0');
  if (len > maxBytes) {
    throw new HttpError('Payload too large', 413);
  }
  const text = await request.text();
  if (text.length > maxBytes) {
    throw new HttpError('Payload too large', 413);
  }
  if (!text.trim()) {
    return {};
  }
  try {
    const parsed = JSON.parse(text);
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      throw new Error('Must be JSON object');
    }
    return parsed;
  } catch {
    throw new HttpError('Invalid JSON payload', 400);
  }
}

export class HttpError extends Error {
  constructor(message, status = 400) {
    super(message);
    this.status = status;
  }
}

export function serializeGame(row) {
  let platforms = [row.primary_platform];
  try {
    const parsed = JSON.parse(row.platforms_json || '[]');
    if (Array.isArray(parsed) && parsed.length) platforms = parsed;
  } catch {
    // Fallback to primary_platform
  }
  return {
    id: row.id,
    slug: row.slug,
    title: row.title,
    title_ar: row.title_ar || '',
    primary_platform: row.primary_platform,
    platforms,
    genre: row.genre,
    license_type: row.license_type,
    developer: row.developer,
    release_year: row.release_year,
    source_label: row.source_label,
    official_url: row.official_url,
    cover_url: row.cover_url || null,
    summary: row.summary,
    summary_ar: row.summary_ar || '',
    featured: Boolean(row.featured),
    published: Boolean(row.published),
    created_at: row.created_at,
    updated_at: row.updated_at
  };
}
