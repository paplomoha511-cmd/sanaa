import { PRODUCTS, CATEGORIES, CONTACT, WILAYAS } from './products.js';
import { createStage } from './scene.js';

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
const coarse = matchMedia('(pointer: coarse)').matches;
const byId = (id) => PRODUCTS.find((p) => p.id === id);
const img = (p) => `img/${p.id}.jpg`;
const priceText = (p) => (p.price ? `${Number(p.price).toLocaleString('fr-DZ')} دج` : 'السعر في الميساج');

$('#year').textContent = new Date().getFullYear();

/* ---------- toast ---------- */
let toastT;
function toast(msg) {
  const t = $('#toast');
  t.textContent = msg;
  t.classList.add('on');
  clearTimeout(toastT);
  toastT = setTimeout(() => t.classList.remove('on'), 2600);
}

/* ---------- 3D : fond WebGL ---------- */
try {
  createStage($('#stage'), { anchor: $('#hero-anchor'), reduceMotion });
} catch (e) {
  document.documentElement.classList.add('no-webgl');
}

/* ---------- carte photo en 3D (réutilisée dans la grille et le carrousel) ---------- */
const photo3d = (p, lazy = true) => `
  <div class="stage3d">
    <div class="glow" style="background-image:url(${img(p)})"></div>
    <div class="frame3d tilt">
      <img src="${img(p)}" alt="${esc(p.name)}" ${lazy ? 'loading="lazy"' : ''} decoding="async" width="640" height="800">
      <span class="glare"></span>
    </div>
    <div class="plinth"></div>
  </div>`;

/* ---------- catalogue ---------- */
let currentCat = 'all';
function renderTabs() {
  $('#tabs').innerHTML = CATEGORIES.map((c) =>
    `<button type="button" role="tab" aria-selected="${c.id === currentCat}" data-cat="${c.id}">${esc(c.ar)}</button>`).join('');
}
function renderGrid() {
  const list = PRODUCTS.filter((p) => currentCat === 'all' || p.cat === currentCat);
  $('#grid').innerHTML = list.map((p) => `
    <article class="card reveal" data-id="${p.id}">
      <button type="button" class="card-photo" data-quick="${p.id}" aria-label="شوفي ${esc(p.name)}">
        ${photo3d(p)}
        <span class="chip">${esc(p.tag)}</span>
      </button>
      <div class="card-body">
        <h3 dir="ltr">${esc(p.name)}</h3>
        <p>${esc(p.ar)}</p>
        <p class="price">${esc(priceText(p))}</p>
        <div class="card-actions">
          <button type="button" class="btn small" data-add="${p.id}">زيدي للسلة</button>
          <button type="button" class="btn small ghost" data-buy="${p.id}">اطلبي</button>
        </div>
      </div>
    </article>`).join('');
  observeReveal();
  bindTilt($('#grid'));
}
$('#tabs').addEventListener('click', (e) => {
  const b = e.target.closest('[data-cat]');
  if (!b) return;
  currentCat = b.dataset.cat;
  renderTabs();
  renderGrid();
});
renderTabs();
renderGrid();

/* ---------- inclinaison 3D au survol / au toucher ---------- */
function bindTilt(root) {
  if (reduceMotion) return;
  $$('.tilt', root).forEach((el) => {
    if (el.dataset.tiltBound) return;
    el.dataset.tiltBound = '1';
    const host = el.closest('.stage3d') || el;
    const move = (e) => {
      const r = host.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width - 0.5, y = (e.clientY - r.top) / r.height - 0.5;
      el.style.setProperty('--rx', `${(-y * 16).toFixed(2)}deg`);
      el.style.setProperty('--ry', `${(x * 18).toFixed(2)}deg`);
      el.style.setProperty('--gx', `${(x + 0.5) * 100}%`);
      el.style.setProperty('--gy', `${(y + 0.5) * 100}%`);
      host.classList.add('hover');
    };
    const leave = () => {
      el.style.setProperty('--rx', '0deg');
      el.style.setProperty('--ry', '0deg');
      host.classList.remove('hover');
    };
    host.addEventListener('pointermove', move);
    host.addEventListener('pointerleave', leave);
  });
}

