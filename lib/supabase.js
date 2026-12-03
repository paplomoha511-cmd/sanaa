// Server-only Supabase access. The secret key never reaches the browser.
const BASE = (process.env.SUPABASE_URL || '').replace(/\/+$/, '');
const KEY = process.env.SUPABASE_SECRET_KEY || '';

export const BUCKET = 'product-photos';
export const PUBLIC_PHOTO_PREFIX = `${BASE}/storage/v1/object/public/${BUCKET}/`;

export function configured() {
  return Boolean(BASE && KEY);
}

function headers(extra) {
  const h = { apikey: KEY, ...extra };
  // Legacy service_role keys are JWTs and also go in Authorization.
  // New sb_secret_ keys are sent in the apikey header only.
  if (KEY.startsWith('eyJ')) h.Authorization = `Bearer ${KEY}`;
  return h;
}

export async function rpc(name, args = {}) {
  const r = await fetch(`${BASE}/rest/v1/rpc/${name}`, {
    method: 'POST',
    headers: headers({ 'Content-Type': 'application/json' }),
    body: JSON.stringify(args),
  });
  const text = await r.text();
  if (!r.ok) throw new Error(`rpc ${name} failed: ${r.status} ${text.slice(0, 300)}`);
  return text ? JSON.parse(text) : null;
}

export async function uploadPhoto(path, bytes, contentType) {
  const r = await fetch(`${BASE}/storage/v1/object/${BUCKET}/${path}`, {
    method: 'POST',
    headers: headers({ 'Content-Type': contentType, 'x-upsert': 'false', 'Cache-Control': '31536000' }),
    body: bytes,
  });
  if (!r.ok) throw new Error(`upload failed: ${r.status} ${(await r.text()).slice(0, 300)}`);
  return PUBLIC_PHOTO_PREFIX + path;
}
