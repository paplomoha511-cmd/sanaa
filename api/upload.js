// Admin only: uploads one product photo to Supabase Storage and returns its public URL.
import crypto from 'node:crypto';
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
  if (!kind) return json({ error: 'نوع الصورة غير مقبول (JPG / PNG / WEBP)' }, 415);

  const bytes = Buffer.from(await req.arrayBuffer());
  if (bytes.length === 0 || bytes.length > MAX_BYTES) return json({ error: 'حجم الصورة كبير بزاف (الحد 4MB)' }, 413);
  if (!kind.ok(bytes)) return json({ error: 'الملف ماشي صورة صالحة' }, 415);

  const path = `p/${Date.now()}-${crypto.randomBytes(6).toString('hex')}.${kind.ext}`;
  try {
    return json({ url: await uploadPhoto(path, bytes, type) });
  } catch (e) {
    console.error(e);
    return json({ error: 'فشل رفع الصورة' }, 502);
  }
}