/* ---------- vitrine : carrousel 3D ---------- */
(function carousel() {
  const ringEl = $('#ring');
  const items = PRODUCTS.filter((_, i) => i % 2 === 0).slice(0, 10);
  const n = items.length;
  ringEl.innerHTML = items.map((p, i) => `
    <button type="button" class="slide" data-quick="${p.id}" style="--i:${i}" aria-label="${esc(p.name)}">
      <img src="${img(p)}" alt="" loading="lazy" decoding="async">
      <span class="slide-name" dir="ltr">${esc(p.name)}</span>
    </button>`).join('');
  const slides = $$('.slide', ringEl);
  let angle = 0, vel = 0, drag = null, moved = 0, radius = 360;
  const layout = () => {
    const w = slides[0].offsetWidth || 220;
    radius = Math.round((w / 2) / Math.tan(Math.PI / n) + 30);
    slides.forEach((s, i) => { s.style.transform = `rotateY(${(360 / n) * i}deg) translateZ(${radius}px)`; });
  };
  layout();
  addEventListener('resize', layout);
  const car = $('#carousel');
  car.addEventListener('pointerdown', (e) => { drag = e.clientX; moved = 0; vel = 0; });
  addEventListener('pointermove', (e) => {
    if (drag === null) return;
    const dx = e.clientX - drag;
    drag = e.clientX;
    moved += Math.abs(dx);
    vel = dx * 0.25;
    angle += vel;
  });
  addEventListener('pointerup', () => { drag = null; });
  // un vrai glisser ne doit pas ouvrir la fiche produit
  car.addEventListener('click', (e) => { if (moved > 8) { e.stopPropagation(); e.preventDefault(); } }, true);

  let visible = false;
  new IntersectionObserver(([en]) => { visible = en.isIntersecting; }).observe(car);
  const step = 360 / n;
  function frame() {
    if (visible) {
      if (drag === null) { vel *= 0.94; angle += vel + (reduceMotion ? 0 : 0.12); }
      ringEl.style.transform = `translateZ(${-radius}px) rotateY(${angle}deg)`;
      slides.forEach((s, i) => {
        const a = (((i * step + angle) % 360) + 360) % 360;
        const facing = Math.cos((a * Math.PI) / 180); // 1 = devant
        s.style.opacity = (0.35 + 0.65 * Math.max(0, facing)).toFixed(3);
        s.style.filter = `brightness(${(0.6 + 0.4 * Math.max(0, facing)).toFixed(3)})`;
        s.tabIndex = facing > 0.7 ? 0 : -1;
      });
    }
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
})();

/* ---------- fiche produit ---------- */
const quick = $('#quick');
let quickId = null, quickQty = 1;
function openQuick(id) {
  const p = byId(id);
  if (!p) return;
  quickId = id; quickQty = 1;
  $('#q-img').src = img(p);
  $('#q-img').alt = p.name;
  $('#q-name').textContent = p.name;
  $('#q-desc').textContent = p.ar;
  $('#q-tag').textContent = p.tag;
  $('#q-price').textContent = priceText(p);
  $('#q-qty').textContent = '1';
  quick.showModal();
}
$('#q-minus').addEventListener('click', () => { quickQty = Math.max(1, quickQty - 1); $('#q-qty').textContent = quickQty; });
$('#q-plus').addEventListener('click', () => { quickQty = Math.min(20, quickQty + 1); $('#q-qty').textContent = quickQty; });
$('#q-add').addEventListener('click', () => { addToCart(quickId, quickQty); quick.close(); });
$('#q-buy').addEventListener('click', () => { addToCart(quickId, quickQty, true); quick.close(); openCart(); });

// la photo de la fiche bouge avec la souris, ou avec le téléphone (gyroscope)
(function quickTilt() {
  if (reduceMotion) return;
  const frame = $('#q-frame'), stage = $('#q-stage');
  const set = (x, y) => {
    frame.style.setProperty('--rx', `${(-y * 18).toFixed(2)}deg`);
    frame.style.setProperty('--ry', `${(x * 22).toFixed(2)}deg`);
    frame.style.setProperty('--gx', `${(x + 0.5) * 100}%`);
    frame.style.setProperty('--gy', `${(y + 0.5) * 100}%`);
  };
  stage.addEventListener('pointermove', (e) => {
    const r = stage.getBoundingClientRect();
    set((e.clientX - r.left) / r.width - 0.5, (e.clientY - r.top) / r.height - 0.5);
  });
  stage.addEventListener('pointerleave', () => set(0, 0));
  addEventListener('deviceorientation', (e) => {
    if (!quick.open || e.gamma == null) return;
    set(Math.max(-0.5, Math.min(0.5, e.gamma / 60)), Math.max(-0.5, Math.min(0.5, (e.beta - 45) / 60)));
  });
})();

/* ---------- panier ---------- */
const KEY = 'lb-cart-v1';
let cart = [];
try { cart = JSON.parse(localStorage.getItem(KEY) || '[]').filter((l) => byId(l.id) && l.qty > 0); } catch (e) { cart = []; }
const saveCart = () => { try { localStorage.setItem(KEY, JSON.stringify(cart)); } catch (e) { /* mode privé */ } };

function addToCart(id, qty = 1, silent = false) {
  const p = byId(id);
  if (!p) return;
  const line = cart.find((l) => l.id === id);
  if (line) line.qty = Math.min(20, line.qty + qty);
  else cart.push({ id, qty });
  saveCart();
  renderCart();
  const b = $('#cart-btn');
  b.classList.remove('bump'); void b.offsetWidth; b.classList.add('bump');
  if (!silent) toast(`تزادت للسلة: ${p.name} ✨`);
}

function renderCart() {
  const count = cart.reduce((a, l) => a + l.qty, 0);
  $('#cart-count').textContent = count;
  $('#cart-count').hidden = !count;
  $('#cart-items').innerHTML = cart.map((l) => {
    const p = byId(l.id);
    return `<li data-line="${l.id}">
      <img src="${img(p)}" alt="" width="64" height="80">
      <div><b dir="ltr">${esc(p.name)}</b><span>${esc(priceText(p))}</span></div>
      <div class="qty sm">
        <button type="button" data-dec="${l.id}" aria-label="نقصي">−</button>
        <output>${l.qty}</output>
        <button type="button" data-inc="${l.id}" aria-label="زيدي">+</button>
      </div>
      <button type="button" class="rm" data-rm="${l.id}" aria-label="نحّي">×</button>
    </li>`;
  }).join('');
  $('#cart-empty').hidden = !!cart.length;
  $('#order-fields').hidden = !cart.length;
}
renderCart();

$('#cart-items').addEventListener('click', (e) => {
  const t = e.target.closest('button');
  if (!t) return;
  const id = t.dataset.inc || t.dataset.dec || t.dataset.rm;
  const line = cart.find((l) => l.id === id);
  if (!line) return;
  if (t.dataset.inc) line.qty = Math.min(20, line.qty + 1);
  if (t.dataset.dec) line.qty -= 1;
  if (t.dataset.rm || line.qty < 1) cart = cart.filter((l) => l.id !== id);
  saveCart();
  renderCart();
});

const cartDlg = $('#cart');
function openCart() {
  $('#sent').hidden = true;
  $('#order-fields').hidden = !cart.length;
  $('#form-err').textContent = '';
  cartDlg.showModal();
}
$('#cart-btn').addEventListener('click', openCart);

$('#f-wilaya').innerHTML = '<option value="" disabled selected>اختاري…</option>' +
  WILAYAS.map((w, i) => `<option>${String(i + 1).padStart(2, '0')} - ${esc(w)}</option>`).join('');

/* ---------- clics globaux ---------- */
document.addEventListener('click', (e) => {
  const q = e.target.closest('[data-quick]');
  if (q) { openQuick(q.dataset.quick); return; }
  const a = e.target.closest('[data-add]');
  if (a) { addToCart(a.dataset.add); return; }
  const b = e.target.closest('[data-buy]');
  if (b) { addToCart(b.dataset.buy, 1, true); openCart(); return; }
  const c = e.target.closest('[data-close]');
  if (c) c.closest('dialog').close();
});
// clic sur le fond sombre = fermer
$$('dialog').forEach((d) => d.addEventListener('click', (e) => { if (e.target === d) d.close(); }));

/* ---------- commande vers Instagram ---------- */
// Où envoyer la cliente : l'APP Instagram sur téléphone, le site sur PC.
// android : lien intent qui ouvre la conversation dans l'app (sinon le web)
// ios     : instagram:// ouvre le profil dans l'app (aucun lien public n'ouvre la conversation)
// inapp   : déjà dans le navigateur d'Instagram, qui ouvre ig.me directement
// ?text= demande à Instagram de pré-remplir le message ; si l'app l'ignore,
// la commande est déjà copiée et la cliente n'a qu'à la coller.
function igTarget(u, ua, txt) {
  const q = txt ? `?text=${encodeURIComponent(txt)}` : '';
  const web = `https://ig.me/m/${u}${q}`;
  if (!/Android|iPhone|iPad|iPod/i.test(ua)) return { mode: 'web', url: web };
  if (/Instagram/i.test(ua)) return { mode: 'inapp', url: web };
  if (/Android/i.test(ua)) {
    return { mode: 'android', url: `intent://ig.me/m/${u}${q}#Intent;scheme=https;package=com.instagram.android;S.browser_fallback_url=${encodeURIComponent(web)};end` };
  }
  return { mode: 'ios', url: `instagram://user?username=${encodeURIComponent(u)}`, fallback: web };
}
function openIG(g) {
  if (g.mode === 'web') { open(g.url, '_blank', 'noopener'); return; }
  if (g.fallback) {
    const tm = setTimeout(() => { if (!document.hidden) location.href = g.fallback; }, 1800);
    document.addEventListener('visibilitychange', () => { if (document.hidden) clearTimeout(tm); }, { once: true });
  }
  location.href = g.url;
}

function orderText(f) {
  const v = (k) => String(f.elements[k].value || '').trim();
  const lines = cart.map((l) => {
    const p = byId(l.id);
    return `🎀 ${p.name}${l.qty > 1 ? ` × ${l.qty}` : ''}`;
  });
  const place = [v('wilaya').replace(/^\d+\s*-\s*/, ''), v('commune')].filter(Boolean).join('، ');
  return [
    'السلام عليكم، حابة نطلب 👇',
    ...lines,
    `👤 ${v('name')}`,
    `📞 ${v('phone').replace(/\s+/g, '')}`,
    `📍 ${place}`,
    `🚚 ${v('delivery')}`,
    v('note') ? `📝 ${v('note')}` : '',
  ].filter(Boolean).join('\n');
}

async function copy(text) {
  try { await navigator.clipboard.writeText(text); return true; } catch (e) {
    const ta = document.createElement('textarea');
    ta.value = text; ta.setAttribute('readonly', ''); ta.style.position = 'fixed'; ta.style.opacity = '0';
    document.body.append(ta); ta.select();
    let ok = false;
    try { ok = document.execCommand('copy'); } catch (err) { ok = false; }
    ta.remove();
    return ok;
  }
}

const form = $('#order-form');
let sentDone = false;
form.addEventListener('submit', (e) => {
  e.preventDefault();
  const err = $('#form-err');
  if (!cart.length) { err.textContent = 'السلة فارغة.'; return; }
  const phone = form.elements.phone;
  phone.value = phone.value.replace(/[^\d ]/g, '');
  if (!form.checkValidity()) {
    const bad = form.querySelector(':invalid');
    err.textContent = bad === phone ? 'دخلي رقم هاتف صحيح (يبدا بـ 05، 06 ولا 07).' : 'عمري كل الخانات لي فيها *.';
    bad?.focus();
    return;
  }
  err.textContent = '';
  const text = orderText(form);
  const g = igTarget(CONTACT.instagram, navigator.userAgent || '', text);
  copy(text).then((ok) => { if (!ok) toast('ما تكوبياتش، كوبيها من الخانة لي تحت'); });
  $('#sent-text').textContent = text;
  $('#sent-open').href = g.mode === 'ios' ? g.fallback : g.url.startsWith('intent:') ? `https://ig.me/m/${CONTACT.instagram}` : g.url;
  $('#order-fields').hidden = true;
  $('#cart-items').hidden = true;
  $('#sent').hidden = false;
  sentDone = true;
  openIG(g);
});
$('#sent-copy').addEventListener('click', () => copy($('#sent-text').textContent).then((ok) => toast(ok ? 'تكوبيات ✓' : 'ما تكوبياتش، كوبيها بيدك')));
cartDlg.addEventListener('close', () => {
  $('#cart-items').hidden = false;
  if (sentDone) { sentDone = false; cart = []; saveCart(); renderCart(); }
});

/* ---------- apparitions au scroll ---------- */
let io;
function observeReveal() {
  if (reduceMotion || !('IntersectionObserver' in window)) { $$('.reveal').forEach((el) => el.classList.add('in')); return; }
  io ||= new IntersectionObserver((entries) => entries.forEach((en) => {
    if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target); }
  }), { rootMargin: '0px 0px -8% 0px' });
  $$('.reveal:not(.in)').forEach((el) => io.observe(el));
}
observeReveal();

// en-tête : fond quand on descend
const top = $('.top');
addEventListener('scroll', () => top.classList.toggle('solid', scrollY > 40), { passive: true });

if (coarse) document.documentElement.classList.add('touch');
