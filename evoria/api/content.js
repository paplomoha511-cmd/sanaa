// Public: the site's texts and products, read by every visitor.
import { rpc, readConfigured as configured } from '../lib/supabase.js';
import { json } from '../lib/auth.js';

export async function GET() {
  if (!configured()) return json({ error: 'server not configured' }, 503);
  try {
    const data = await rpc('evoria_get_site');
    // json() sends Cache-Control: no-store, so visitors always get the latest
    // saved version (a cached copy showed old products right after a save).
    return json(data);
  } catch (e) {
    console.error(e);
    return json({ error: 'database error' }, 502);
  }
}
