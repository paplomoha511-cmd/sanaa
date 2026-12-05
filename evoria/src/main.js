import { COLLECTIONS, ALL_PRODUCTS, CONTACT, WILAYAS } from './products.js';
import { bottleSVG } from './svg.js';
import { createStage } from './scene.js';

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ---------- Liens de contact ---------- */
const waLink = (msg) => `https://wa.me/${CONTACT.whatsapp}${msg ? `?text=${encodeURIComponent(msg)}` : ''}`;
$$('[data-wa]').forEach((a) => { a.href = waLink(a.dataset.wa || 'Bonjour Evoria, je voudrais des informations sur vos produits.'); });
$$('[data-tel]').forEach((a) => { a.href = `tel:${CONTACT.phone}`; });
$$('[data-mail]').forEach((a) => { a.href = `mailto:${CONTACT.email}?subject=${encodeURIComponent('Commande / information Evoria')}`; });
$$('[data-ig]').forEach((a) => { a.href = CONTACT.instagram; });
$$('[data-phone-label]').forEach((e) => { e.textContent = CONTACT.phoneLabel; });
$$('[data-email-label]').forEach((e) => { e.textContent = CONTACT.email; });

/* ---------- Fond qui change selon la collection ---------- */
const root = document.documentElement;
function applyTheme(col) {
  root.style.setProperty('--bg1', col.bg[0]);
  root.style.setProperty('--bg2', col.bg[1]);
  root.style.setProperty('--accent', col.accent);
  root.dataset.dark = col.dark ? '1' : '0';
}

/* ---------- Vitrine des collections (scroll) ---------- */
const showcase = $('#showcase-list');
showcase.innerHTML = COLLECTIONS.map((col, i) => `
  <article class="chapter" data-col="${col.id}">
    <p class="kicker">${String(i + 1).padStart(2, '0')} · ${esc(col.tagline)}</p>
    <h3>${esc(col.name)} <span class="ar" lang="ar">${esc(col.ar)}</span></h3>
    <p class="lead">${esc(col.text)}</p>
    <ul class="chips">${col.products.map((p, j) => `<li><button type="button" data-pick="${col.id}-${j}" style="--c0:${p.c[0]};--c1:${p.c[1]}"><i></i>${esc(p.name)}</button></li>`).join('')}</ul>
    <a class="btn ghost" href="#catalogue" data-filter="${col.id}">Voir les ${col.products.length} produits</a>
  </article>`).join('');

/* ---------- Catalogue ---------- */
const tabs = $('#tabs');
tabs.innerHTML = `<button type="button" class="on" data-tab="all">Tout <small>${ALL_PRODUCTS.length}</small></button>` +
  COLLECTIONS.map((c) => `<button type="button" data-tab="${c.id}">${esc(c.name)} <small>${c.products.length}</small></button>`).join('');

const grid = $('#grid');
grid.innerHTML = ALL_PRODUCTS.map((p) => `
  <article class="card" data-col="${p.col.id}" style="--c0:${p.c[0]};--c1:${p.c[1]}">
    <div class="art">${bottleSVG(p, p.col.format)}</div>
    <p class="col">${esc(p.col.name)}</p>
    <h4>${esc(p.name)}</h4>
    ${p.ar ? `<p class="ar" lang="ar">${esc(p.ar)}</p>` : p.note ? `<p class="ar">${esc(p.note)}</p>` : '<p class="ar">&nbsp;</p>'}
    <div class="acts">
      <button type="button" class="btn small" data-order="${p.id}">Commander</button>
      <button type="button" class="btn small ghost" data-view="${p.id}" aria-label="Voir ${esc(p.name)} en 3D">3D</button>
    </div>
  </article>`).join('');

function filter(id) {
  $$('#tabs button').forEach((b) => b.classList.toggle('on', b.dataset.tab === id));
  $$('.card').forEach((c) => { c.hidden = id !== 'all' && c.dataset.col !== id; });
}
tabs.addEventListener('click', (e) => { const b = e.target.closest('[data-tab]'); if (b) filter(b.dataset.tab); });
document.addEventListener('click', (e) => {
  const f = e.target.closest('[data-filter]');
  if (f) filter(f.dataset.filter);
});

/* ---------- Commande via WhatsApp ---------- */
const dlg = $('#order');
const form = $('#order-form');
const sel = $('#f-product');
sel.innerHTML = COLLECTIONS.map((c) => `<optgroup label="${esc(c.name)}">${c.products.map((p, j) => `<option value="${c.id}-${j}">${esc(p.name)}${p.note ? ` (${esc(p.note)})` : ''}</option>`).join('')}</optgroup>`).join('');
$('#f-wilaya').innerHTML = '<option value="" disabled selected>Choisir…</option>' +
  WILAYAS.map((w, i) => `<option>${String(i + 1).padStart(2, '0')} - ${esc(w)}</option>`).join('');

function updatePreview() {
  const p = ALL_PRODUCTS.find((x) => x.id === sel.value);
  if (p) $('#order-art').innerHTML = bottleSVG(p, p.col.format);
}
sel.addEventListener('change', updatePreview);

