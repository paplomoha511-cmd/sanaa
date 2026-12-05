// Admin only: stores one product photo in the database and returns its URL.
import { uploadPhoto } from '../lib/supabase.js';
import { json, sameOrigin, isAdmin } from '../lib/auth.js';

const MAX_BYTES = 4 * 1024 * 1024; // Vercel request bodies are capped at 4.5 MB
const TYPES = {
  'image/jpeg': { ext: 'jpg', ok: (b) => b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff },
  'image/png': { ext: 'png', ok: (b) => b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47 },
  'image/webp': { ext: 'webp', ok: (b) => b.toString('ascii', 0, 4) === 'RIFF' && b.toString('ascii', 8, 12) === 'WEBP' },
};

export async function POST(req) {
  if (!sameOrigin(req)) return json({ error: 'forbidden' }, 403);
  if (!isAdmin(req)) return json({ error: 'unauthorized' }, 401);

  const type = (req.headers.get('content-type') || '').split(';')[0].trim();
  const kind = TYPES[type];
  if (!kind) return json({ error: 'Format non accepté (JPG, PNG ou WEBP)' }, 415);

  const bytes = Buffer.from(await req.arrayBuffer());
  if (bytes.length === 0 || bytes.length > MAX_BYTES) return json({ error: 'Image trop lourde (4 Mo maximum)' }, 413);
  if (!kind.ok(bytes)) return json({ error: 'Ce fichier n’est pas une image valide' }, 415);

  try {
    return json({ url: await uploadPhoto(bytes, type) });
  } catch (e) {
    console.error(e);
    return json({ error: 'Échec de l’envoi de la photo' }, 502);
  }
}
