import { HttpError } from './http.js';

export const ALLOWED_PLATFORMS = new Set(['pc', 'ps5', 'ps4', 'ps3', 'ps2']);
export const ALLOWED_LICENSES = new Set(['free-to-play', 'open-source', 'freeware', 'included-free']);

export function cleanText(value, field, { required = false, min = 0, max = 200 } = {}) {
  const str = typeof value === 'string' ? value.trim() : '';
  if (required && !str) throw new HttpError(`${field} is required`, 400);
  if (str.length < min) throw new HttpError(`${field} is too short`, 400);
  if (str.length > max) throw new HttpError(`${field} exceeds maximum length (${max})`, 400);
  // Strip ASCII control characters (except newlines in summaries)
  return str.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '');
}

export function cleanSlug(value, field = 'slug') {
  const str = cleanText(value, field, { required: true, min: 2, max: 80 }).toLowerCase();
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(str)) {
    throw new HttpError(`${field} may only contain lowercase letters, numbers, and hyphens`, 400);
  }
  return str;
}

export function cleanEmail(value) {
  const str = cleanText(value, 'email', { required: true, min: 5, max: 160 }).toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(str)) {
    throw new HttpError('Invalid email address', 400);
  }
  return str;
}

export function cleanHttpsUrl(value, field, { required = false, allowMediaPath = false } = {}) {
  const str = typeof value === 'string' ? value.trim() : '';
  if (!str) {
    if (required) throw new HttpError(`${field} is required`, 400);
    return null;
  }
  if (str.length > 300) throw new HttpError(`${field} is too long`, 400);
  if (allowMediaPath && /^\/api\/media\/[a-zA-Z0-9._-]+$/.test(str)) {
    return str;
  }
  let parsed;
  try {
    parsed = new URL(str);
  } catch {
    throw new HttpError(`${field} must be a valid URL`, 400);
  }
  if (parsed.protocol !== 'https:') {
    throw new HttpError(`${field} must use https://`, 400);
  }
  return parsed.href;
}

export function validateGamePayload(input) {
  const title = cleanText(input.title, 'title', { required: true, min: 1, max: 100 });
  const title_ar = cleanText(input.title_ar, 'title_ar', { max: 100 });
  const slug = cleanSlug(input.slug, 'slug');
  const primary_platform = cleanText(input.primary_platform, 'primary_platform', { required: true }).toLowerCase();
  if (!ALLOWED_PLATFORMS.has(primary_platform)) {
    throw new HttpError('Invalid primary_platform', 400);
  }

  let platforms = [primary_platform];
  if (Array.isArray(input.platforms) && input.platforms.length) {
    const filtered = [...new Set(
      input.platforms
        .map((p) => String(p || '').trim().toLowerCase())
        .filter((p) => ALLOWED_PLATFORMS.has(p))
    )];
    if (filtered.length) platforms = filtered;
  }
  if (!platforms.includes(primary_platform)) platforms.unshift(primary_platform);

  const genre = cleanSlug(input.genre, 'genre');
  const license_type = cleanText(input.license_type, 'license_type', { required: true }).toLowerCase();
  if (!ALLOWED_LICENSES.has(license_type)) {
    throw new HttpError('Invalid license_type', 400);
  }

  const developer = cleanText(input.developer, 'developer', { required: true, max: 80 });
  let release_year = null;
  if (input.release_year !== null && input.release_year !== undefined && input.release_year !== '') {
    const yr = Number(input.release_year);
    if (!Number.isInteger(yr) || yr < 1990 || yr > 2035) {
      throw new HttpError('release_year must be an integer between 1990 and 2035', 400);
    }
    release_year = yr;
  }

  const source_label = cleanText(input.source_label, 'source_label', { required: true, max: 60 });
  const official_url = cleanHttpsUrl(input.official_url, 'official_url', { required: true });
  const cover_url = cleanHttpsUrl(input.cover_url, 'cover_url', { required: false, allowMediaPath: true });
  const summary = cleanText(input.summary, 'summary', { required: true, max: 400 });
  const summary_ar = cleanText(input.summary_ar, 'summary_ar', { max: 400 });
  const featured = input.featured ? 1 : 0;
  const published = input.published === false ? 0 : 1;

  return {
    title,
    title_ar,
    slug,
    primary_platform,
    platforms_json: JSON.stringify(platforms),
    genre,
    license_type,
    developer,
    release_year,
    source_label,
    official_url,
    cover_url,
    summary,
    summary_ar,
    featured,
    published
  };
}
