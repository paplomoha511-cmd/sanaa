// Nettoie ce que la page admin envoie avant de l'enregistrer.
const FORMATS = new Set(['classic', 'tall', 'slim', 'mini', 'candy', 'pouch']);
const str = (v, max) => String(v ?? '').replace(/[\u0000-\u001f]/g, ' ').slice(0, max).trim();
const color = (v, def) => (/^#[0-9a-fA-F]{6}$/.test(String(v || '')) ? String(v).toLowerCase() : def);

function photoAllowed(url) {
  return typeof url === 'string' &&
    /^\/api\/photo\?id=[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/.test(url);
}

function https(v) {
  const s = str(v, 300);
  return /^https:\/\/[^\s"'<>]+$/.test(s) ? s : '';
}

const slugify = (s) => str(s, 40).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '')
  .replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 40);

export function cleanSiteData(data) {
  if (!data || typeof data !== 'object' || !Array.isArray(data.collections)) throw new Error('Données invalides');
  if (data.collections.length > 20) throw new Error('Trop de collections (20 maximum)');
  const s = data.settings || {};

  const settings = {
    whatsapp: str(s.whatsapp, 20).replace(/\D/g, ''),
    phone: str(s.phone, 20).replace(/[^\d+]/g, ''),
    phoneLabel: str(s.phoneLabel, 30),
    email: /^[^\s@<>"]+@[^\s@<>"]+\.[a-z]{2,}$/i.test(str(s.email, 120)) ? str(s.email, 120) : '',
    instagram: https(s.instagram),
    city: str(s.city, 80),
    heroKicker: str(s.heroKicker, 120),
    heroTitle: str(s.heroTitle, 160),
    heroLead: str(s.heroLead, 500),
    followers: str(s.followers, 12),
  };
  if (settings.whatsapp.length < 9) throw new Error('Numéro WhatsApp invalide');

  const seen = new Set();
  let total = 0;
  const collections = data.collections.map((c, i) => {
    if (!c || typeof c !== 'object') throw new Error(`Collection ${i + 1} invalide`);
    const name = str(c.name, 80);
    if (!name) throw new Error(`Collection ${i + 1} : le nom est obligatoire`);
    let id = slugify(c.id) || slugify(name) || `col-${i + 1}`;
    while (seen.has(id)) id = `${id.slice(0, 36)}-${i + 1}`;
    seen.add(id);
    const products = (Array.isArray(c.products) ? c.products : []).map((p, j) => {
      const pname = str(p && p.name, 80);
      if (!pname) throw new Error(`${name}, produit ${j + 1} : le nom est obligatoire`);
      const c0 = color(p.c && p.c[0], '#ffffff');
      return {
        name: pname,
        ar: str(p.ar, 80),
        note: str(p.note, 60),
        price: str(p.price, 30),
        c: [c0, color(p.c && p.c[1], c0)],
        photo: photoAllowed(p.photo) ? p.photo : '',
        visible: p.visible !== false,
      };
    });
    total += products.length;
    return {
      id,
      name,
      ar: str(c.ar, 80),
      tagline: str(c.tagline, 120),
      text: str(c.text, 800),
      format: FORMATS.has(c.format) ? c.format : 'tall',
      bg: [color(c.bg && c.bg[0], '#f7efe2'), color(c.bg && c.bg[1], '#e9d6b0')],
      accent: color(c.accent, '#b8893a'),
      dark: c.dark === true,
      products,
    };
  });
  if (total > 400) throw new Error('Trop de produits (400 maximum)');
  return { settings, collections };
}
