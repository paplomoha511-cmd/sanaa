import { COLLECTIONS as STATIC_COLLECTIONS, CONTACT as STATIC_CONTACT, WILAYAS } from './products.js';
import { bottleSVG } from './svg.js';
import { createStage } from './scene.js';

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const root = document.documentElement;

/* ---------- Données : base Supabase via /api/content, sinon catalogue intégré ---------- */
async function loadData() {
  try {
    const ctrl = new AbortController();
    const t = setTimeout(() => ctrl.abort(), 5000);
    const r = await fetch('/api/content', { signal: ctrl.signal });
    clearTimeout(t);
    if (r.ok) {
      const d = await r.json();
      if (d && Array.isArray(d.collections) && d.collections.length) return d;
    }
  } catch (e) { /* hors ligne ou API absente : on garde le catalogue intégré */ }
  return { settings: { ...STATIC_CONTACT }, collections: STATIC_COLLECTIONS };
}

// visuel d'un produit : photo envoyée par l'admin, sinon flacon dessiné
const artFor = (p) => (p.photo
  ? `<img src="${esc(p.photo)}" alt="${esc(p.name)}" loading="lazy" decoding="async">`
  : bottleSVG(p, p.col.format));

function applyTheme(col) {
  root.style.setProperty('--bg1', col.bg[0]);
  root.style.setProperty('--bg2', col.bg[1]);
  root.style.setProperty('--accent', col.accent);
  root.dataset.dark = col.dark ? '1' : '0';
}

