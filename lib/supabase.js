// Server-only Supabase access.
// Uses the public (publishable) key plus a private SERVER_TOKEN. The database
// functions that change data refuse any call without the right token, and the
// token exists only in Vercel's environment variables (the DB keeps its hash).
const BASE = (process.env.SUPABASE_URL || '').replace(/\/+$/, '');
const KEY = process.env.SUPABASE_PUBLISHABLE_KEY || '';
const TOKEN = process.env.SERVER_TOKEN || '';

export function configured() {
  return Boolean(BASE && KEY && TOKEN.length >= 32);
}

export function serverToken() {
  return TOKEN;
}

export async function rpc(name, args = {}, { withToken = false } = {}) {
  const body = withToken ? { p_token: TOKEN, ...args } : args;
  const r = await fetch(`${BASE}/rest/v1/rpc/${name}`, {
    method: 'POST',
    headers: { apikey: KEY, 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  const text = await r.text();
  if (!r.ok) throw new Error(`rpc ${name} failed: ${r.status} ${text.slice(0, 300)}`);
  return text ? JSON.parse(text) : null;
}

// Stores the photo in the database and returns the site URL that serves it.
export async function uploadPhoto(bytes, contentType) {
  const id = await rpc('add_photo', { p_mime: contentType, p_b64: bytes.toString('base64') }, { withToken: true });
  return `/api/photo?id=${id}`;
}
