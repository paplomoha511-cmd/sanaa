import { PUBLIC_PHOTO_PREFIX } from './supabase.js';

const MODELS = new Set(['easel', 'combo', 'stand', 'laptop']);
const str = (v, max) => String(v ?? '').slice(0, max);

function safeHttpsUrl(v) {
  const s = str(v, 300).trim();
  return /^https:\/\/[^\s"'<>]+$/.test(s) ? s : '';
}

function photoAllowed(url) {
  if (typeof url !== 'string') return false;
  if (/^\/img\/[a-z0-9_-]+\.jpg$/.test(url)) return true; // bundled default photos
  return url.startsWith(PUBLIC_PHOTO_PREFIX) && /^[A-Za-z0-9/_.-]+$/.test(url.slice(PUBLIC_PHOTO_PREFIX.length));
}

// Turns whatever the admin page sent into clean settings + products, or throws.
export function cleanSiteData(data) {
  if (!data || typeof data !== 'object' || !Array.isArray(data.products)) throw new Error('بيانات غير صالحة');
  if (data.products.length > 40) throw new Error('عدد المنتجات كبير بزاف (الحد 40)');

  const settings = {
    v: 2,
    wa: str(data.wa, 30).replace(/[^\d+]/g, ''),
    ig: safeHttpsUrl(data.ig),
    igu: str(data.igu, 60).replace(/[^A-Za-z0-9._@]/g, ''),
    hero: str(data.hero, 500),
    a1: str(data.a1, 600),
    a2: str(data.a2, 600),
    a3: str(data.a3, 600),
  };

  const products = data.products.map((p, i) => {
    if (!p || typeof p !== 'object') throw new Error(`المنتج ${i + 1} غير صالح`);
    const n = str(p.n, 120).trim();
    if (!n) throw new Error(`المنتج ${i + 1}: الاسم ضروري`);
    const f = (Array.isArray(p.f) ? p.f : []).map((x) => str(x, 200).trim()).filter(Boolean).slice(0, 15);
    const photos = (Array.isArray(p.photos) ? p.photos : []).filter(photoAllowed).slice(0, 8);
    return {
      n,
      model: MODELS.has(p.model) ? p.model : 'stand',
      price: str(p.price, 60),
      d: str(p.d, 1500),
      f,
      photos,
    };
  });

  return { settings, products };
}