function render({ settings: S, collections }) {
  const COLLECTIONS = collections
    .map((c) => ({ ...c, products: (c.products || []).filter((p) => p.visible !== false) }))
    .filter((c) => c.products.length);
  const ALL = COLLECTIONS.flatMap((col) => col.products.map((p, i) => Object.assign(p, { id: `${col.id}-${i}`, col })));
  const byId = (id) => ALL.find((p) => p.id === id);

  /* ---- textes et contacts ---- */
  const wa = S.whatsapp || STATIC_CONTACT.whatsapp;
  const waLink = (msg) => `https://wa.me/${wa}${msg ? `?text=${encodeURIComponent(msg)}` : ''}`;
  $$('[data-wa]').forEach((a) => { a.href = waLink(a.dataset.wa || 'Bonjour Evoria, je voudrais des informations sur vos produits.'); });
  $$('[data-tel]').forEach((a) => { a.href = `tel:${S.phone || `+${wa}`}`; });
  $$('[data-mail]').forEach((a) => {
    if (S.email) a.href = `mailto:${S.email}?subject=${encodeURIComponent('Commande / information Evoria')}`;
    else a.hidden = true;
  });
  $$('[data-ig]').forEach((a) => { if (S.instagram) a.href = S.instagram; else a.hidden = true; });
  $$('[data-phone-label]').forEach((e) => { e.textContent = S.phoneLabel || S.phone || wa; });
  $$('[data-email-label]').forEach((e) => { e.textContent = S.email || ''; });
  if (S.city) $$('[data-city]').forEach((e) => { e.textContent = S.city; });
  if (S.heroKicker) $('#hero-kicker').textContent = S.heroKicker;
  // *mots* entre astérisques = mis en valeur (italique doré)
  if (S.heroTitle) $('#hero-title').innerHTML = esc(S.heroTitle).replace(/\*([^*]+)\*/g, '<em>$1</em>');
  if (S.heroLead) $('#hero-lead').textContent = S.heroLead;
  if (S.followers) $('#stat-followers').textContent = S.followers;
  else $('#stat-followers').closest('li').hidden = true;
  $('#stat-cols').textContent = COLLECTIONS.length;
  $('#stat-products').textContent = ALL.length >= 10 ? `${Math.floor(ALL.length / 5) * 5}+` : ALL.length;
  $('.marquee div').innerHTML = (() => {
    const names = ALL.filter((_, i) => i % 3 === 0).slice(0, 12).map((p) => `<span>${esc(p.name)}</span>`).join('');
    return names + names;
  })();

  /* ---- vitrine des collections ---- */
  $('#showcase-list').innerHTML = COLLECTIONS.map((col, i) => `
    <article class="chapter" data-col="${esc(col.id)}">
      <p class="kicker">${String(i + 1).padStart(2, '0')} · ${esc(col.tagline)}</p>
      <h3>${esc(col.name)} ${col.ar ? `<span class="ar" lang="ar">${esc(col.ar)}</span>` : ''}</h3>
      <p class="lead">${esc(col.text)}</p>
      <ul class="chips">${col.products.map((p) => `<li><button type="button" data-pick="${esc(p.id)}" style="--c0:${esc(p.c[0])};--c1:${esc(p.c[1])}"><i></i>${esc(p.name)}</button></li>`).join('')}</ul>
      <a class="btn ghost" href="#catalogue" data-filter="${esc(col.id)}">Voir les ${col.products.length} produits</a>
    </article>`).join('');

  /* ---- catalogue ---- */
  $('#tabs').innerHTML = `<button type="button" class="on" data-tab="all">Tout <small>${ALL.length}</small></button>` +
    COLLECTIONS.map((c) => `<button type="button" data-tab="${esc(c.id)}">${esc(c.name)} <small>${c.products.length}</small></button>`).join('');
  $('#grid').innerHTML = ALL.map((p) => `
    <article class="card${p.photo ? ' photo' : ''}" data-col="${esc(p.col.id)}" style="--c0:${esc(p.c[0])};--c1:${esc(p.c[1])}">
      <div class="art">${artFor(p)}</div>
      <p class="col">${esc(p.col.name)}</p>
      <h4>${esc(p.name)}</h4>
      <p class="ar"${p.ar ? ' lang="ar"' : ''}>${esc(p.ar || p.note) || '&nbsp;'}</p>
      ${p.price ? `<p class="price">${esc(p.price)}</p>` : ''}
      <div class="acts">
        <button type="button" class="btn small" data-order="${esc(p.id)}">Commander</button>
        <button type="button" class="btn small ghost" data-view="${esc(p.id)}" aria-label="Voir ${esc(p.name)} en 3D">3D</button>
      </div>
    </article>`).join('');

  const filter = (id) => {
    $$('#tabs button').forEach((b) => b.classList.toggle('on', b.dataset.tab === id));
    $$('.card').forEach((c) => { c.hidden = id !== 'all' && c.dataset.col !== id; });
  };
  $('#tabs').addEventListener('click', (e) => { const b = e.target.closest('[data-tab]'); if (b) filter(b.dataset.tab); });
  document.addEventListener('click', (e) => { const f = e.target.closest('[data-filter]'); if (f) filter(f.dataset.filter); });

  /* ---- commande via WhatsApp ---- */
  const dlg = $('#order');
  const form = $('#order-form');
  const sel = $('#f-product');
  sel.innerHTML = COLLECTIONS.map((c) => `<optgroup label="${esc(c.name)}">${c.products.map((p) =>
    `<option value="${esc(p.id)}">${esc(p.name)}${p.note ? ` (${esc(p.note)})` : ''}${p.price ? ` · ${esc(p.price)}` : ''}</option>`).join('')}</optgroup>`).join('');
  $('#f-wilaya').innerHTML = '<option value="" disabled selected>Choisir…</option>' +
    WILAYAS.map((w, i) => `<option>${String(i + 1).padStart(2, '0')} - ${esc(w)}</option>`).join('');
  const preview = () => { const p = byId(sel.value); if (p) $('#order-art').innerHTML = artFor(p); };
  sel.addEventListener('change', preview);

  const openOrder = (id) => {
    if (byId(id)) sel.value = id;
    preview();
    if (typeof dlg.showModal === 'function') dlg.showModal(); else dlg.setAttribute('open', '');
    setTimeout(() => $('#f-name').focus(), 50);
  };
  document.addEventListener('click', (e) => {
    const o = e.target.closest('[data-order]');
    if (o) { e.preventDefault(); openOrder(o.dataset.order || ALL[0].id); }
  });
  $('#order-close').addEventListener('click', () => dlg.close());
  dlg.addEventListener('click', (e) => { if (e.target === dlg) dlg.close(); });
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const d = new FormData(form);
    const p = byId(d.get('product'));
    const msg = [
      'Bonjour Evoria, je souhaite commander :',
      `• ${p.name}${p.note ? ` (${p.note})` : ''} – ${p.col.name} × ${d.get('qty')}${p.price ? ` (${p.price})` : ''}`,
      '',
      `Nom : ${d.get('name')}`,
      `Téléphone : ${d.get('phone')}`,
      `Wilaya : ${d.get('wilaya')}`,
      `Commune / adresse : ${d.get('address')}`,
      `Livraison : ${d.get('delivery')}`,
      d.get('note') ? `Note : ${d.get('note')}` : '',
    ].filter(Boolean).join('\n').replace('\nNom', '\n\nNom');
    window.open(waLink(msg), '_blank', 'noopener');
    dlg.close();
  });

  /* ---- apparitions ---- */
  const io = new IntersectionObserver((entries) => {
    entries.forEach((en) => { if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target); } });
  }, { threshold: 0.12 });
  $$('.reveal, .card, .chapter').forEach((el) => io.observe(el));

  return { COLLECTIONS, ALL, byId };
}

