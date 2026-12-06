// Toutes les animations de la page passent par Motion (motion.dev).
import { animate, inView, hover, stagger, frame, MotionGlobalConfig } from 'motion';

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const root = document.documentElement;

export const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
// mouvement réduit : chaque animation saute directement à son état final
if (reduceMotion) MotionGlobalConfig.skipAnimations = true;

const EASE = [0.2, 0.8, 0.2, 1];
const SPRING = { type: 'spring', stiffness: 380, damping: 26 };
const accent = () => getComputedStyle(root).getPropertyValue('--accent').trim();

/* ---------- Couleurs de la collection ---------- */
const INK = { light: '#2a1d22', dark: '#f6ead8' };
export function themeTo(col) {
  root.dataset.dark = col.dark ? '1' : '0';
  animate(root, {
    '--bg1': col.bg[0],
    '--bg2': col.bg[1],
    '--accent': col.accent,
    '--ink': col.dark ? INK.dark : INK.light,
  }, { duration: 1.2, ease: 'easeInOut' });
}

/* ---------- Apparitions au défilement ---------- */
// les éléments qui entrent ensemble apparaissent en cascade
let queue = [];
function flush() {
  const els = queue; queue = [];
  const chapters = els.filter((el) => el.classList.contains('chapter'));
  const others = els.filter((el) => !el.classList.contains('chapter'));
  if (others.length) animate(others, { opacity: [0, 1], y: [26, 0] }, { duration: 0.8, ease: EASE, delay: stagger(0.08) });
  // l'opacité des chapitres suit le chapitre actif : on ne fait glisser que la position
  if (chapters.length) animate(chapters, { y: [20, 0] }, { duration: 0.6, ease: EASE });
}
export function reveal(els) {
  els.forEach((el) => inView(el, () => {
    if (el.dataset.shown) return;
    el.dataset.shown = '1';
    if (!queue.length) frame.render(flush);
    queue.push(el);
  }, { amount: 0.12 }));
}

export function activeChapter(chapters, active) {
  chapters.forEach((c) => {
    const on = c === active;
    c.classList.toggle('active', on);
    animate(c, { opacity: on ? 1 : 0.35 }, { duration: 0.6, ease: 'easeOut' });
  });
}

// cartes réaffichées par un filtre du catalogue
export function showCards(cards) {
  cards.forEach((c) => { c.dataset.shown = '1'; });
  animate(cards.slice(0, 16), { opacity: [0, 1], y: [16, 0] }, { duration: 0.45, ease: EASE, delay: stagger(0.035) });
  animate(cards.slice(16), { opacity: 1, y: 0 }, { duration: 0 });
}

/* ---------- Survols ---------- */
// anime au survol, puis revient et rend la main au CSS (qui suit les couleurs du thème)
const RESTING = { y: 0, rotate: 0, scale: 1 };
const cssName = (k) => (k.startsWith('--') ? k : k.replace(/[A-Z]/g, (m) => `-${m.toLowerCase()}`));
function onHover(target, to) {
  hover(target, (el) => {
    const props = to(el);
    animate(el, props, SPRING);
    return () => {
      const back = {};
      for (const k of Object.keys(props)) {
        if (k in RESTING) { back[k] = RESTING[k]; continue; }
        if (k.startsWith('--')) { back[k] = 0; continue; }
        // valeur que donne le CSS sans le style posé par l'animation
        const now = el.style.getPropertyValue(cssName(k));
        el.style.removeProperty(cssName(k));
        back[k] = getComputedStyle(el)[k];
        el.style.setProperty(cssName(k), now);
      }
      animate(el, back, { duration: 0.3, ease: 'easeOut' }).then(() => {
        Object.keys(back).forEach((k) => { if (!(k in RESTING) && !k.startsWith('--')) el.style.removeProperty(cssName(k)); });
      });
    };
  });
}

