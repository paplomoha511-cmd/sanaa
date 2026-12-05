// Admin uniquement : remplace réglages, collections et produits.
import { rpc } from '../lib/supabase.js';
import { json, sameOrigin, isAdmin } from '../lib/auth.js';
import { cleanSiteData } from '../lib/validate.js';

const MAX_BODY = 600 * 1024;

export async function POST(req) {
  if (!sameOrigin(req)) return json({ error: 'forbidden' }, 403);
  if (!isAdmin(req)) return json({ error: 'unauthorized' }, 401);

  const raw = await req.text();
  if (raw.length > MAX_BODY) return json({ error: 'Données trop volumineuses' }, 413);

  let cleaned;
  try {
    cleaned = cleanSiteData(JSON.parse(raw).data);
  } catch (e) {
    return json({ error: e instanceof SyntaxError ? 'bad request' : e.message }, 400);
  }

  try {
    await rpc('evoria_save_site', { p_settings: cleaned.settings, p_collections: cleaned.collections }, { withToken: true });
  } catch (e) {
    console.error(e);
    return json({ error: 'database error' }, 502);
  }
  return json({ ok: true, data: cleaned });
}