/* ---------- 3D ---------- */
async function start3D({ COLLECTIONS, ALL, byId }) {
  try { await Promise.race([document.fonts.ready, new Promise((r) => setTimeout(r, 1500))]); } catch (e) { /* polices facultatives */ }
  const canvas = $('#stage');
  const stage = reduceMotion ? null : createStage(canvas);
  const heroAnchor = $('#hero-anchor');
  const showAnchor = $('#show-anchor');

  if (!stage) {
    canvas.remove();
    document.body.classList.add('no3d');
    heroAnchor.innerHTML = bottleSVG(ALL[0], ALL[0].col.format);
  } else {
    stage.setAnchors([heroAnchor, showAnchor]);
  }

  let activeCol = null;
  const show = (p) => {
    applyTheme(p.col);
    $('#now-name').textContent = p.name;
    $('#now-col').textContent = p.col.name;
    $('#now-order').dataset.order = p.id;
    if (stage) stage.setProduct(p, p.col.format, p.col.accent);
    else showAnchor.innerHTML = bottleSVG(p, p.col.format);
  };

  const chapIO = new IntersectionObserver((entries) => {
    entries.forEach((en) => {
      if (!en.isIntersecting) return;
      const col = COLLECTIONS.find((c) => c.id === en.target.dataset.col);
      if (col && col !== activeCol) {
        activeCol = col;
        $$('.chapter').forEach((c) => c.classList.toggle('active', c === en.target));
        show(col.products[0]);
      }
    });
  }, { rootMargin: '-45% 0px -45% 0px' });
  $$('.chapter').forEach((c) => chapIO.observe(c));

  // le héros fait défiler le premier parfum de chaque collection
  const heroPicks = COLLECTIONS.map((c) => c.products[0]);
  let hi = 0;
  show(heroPicks[0]);
  setInterval(() => {
    const r = $('#hero').getBoundingClientRect();
    if (r.bottom < window.innerHeight * 0.4 || document.hidden || heroPicks.length < 2) return;
    hi = (hi + 1) % heroPicks.length;
    show(heroPicks[hi]);
  }, 4200);

  document.addEventListener('click', (e) => {
    const b = e.target.closest('[data-pick], [data-view]');
    if (!b) return;
    const p = byId(b.dataset.pick || b.dataset.view);
    if (!p) return;
    $$('.chapter').forEach((c) => c.classList.toggle('active', c.dataset.col === p.col.id));
    activeCol = p.col;
    if (b.dataset.view) {
      $(`.chapter[data-col="${CSS.escape(p.col.id)}"]`).scrollIntoView({ behavior: 'smooth', block: 'center' });
      setTimeout(() => show(p), 700);
    } else show(p);
  });
}

/* ---------- Menu mobile ---------- */
$('#burger').addEventListener('click', () => document.body.classList.toggle('menu'));
$$('.nav a').forEach((a) => a.addEventListener('click', () => document.body.classList.remove('menu')));
$('#year').textContent = new Date().getFullYear();

loadData().then((data) => start3D(render(data)));
