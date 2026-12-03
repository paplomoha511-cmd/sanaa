import { json, sameOrigin, clearCookie } from '../lib/auth.js';

export function POST(req) {
  if (!sameOrigin(req)) return json({ error: 'forbidden' }, 403);
  return json({ ok: true }, 200, { 'Set-Cookie': clearCookie() });
}
