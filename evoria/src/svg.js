// Flacons dessinés en SVG pour les cartes produit (léger, net sur tous les écrans).
let uid = 0;

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

const PUMP = {
  classic: { collar: ['#f3d68c', '#a87a2a'], head: ['#f6e3a8', '#b88a36'] },
  tall: { collar: ['#f2f4f6', '#8d949c'], head: ['#ffffff', '#d9dde2'] },
  slim: { collar: ['#4a4a4a', '#111111'], head: ['#ffffff', '#dadada'] },
};

export function bottleSVG(p, format) {
  const id = `g${++uid}`;
  const [c0, c1] = p.c;
  const defs = `
    <linearGradient id="${id}b" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${c0}"/><stop offset="1" stop-color="${c1}"/></linearGradient>
    <linearGradient id="${id}s" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#fff" stop-opacity=".0"/><stop offset=".18" stop-color="#fff" stop-opacity=".55"/><stop offset=".32" stop-color="#fff" stop-opacity="0"/><stop offset=".85" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".18"/></linearGradient>
    <radialGradient id="${id}sh" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#000" stop-opacity=".28"/><stop offset="1" stop-color="#000" stop-opacity="0"/></radialGradient>`;
  const shadow = `<ellipse cx="60" cy="254" rx="40" ry="5" fill="url(#${id}sh)"/>`;
  let body = '';

  if (format === 'mini' || format === 'candy') {
    const candy = format === 'candy';
    const cap = candy ? '#fbfbfb' : c1;
    const dots = candy ? '' : Array.from({ length: 18 }, (_, i) => {
      const x = 70 + (i % 3) * 6, y = 130 + Math.floor(i / 3) * 14;
      return `<circle cx="${x}" cy="${y}" r="1.6" fill="#fff" opacity=".55"/>`;
    }).join('');
    body = `
      <rect x="30" y="112" width="60" height="138" rx="12" fill="url(#${id}b)"/>
      ${dots}
      <rect x="30" y="58" width="60" height="58" rx="9" fill="${cap}"/>
      <rect x="30" y="58" width="60" height="58" rx="9" fill="url(#${id}s)"/>
      <rect x="30" y="111" width="60" height="4" fill="#d7b56a"/>
      <text x="52" y="236" transform="rotate(-90 52 236)" font-family="Montserrat,Arial" font-size="${candy ? 15 : 11}" font-weight="${candy ? 800 : 500}" letter-spacing="${candy ? 0 : 2}" fill="#fff">${candy ? esc(p.name) : 'EVORIA'}</text>
      <rect x="30" y="112" width="60" height="138" rx="12" fill="url(#${id}s)"/>`;
  } else if (format === 'pouch') {
    body = `
      <path d="M22 44 h76 l-2 8 q4 80 4 190 q0 8 -8 8 h-64 q-8 0 -8 -8 q0 -110 4 -190 z" fill="url(#${id}m)"/>
      <rect x="32" y="84" width="56" height="130" rx="4" fill="url(#${id}b)"/>
      <text x="60" y="76" text-anchor="middle" font-family="Montserrat,Arial" font-size="9" letter-spacing="2" fill="#333">EVORIA</text>
      <text x="60" y="${p.name.length > 7 ? 140 : 150}" text-anchor="middle" font-family="Montserrat,Arial" font-size="${p.name.length > 7 ? 11 : 15}" font-weight="800" fill="#fff">${esc(p.name.toUpperCase())}</text>
      <text x="60" y="196" text-anchor="middle" font-family="Montserrat,Arial" font-size="8" fill="#fff" opacity=".85">${esc(p.note || '')}</text>
      <path d="M22 44 h76 l-2 8 q4 80 4 190 q0 8 -8 8 h-64 q-8 0 -8 -8 q0 -110 4 -190 z" fill="url(#${id}s)"/>`;
  } else {
    const pump = PUMP[format] || PUMP.tall;
    body = `
      <linearGradient id="${id}c" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="${p.g ? p.g : pump.collar[0]}"/><stop offset="1" stop-color="${pump.collar[1]}"/></linearGradient>
      <linearGradient id="${id}h" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="${pump.head[0]}"/><stop offset="1" stop-color="${pump.head[1]}"/></linearGradient>
      <rect x="51" y="26" width="18" height="26" rx="3" fill="url(#${id}h)"/>
      <rect x="69" y="32" width="10" height="5" rx="1.5" fill="url(#${id}h)"/>
      <rect x="45" y="50" width="30" height="24" rx="3" fill="url(#${id}c)"/>
      <path d="M30 96 q0 -22 22 -22 h16 q22 0 22 22 v146 q0 10 -10 10 h-40 q-10 0 -10 -10 z" fill="url(#${id}b)"/>
      <path d="M38 120 q14 18 26 6 t22 10" stroke="#fff" stroke-opacity=".25" stroke-width="5" fill="none"/>
      <circle cx="60" cy="186" r="19" fill="#fff" opacity=".94"/>
      <text x="60" y="191" text-anchor="middle" font-family="'Great Vibes',Georgia,serif" font-size="15" fill="${c1}">${esc(p.name.split(/[\s']/)[0].slice(0, 8))}</text>
      <text x="44" y="166" transform="rotate(-90 44 166)" font-family="Montserrat,Arial" font-size="9" letter-spacing="2" fill="#fff" opacity=".9">EVORIA</text>
      <path d="M30 96 q0 -22 22 -22 h16 q22 0 22 22 v146 q0 10 -10 10 h-40 q-10 0 -10 -10 z" fill="url(#${id}s)"/>`;
  }

  const metal = `<linearGradient id="${id}m" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#f4f5f7"/><stop offset=".5" stop-color="#c3c8ce"/><stop offset="1" stop-color="#eef0f2"/></linearGradient>`;
  return `<svg viewBox="0 0 120 262" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="${esc(p.name)}"><defs>${defs}${metal}</defs>${shadow}${body}</svg>`;
}
