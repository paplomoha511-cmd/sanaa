// لوحة التحكم: تبديل المعلومات، الكوليكسيونات والبرودوي، ثم الحفظ في Supabase عبر /api/save.
const $ = (s, r = document) => r.querySelector(s);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

let state = null;
let dirty = false;
const openCols = new Set();

const SETTINGS = [
  ['whatsapp', 'رقم واتساب (بلا +، مثال 213770607370)', 'ltr'],
  ['phone', 'رقم الهاتف للاتصال (مثال +213770607370)', 'ltr'],
  ['phoneLabel', 'الرقم كيفاش يبان في السيت', 'ltr'],
  ['email', 'الإيميل', 'ltr'],
  ['instagram', 'رابط انستغرام', 'ltr'],
  ['city', 'المدينة', 'ltr'],
  ['followers', 'عدد المتابعين (مثال 987K)', 'ltr'],
  ['heroKicker', 'السطر الصغير فوق العنوان', 'ltr'],
  ['heroTitle', 'العنوان الكبير', 'ltr', true],
  ['heroLead', 'النص تحت العنوان', 'ltr', true],
];
const FORMATS = [
  ['classic', 'قنينة طويلة بمضخة ذهبية'],
  ['tall', 'قنينة طويلة بمضخة فضية'],
  ['slim', 'قنينة طويلة بمضخة سوداء'],
  ['mini', 'ميني (غطاء ملوّن)'],
  ['candy', 'ميني كاندي (غطاء أبيض)'],
  ['pouch', 'كيس (بودرة احترافية)'],
];

function setMsg(text, kind = '') {
  const m = $('#msg');
  m.textContent = text;
  m.className = `msg ${kind}`;
}
function markDirty() {
  dirty = true;
  setMsg('كاين تبديلات ما تحفظوش', '');
}

async function api(path, opts = {}) {
  const r = await fetch(path, { credentials: 'same-origin', ...opts });
  let body = {};
  try { body = await r.json(); } catch (e) { /* réponse vide */ }
  return { ok: r.ok, status: r.status, body };
}

/* ---------- Affichage ---------- */
function renderSettings() {
  $('#settings').innerHTML = SETTINGS.map(([k, label, dir, long]) => `
    <label style="${long ? 'grid-column:1/-1' : ''}">${label}
      ${long
        ? `<textarea rows="2" dir="${dir}" data-set="${k}">${esc(state.settings[k])}</textarea>`
        : `<input dir="${dir}" data-set="${k}" value="${esc(state.settings[k])}">`}
    </label>`).join('');
}

function productRow(ci, pi, p) {
  return `
    <div class="prod${p.visible === false ? ' off' : ''}" data-ci="${ci}" data-pi="${pi}">
      <div class="thumb" style="--c0:${esc(p.c[0])};--c1:${esc(p.c[1])}" data-photo title="بدّل التصويرة">
        ${p.photo ? `<img src="${esc(p.photo)}" alt="">` : ''}<span>${p.photo ? 'بدّل' : '+ تصويرة'}</span>
      </div>
      <div class="pf">
        <label>الاسم<input dir="ltr" data-p="name" value="${esc(p.name)}" required></label>
        <label>الاسم بالعربية<input data-p="ar" value="${esc(p.ar)}"></label>
        <label>السعر (اختياري)<input dir="auto" data-p="price" value="${esc(p.price)}" placeholder="1500 DA"></label>
        <label>ملاحظة (مثال 250ml)<input dir="ltr" data-p="note" value="${esc(p.note)}"></label>
        <label>ألوان القنينة<span class="colors"><input type="color" data-c="0" value="${esc(p.c[0])}"><input type="color" data-c="1" value="${esc(p.c[1])}"></span></label>
        <label class="check"><input type="checkbox" data-p="visible" ${p.visible === false ? '' : 'checked'}> يبان في السيت</label>
      </div>
      <div class="pact">
        <button class="icon" type="button" data-move="-1" title="طلّعو">↑</button>
        <button class="icon" type="button" data-move="1" title="هبّطو">↓</button>
        ${p.photo ? '<button class="icon" type="button" data-nophoto title="نحّي التصويرة">⌫</button>' : ''}
        <button class="icon del" type="button" data-delp title="امسح البرودوي">✕</button>
      </div>
    </div>`;
}

