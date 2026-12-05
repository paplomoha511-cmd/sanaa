// Admin login. Password comes only from the ADMIN_PASSWORD env variable.
// After 5 wrong tries from the same IP, login is blocked for 15 minutes.
import { rpc, configured } from '../lib/supabase.js';
import { json, sameOrigin, passwordConfigured, passwordMatches, sessionCookie, clientIpHash } from '../lib/auth.js';

export async function POST(req) {
  if (!sameOrigin(req)) return json({ error: 'forbidden' }, 403);
  if (!configured() || !passwordConfigured()) {
    console.error('ADMIN_PASSWORD (min 8 chars), SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY or SERVER_TOKEN is missing');
    return json({ error: 'not_configured' }, 503);
  }

  let body;
  try {
    body = await req.json();
  } catch {
    return json({ error: 'bad request' }, 400);
  }

  const ip = clientIpHash(req);
  try {
    if (await rpc('evoria_login_blocked', { p_ip_hash: ip }, { withToken: true })) return json({ error: 'too_many' }, 429);
    const ok = passwordMatches(body && body.password);
    await rpc('evoria_login_record', { p_ip_hash: ip, p_ok: ok }, { withToken: true });
    if (!ok) return json({ error: 'wrong_password' }, 401);
  } catch (e) {
    console.error(e);
    return json({ error: 'database error' }, 502);
  }
  return json({ ok: true }, 200, { 'Set-Cookie': sessionCookie() });
}