function hovers() {
  onHover('.btn:not(.ghost)', (el) => {
    const sh = getComputedStyle(el).boxShadow;
    return sh && sh !== 'none'
      ? { y: -2, boxShadow: sh.replace(/0px 10px 30px/, '0px 16px 36px') }
      : { y: -2 };
  });
  onHover('.btn.ghost', () => ({ y: -2, borderColor: accent(), color: accent() }));
  onHover('.chips button', () => ({ y: -1, borderColor: accent() }));
  onHover('.ccard', () => ({ y: -4, borderColor: accent() }));
  onHover('.nav a', () => ({ '--u': 1 }));

  // cartes : le visuel se soulève, le halo et l'ombre s'intensifient
  hover('.card', (card) => {
    const art = $('.art', card);
    const photo = card.classList.contains('photo');
    animate(art, photo ? { scale: 1.03 } : { y: -6, rotate: -4, scale: 1.04 }, { duration: 0.5, ease: EASE });
    animate(card, { '--glow': 1, '--lift': 1 }, { duration: 0.35, ease: 'easeOut' });
    return () => {
      animate(art, { y: 0, rotate: 0, scale: 1 }, { duration: 0.5, ease: EASE });
      animate(card, { '--glow': 0, '--lift': 0 }, { duration: 0.35, ease: 'easeOut' });
    };
  });
}

/* ---------- Boucles décoratives ---------- */
function loops() {
  if (reduceMotion) return;
  animate('.marquee div', { x: ['0%', '-50%'] }, { duration: 40, ease: 'linear', repeat: Infinity });
  animate('.scroll span', { opacity: [0, 1, 0], y: [0, 4, 14] },
    { duration: 1.8, times: [0, 0.3, 1], ease: 'easeInOut', repeat: Infinity });
  const glow = (r, a) => `0px 0px 0px ${r}px rgba(31, 174, 91, ${a}), 0px 14px 30px -8px rgba(31, 174, 91, 0.7)`;
  animate('.fab', { boxShadow: [glow(0, 0.5), glow(14, 0), glow(0, 0.5)] },
    { duration: 2.6, ease: 'easeInOut', repeat: Infinity });
}

/* ---------- Menu mobile ---------- */
const mobile = window.matchMedia('(max-width: 820px)');
function menu() {
  const [a, b] = $$('#burger span');
  const nav = $('.nav');
  const set = (open) => {
    document.body.classList.toggle('menu', open);
    if (!mobile.matches) return;
    animate(a, { y: open ? 4 : 0, rotate: open ? 45 : 0 }, { duration: 0.3, ease: EASE });
    animate(b, { y: open ? -4 : 0, rotate: open ? -45 : 0 }, { duration: 0.3, ease: EASE });
    animate(nav, { y: open ? ['-120%', '0%'] : ['0%', '-120%'] }, { duration: 0.35, ease: EASE });
  };
  $('#burger').addEventListener('click', () => set(!document.body.classList.contains('menu')));
  $$('.nav a').forEach((el) => el.addEventListener('click', () => set(false)));
  // en passant sur grand écran, on retire les styles posés pour le menu mobile
  mobile.addEventListener('change', () => {
    document.body.classList.remove('menu');
    [a, b, nav].forEach((el) => { el.style.transform = ''; });
  });
}

/* ---------- Fenêtre de commande ---------- */
export function openDialog(dlg) {
  if (typeof dlg.showModal === 'function') dlg.showModal(); else dlg.setAttribute('open', '');
  animate(dlg, { opacity: [0, 1], y: [24, 0], scale: [0.97, 1] }, { duration: 0.4, ease: EASE });
}
export function closeDialog(dlg) {
  if (!dlg.open) return;
  animate(dlg, { opacity: 0, y: 16, scale: 0.98 }, { duration: 0.2, ease: 'easeIn' }).then(() => dlg.close());
}

// nom du parfum affiché dans la vitrine
export function swapText(el, text) {
  if (el.textContent === text) return;
  if (!el.textContent) { el.textContent = text; return; }
  animate(el, { opacity: 0, y: -8 }, { duration: 0.18, ease: 'easeIn' }).then(() => {
    el.textContent = text;
    animate(el, { opacity: [0, 1], y: [8, 0] }, { duration: 0.3, ease: 'easeOut' });
  });
}

export function initPage() {
  hovers();
  loops();
  menu();
}