function renderCols() {
  $('#cols').innerHTML = state.collections.map((c, ci) => `
    <details class="col" data-ci="${ci}" ${openCols.has(ci) ? 'open' : ''}>
      <summary>
        <span class="sw" style="background:linear-gradient(160deg,${esc(c.bg[0])},${esc(c.accent)})"></span>
        <span>${esc(c.name)}</span> <small>${c.products.length} برودوي</small>
        <span class="sp"></span>
        <button class="btn small ghost" type="button" data-movec="-1">↑</button>
        <button class="btn small ghost" type="button" data-movec="1">↓</button>
      </summary>
      <div class="col-body">
        <div class="grid">
          <label>اسم الكوليكسيون<input dir="ltr" data-c-f="name" value="${esc(c.name)}"></label>
          <label>الاسم بالعربية<input data-c-f="ar" value="${esc(c.ar)}"></label>
          <label>الشعار الصغير<input dir="ltr" data-c-f="tagline" value="${esc(c.tagline)}"></label>
          <label>شكل القنينة (3D)<select data-c-f="format">${FORMATS.map(([v, l]) => `<option value="${v}" ${c.format === v ? 'selected' : ''}>${l}</option>`).join('')}</select></label>
          <label style="grid-column:1/-1">الوصف<textarea rows="2" dir="ltr" data-c-f="text">${esc(c.text)}</textarea></label>
          <label>ألوان الخلفية<span class="colors" style="display:flex;gap:6px"><input type="color" data-bg="0" value="${esc(c.bg[0])}"><input type="color" data-bg="1" value="${esc(c.bg[1])}"></span></label>
          <label>اللون الأساسي<input type="color" data-c-f="accent" value="${esc(c.accent)}"></label>
          <label class="check"><input type="checkbox" data-c-f="dark" ${c.dark ? 'checked' : ''}> خلفية غامقة (نص أبيض)</label>
        </div>
        <div class="prods">${c.products.map((p, pi) => productRow(ci, pi, p)).join('')}</div>
        <div class="top" style="margin:14px 0 0">
          <button class="btn small" type="button" data-addp>+ برودوي جديد</button>
          <span class="sp"></span>
          <button class="btn small red" type="button" data-delc>امسح الكوليكسيون</button>
        </div>
      </div>
    </details>`).join('');
}

function render() { renderSettings(); renderCols(); }

/* ---------- Saisie ---------- */
document.addEventListener('toggle', (e) => {
  const d = e.target.closest && e.target.closest('details.col');
  if (!d) return;
  const ci = Number(d.dataset.ci);
  if (d.open) openCols.add(ci); else openCols.delete(ci);
}, true);

document.addEventListener('input', (e) => {
  const t = e.target;
  if (!state) return;
  if (t.dataset.set) { state.settings[t.dataset.set] = t.value; markDirty(); return; }
  const colEl = t.closest('details.col');
  if (!colEl) return;
  const c = state.collections[Number(colEl.dataset.ci)];
  const prodEl = t.closest('.prod');
  if (prodEl) {
    const p = c.products[Number(prodEl.dataset.pi)];
    if (t.dataset.p === 'visible') { p.visible = t.checked; prodEl.classList.toggle('off', !t.checked); }
    else if (t.dataset.p) p[t.dataset.p] = t.value;
    else if (t.dataset.c) {
      p.c[Number(t.dataset.c)] = t.value;
      prodEl.querySelector('.thumb').style.setProperty(`--c${t.dataset.c}`, t.value);
    }
  } else if (t.dataset.cF === 'dark') c.dark = t.checked;
  else if (t.dataset.cF) c[t.dataset.cF] = t.value;
  else if (t.dataset.bg) c.bg[Number(t.dataset.bg)] = t.value;
  markDirty();
});

const move = (arr, i, d) => {
  const j = i + d;
  if (j < 0 || j >= arr.length) return false;
  [arr[i], arr[j]] = [arr[j], arr[i]];
  return true;
};

let photoTarget = null;
document.addEventListener('click', (e) => {
  const t = e.target.closest('button, [data-photo]');
  if (!t || !state) return;
  const colEl = t.closest('details.col');
  const ci = colEl ? Number(colEl.dataset.ci) : -1;
  const c = state.collections[ci];
  const prodEl = t.closest('.prod');
  const pi = prodEl ? Number(prodEl.dataset.pi) : -1;

  if (t.id === 'add-col') {
    state.collections.push({ id: '', name: 'Nouvelle collection', ar: '', tagline: '', text: '', format: 'tall',
      bg: ['#f7efe2', '#e9d6b0'], accent: '#b8893a', dark: false, products: [] });
    openCols.add(state.collections.length - 1);
  } else if (t.dataset.movec) {
    e.preventDefault();
    const d = Number(t.dataset.movec);
    if (!move(state.collections, ci, d)) return;
    const wasOpen = openCols.has(ci);
    openCols.delete(ci); openCols.delete(ci + d);
    if (wasOpen) openCols.add(ci + d);
  } else if (t.hasAttribute('data-delc')) {
    if (!confirm(`نمسحو "${c.name}" وكاع البرودوي تاعها؟`)) return;
    state.collections.splice(ci, 1);
    openCols.clear();
  } else if (t.hasAttribute('data-addp')) {
    c.products.push({ name: 'Nouveau parfum', ar: '', note: '', price: '', c: [c.bg[0], c.accent], photo: '', visible: true });
  } else if (t.dataset.move) {
    if (!move(c.products, pi, Number(t.dataset.move))) return;
  } else if (t.hasAttribute('data-delp')) {
    if (!confirm(`نمسحو "${c.products[pi].name}"؟`)) return;
    c.products.splice(pi, 1);
  } else if (t.hasAttribute('data-nophoto')) {
    c.products[pi].photo = '';
  } else if (t.hasAttribute('data-photo')) {
    photoTarget = c.products[pi];
    $('#file').value = '';
    $('#file').click();
    return;
  } else return;
  markDirty();
  renderCols();
});

