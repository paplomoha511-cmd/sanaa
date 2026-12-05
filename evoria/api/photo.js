// Public: serves one product photo stored in the database.
import { rpc, readConfigured as configured } from '../lib/supabase.js';

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;

export async function GET(req) {
  const id = new URL(req.url).searchParams.get('id') || '';
  if (!UUID.test(id) || !configured()) return new Response('not found', { status: 404 });
  try {
    const rows = await rpc('evoria_get_photo', { p_id: id });
    if (!rows || !rows.length) return new Response('not found', { status: 404 });
    return new Response(Buffer.from(rows[0].b64, 'base64'), {
      headers: {
        'Content-Type': rows[0].mime,
        // A photo id never changes content, so browsers and the CDN can keep it.
        'Cache-Control': 'public, max-age=31536000, immutable',
        'X-Content-Type-Options': 'nosniff',
      },
    });
  } catch (e) {
    console.error(e);
    return new Response('error', { status: 502 });
  }
}