function openOrder(id) {
  if (id) sel.value = id;
  updatePreview();
  if (typeof dlg.showModal === 'function') dlg.showModal(); else dlg.setAttribute('open', '');
  setTimeout(() => $('#f-name').focus(), 50);
}
document.addEventListener('click', (e) => {
  const o = e.target.closest('[data-order]');
  if (o) { e.preventDefault(); openOrder(o.dataset.order); }
});
$('#order-close').addEventListener('click', () => dlg.close());
dlg.addEventListener('click', (e) => { if (e.target === dlg) dlg.close(); });

form.addEventListener('submit', (e) => {
  e.preventDefault();
  const d = new FormData(form);
  const p = ALL_PRODUCTS.find((x) => x.id === d.get('product'));
  const msg = [
    'Bonjour Evoria, je souhaite commander :',
    `• ${p.name}${p.note ? ` (${p.note})` : ''} – ${p.col.name} × ${d.get('qty')}`,
    '',
    `Nom : ${d.get('name')}`,
    `Téléphone : ${d.get('phone')}`,
    `Wilaya : ${d.get('wilaya')}`,
    `Commune / adresse : ${d.get('address')}`,
    `Livraison : ${d.get('delivery')}`,
    d.get('note') ? `Note : ${d.get('note')}` : '',
  ].filter((l, i, a) => l !== '' || a[i - 1] !== '').join('\n').trim();
  window.open(waLink(msg), '_blank', 'noopener');
  dlg.close();
});

/* ---------- Animations d'apparition ---------- */
const io = new IntersectionObserver((entries) => {
  entries.forEach((en) => { if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target); } });
}, { threshold: 0.12 });
$$('.reveal, .card, .chapter').forEach((el) => io.observe(el));

/* ---------- Menu mobile ---------- */
$('#burger').addEventListener('click', () => document.body.classList.toggle('menu'));
$$('.nav a').forEach((a) => a.addEventListener('click', () => document.body.classList.remove('menu')));

/* ---------- 3D ---------- */
async function start3D() {
  try { await Promise.race([document.fonts.ready, new Promise((r) => setTimeout(r, 1500))]); } catch (e) { /* polices facultatives */ }
  const canvas = $('#stage');
  const stage = reduceMotion ? null : createStage(canvas);
  const heroAnchor = $('#hero-anchor');
  const showAnchor = $('#show-anchor');

  if (!stage) {
    // pas de WebGL : flacons SVG à la place
    canvas.remove();
    document.body.classList.add('no3d');
    const p = COLLECTIONS[0].products[0];
    heroAnchor.innerHTML = bottleSVG(p, COLLECTIONS[0].format);
    showAnchor.innerHTML = bottleSVG(COLLECTIONS[0].products[0], COLLECTIONS[0].format);
  } else {
    stage.setAnchors([heroAnchor, showAnchor]);
  }

  let activeCol = null;
  const show = (p, col) => {
    applyTheme(col);
    $('#now-name').textContent = p.name;
    $('#now-col').textContent = col.name;
    $('#now-order').dataset.order = p.id;
    if (stage) stage.setProduct(p, col.format, col.accent);
    else showAnchor.innerHTML = bottleSVG(p, col.format);
  };

  // collection active pendant le scroll
  const chapIO = new IntersectionObserver((entries) => {
    entries.forEach((en) => {
      if (!en.isIntersecting) return;
      const col = COLLECTIONS.find((c) => c.id === en.target.dataset.col);
      if (col && col !== activeCol) {
        activeCol = col;
        $$('.chapter').forEach((c) => c.classList.toggle('active', c === en.target));
        show(col.products[0], col);
      }
    });
  }, { rootMargin: '-45% 0px -45% 0px' });
  $$('.chapter').forEach((c) => chapIO.observe(c));

  // le héros fait défiler quelques flacons emblématiques
  const heroPicks = ['tahara-0', 'summer-3', 'mini-1', 'limited-0', 'candy-6', 'fresh-1'].map((id) => ALL_PRODUCTS.find((p) => p.id === id));
  let hi = 0;
  show(heroPicks[0], heroPicks[0].col);
  setInterval(() => {
    const r = $('#hero').getBoundingClientRect();
    if (r.bottom < window.innerHeight * 0.4 || document.hidden) return; // seulement quand le héros est visible
    hi = (hi + 1) % heroPicks.length;
    show(heroPicks[hi], heroPicks[hi].col);
  }, 4200);

  document.addEventListener('click', (e) => {
    const b = e.target.closest('[data-pick], [data-view]');
    if (!b) return;
    const p = ALL_PRODUCTS.find((x) => x.id === (b.dataset.pick || b.dataset.view));
    if (!p) return;
    $$(`.chapter`).forEach((c) => c.classList.toggle('active', c.dataset.col === p.col.id));
    activeCol = p.col;
    if (b.dataset.view) {
      const ch = $(`.chapter[data-col="${p.col.id}"]`);
      ch.scrollIntoView({ behavior: 'smooth', block: 'center' });
      setTimeout(() => show(p, p.col), 700);
    } else show(p, p.col);
  });
}
start3D();

$('#year').textContent = new Date().getFullYear();