/* ---------- Photos : réduites dans le navigateur avant l'envoi ---------- */
async function shrink(file) {
  const bmp = await createImageBitmap(file);
  const scale = Math.min(1, 1400 / Math.max(bmp.width, bmp.height));
  const cv = document.createElement('canvas');
  cv.width = Math.round(bmp.width * scale);
  cv.height = Math.round(bmp.height * scale);
  cv.getContext('2d').drawImage(bmp, 0, 0, cv.width, cv.height);
  return new Promise((res) => cv.toBlob(res, 'image/webp', 0.86));
}

$('#file').addEventListener('change', async () => {
  const f = $('#file').files[0];
  if (!f || !photoTarget) return;
  setMsg('راهي تتبعث التصويرة…');
  try {
    const blob = (await shrink(f)) || f;
    const r = await api('/api/upload', { method: 'POST', headers: { 'Content-Type': blob.type || f.type }, body: blob });
    if (!r.ok) throw new Error(r.body.error || 'فشل');
    photoTarget.photo = r.body.url;
    markDirty();
    renderCols();
    setMsg('التصويرة تبعثت. ما تنساش "حفظ التبديلات".', 'ok');
  } catch (err) {
    setMsg(`ما قدرتش نبعث التصويرة: ${err.message}`, 'err');
  }
});

/* ---------- Enregistrement ---------- */
$('#save').addEventListener('click', async () => {
  const btn = $('#save');
  btn.disabled = true;
  setMsg('راهو يتحفظ…');
  try {
    const r = await api('/api/save', {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ data: state }),
    });
    if (r.status === 401) { showLogin('الجلسة كملت، عاود ادخل.'); return; }
    if (!r.ok) throw new Error(r.body.error || `خطأ ${r.status}`);
    state = r.body.data;
    dirty = false;
    render();
    setMsg('تحفظ ✓ السيت تبدّل', 'ok');
  } catch (err) {
    setMsg(`ما تحفظش: ${err.message}`, 'err');
  } finally {
    btn.disabled = false;
  }
});

window.addEventListener('beforeunload', (e) => { if (dirty) { e.preventDefault(); e.returnValue = ''; } });

/* ---------- Connexion ---------- */
function showLogin(msg = '') {
  $('#app').hidden = true; $('#bar').hidden = true; $('#login').hidden = false;
  $('#login-msg').textContent = msg;
  $('#pw').focus();
}

async function showApp() {
  const r = await api('/api/content');
  if (!r.ok) { showLogin('ما قدرتش نجيب البيانات من القاعدة.'); return; }
  state = r.body;
  state.settings = state.settings || {};
  $('#login').hidden = true; $('#app').hidden = false; $('#bar').hidden = false;
  render();
  setMsg('');
}

$('#login-form').addEventListener('submit', async (e) => {
  e.preventDefault();
  const r = await api('/api/login', {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ password: $('#pw').value }),
  });
  $('#pw').value = '';
  if (r.ok) return showApp();
  const errors = {
    wrong_password: 'كلمة السر غالطة.',
    too_many: 'غلطت بزاف. عاود جرب بعد 15 دقيقة.',
    not_configured: 'السيرفر ما راهوش مضبوط (متغيرات البيئة ناقصة في Vercel).',
  };
  $('#login-msg').textContent = errors[r.body.error] || 'خطأ، عاود جرب.';
});

$('#logout').addEventListener('click', async () => {
  if (dirty && !confirm('كاين تبديلات ما تحفظوش. نخرج؟')) return;
  await api('/api/logout', { method: 'POST' });
  dirty = false;
  showLogin();
});

(async () => {
  const s = await api('/api/session');
  if (s.ok && s.body.admin) showApp(); else showLogin();
})();
