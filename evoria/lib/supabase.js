// Accès Supabase côté serveur uniquement.
// Clé publique + SERVER_TOKEN privé : les fonctions qui écrivent refusent tout appel sans le bon token.
// Le token n'existe que dans les variables d'environnement Vercel (la base garde son hash).
const BASE = (process.env.SUPABASE_URL || '').replace(/\/+$/, '');
const KEY = process.env.SUPABASE_PUBLISHABLE_KEY || '';
const TOKEN = process.env.SERVER_TOKEN || '';

// Lecture publique : URL + clé publique suffisent. Écriture : il faut aussi SERVER_TOKEN.
export function readConfigured() {
  return Boolean(BASE && KEY);
}

export function configured() {
  return Boolean(BASE && KEY && TOKEN.length >= 32);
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

export async function uploadPhoto(bytes, contentType) {
  const id = await rpc('evoria_add_photo', { p_mime: contentType, p_b64: bytes.toString('base64') }, { withToken: true });
  return `/api/photo?id=${id}`;
}
