// Scène 3D : un flacon Evoria qui suit la page (hero puis vitrine des collections).
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { animate, frame, cancelFrame } from 'motion';

const TAU = Math.PI * 2;

/* ---------- Textures dessinées sur canvas ---------- */

function sleeveTexture(p, format, w, h) {
  const cv = document.createElement('canvas');
  cv.width = w; cv.height = h;
  const g = cv.getContext('2d');
  const [c0, c1] = p.c;
  const grad = g.createLinearGradient(0, 0, 0, h);
  grad.addColorStop(0, c0); grad.addColorStop(1, c1);
  g.fillStyle = grad; g.fillRect(0, 0, w, h);

  // effet marbre : taches douces + veines fines (aléatoire stable par produit)
  let seed = [...p.name].reduce((a, ch) => a * 31 + ch.charCodeAt(0), 7) >>> 0;
  const rnd = () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296);
  for (let i = 0; i < 6; i++) {
    const x = rnd() * w, y = rnd() * h, r = 80 + rnd() * 200;
    const blob = g.createRadialGradient(x, y, 0, x, y, r);
    const c = i % 2 ? c0 : c1;
    blob.addColorStop(0, c); blob.addColorStop(1, 'transparent');
    g.globalAlpha = 0.45; g.fillStyle = blob;
    g.fillRect(x - r, y - r, r * 2, r * 2);
  }
  g.lineCap = 'round'; g.strokeStyle = '#fff';
  for (let i = 0; i < 14; i++) {
    g.globalAlpha = 0.08 + rnd() * 0.22;
    g.lineWidth = 1.5 + rnd() * (i < 4 ? 26 : 5);
    let x = -40, y = rnd() * h;
    g.beginPath(); g.moveTo(x, y);
    while (x < w + 40) {
      const nx = x + 120 + rnd() * 160, ny = y + (rnd() - 0.5) * 220;
      g.quadraticCurveTo(x + (nx - x) / 2, y + (rnd() - 0.5) * 260, nx, ny);
      x = nx; y = ny;
    }
    g.stroke();
  }
  g.globalAlpha = 1;
  const cx = w / 2;

  if (format === 'mini' || format === 'candy') {
    if (format === 'mini') {
      g.fillStyle = 'rgba(255,255,255,.6)';
      for (let i = 0; i < 6; i++) for (let j = 0; j < 9; j++) {
        g.beginPath(); g.arc(cx + 60 + i * 24, 40 + j * 36, 4, 0, TAU); g.fill();
      }
    }
    g.save(); g.translate(cx - 20, h - 30); g.rotate(-Math.PI / 2);
    g.fillStyle = '#fff';
    if (format === 'candy') {
      g.font = '800 74px Montserrat, Arial'; g.fillText(p.name, 0, 0);
      g.font = '500 26px Montserrat, Arial'; g.fillText('EVORIA', 0, -80);
    } else {
      g.font = '500 58px Montserrat, Arial';
      if ('letterSpacing' in g) g.letterSpacing = '10px';
      g.fillText('EVORIA', 0, 0);
      if ('letterSpacing' in g) g.letterSpacing = '0px';
      g.font = '46px "Great Vibes", Georgia, serif'; g.fillText(p.name, 0, 64);
    }
    g.restore();
  } else {
    // médaillon blanc + nom en script
    const cy = h * 0.6;
    g.fillStyle = 'rgba(255,255,255,.95)';
    g.beginPath(); g.arc(cx, cy, 98, 0, TAU); g.fill();
    g.strokeStyle = p.g || '#d4ad5a'; g.lineWidth = 3;
    g.beginPath(); g.arc(cx, cy, 88, 0, TAU); g.stroke();
    g.fillStyle = p.c[1]; g.textAlign = 'center'; g.textBaseline = 'middle';
    const words = p.name.split(' ');
    const lines = words.length > 2 ? [words.slice(0, -1).join(' '), words.at(-1)] : words.length === 2 ? words : [p.name];
    g.font = `${lines.length > 1 ? 40 : 50}px "Great Vibes", Georgia, serif`;
    lines.forEach((l, i) => g.fillText(l, cx, cy + (i - (lines.length - 1) / 2) * 40));
    if (p.ar) { g.font = '600 22px Cairo, Arial'; g.fillText(p.ar, cx, cy + 66); }
    g.save(); g.translate(cx - 150, h * 0.86); g.rotate(-Math.PI / 2);
    g.fillStyle = '#fff'; g.font = '500 54px Montserrat, Arial'; g.textAlign = 'left';
    if ('letterSpacing' in g) g.letterSpacing = '12px';
    g.fillText('EVORIA', 0, 0);
    g.restore();
  }
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

function pouchTexture(p) {
  const cv = document.createElement('canvas');
  cv.width = 512; cv.height = 680;
  const g = cv.getContext('2d');
  const grad = g.createLinearGradient(0, 0, 0, 680);
  grad.addColorStop(0, p.c[0]); grad.addColorStop(1, p.c[1]);
  g.fillStyle = grad; g.fillRect(0, 0, 512, 680);
  g.fillStyle = '#fff'; g.textAlign = 'center';
  g.font = '500 40px Montserrat, Arial';
  if ('letterSpacing' in g) g.letterSpacing = '10px';
  g.fillText('EVORIA', 256, 90);
  if ('letterSpacing' in g) g.letterSpacing = '0px';
  g.font = '800 92px Montserrat, Arial';
  const n = p.name.toUpperCase();
  if (n.length > 6) { g.fillText(n.slice(0, 4), 256, 300); g.fillText(n.slice(4), 256, 395); }
  else g.fillText(n, 256, 340);
  g.font = '600 34px Montserrat, Arial'; g.fillText(p.note || '', 256, 500);
  g.font = '500 24px Montserrat, Arial'; g.fillText('+ KERATIN COMPLEX', 256, 600);
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function shadowTexture() {
  const cv = document.createElement('canvas');
  cv.width = cv.height = 128;
  const g = cv.getContext('2d');
  const r = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  r.addColorStop(0, 'rgba(0,0,0,.35)'); r.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = r; g.fillRect(0, 0, 128, 128);
  return new THREE.CanvasTexture(cv);
}

function dotTexture() {
  const cv = document.createElement('canvas');
  cv.width = cv.height = 64;
  const g = cv.getContext('2d');
  const r = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(0.4, 'rgba(255,255,255,.6)'); r.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = r; g.fillRect(0, 0, 64, 64);
  return new THREE.CanvasTexture(cv);
}

/* ---------- Modèles ---------- */

const METALS = {
  classic: { color: '#d8ad55', metalness: 1, roughness: 0.22 },
  tall: { color: '#d5dbe2', metalness: 1, roughness: 0.18 },
  slim: { color: '#1a1a1a', metalness: 0.6, roughness: 0.3 },
};

function glassMat() {
  return new THREE.MeshPhysicalMaterial({
    color: '#ffffff', transparent: true, opacity: 0.12, roughness: 0.02,
    metalness: 0, clearcoat: 1, clearcoatRoughness: 0, envMapIntensity: 1.6, depthWrite: false,
  });
}

function sprayBottle(p, format) {
  const grp = new THREE.Group();
  const R = 0.58;
  const prof = [[0, 0], [0.5, 0], [0.57, 0.04], [R, 0.14], [R, 2.05], [0.55, 2.22], [0.42, 2.33], [0.21, 2.38], [0.2, 2.5]]
    .map(([x, y]) => new THREE.Vector2(x, y));
  const glass = new THREE.Mesh(new THREE.LatheGeometry(prof, 96), glassMat());
  glass.renderOrder = 2;

  const tex = sleeveTexture(p, format, 1024, 590);
  const sleeve = new THREE.Mesh(
    new THREE.CylinderGeometry(R - 0.012, R - 0.012, 1.95, 96, 1, true, Math.PI, TAU),
    new THREE.MeshPhysicalMaterial({ map: tex, roughness: 0.4, clearcoat: 0.8, clearcoatRoughness: 0.15, envMapIntensity: 0.6 })
  );
  sleeve.position.y = 1.1;
  const base = new THREE.Mesh(new THREE.CylinderGeometry(R - 0.03, 0.5, 0.14, 64),
    new THREE.MeshPhysicalMaterial({ color: p.c[1], roughness: 0.2, transmission: 0, opacity: 0.85, transparent: true }));
  base.position.y = 0.07;

  const m = METALS[format] || METALS.tall;
  const metal = new THREE.MeshStandardMaterial({ ...m, color: p.g || m.color });
  const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.25, 0.34, 48), metal);
  collar.position.y = 2.62;
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.25, 0.025, 12, 48), metal);
  ring.rotation.x = Math.PI / 2; ring.position.y = 2.46;
  const headMat = format === 'classic' ? metal : new THREE.MeshPhysicalMaterial({ color: '#f7f7f7', roughness: 0.35, clearcoat: 0.5 });
  const head = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.18, 0.4, 40), headMat);
  head.position.y = 2.98;
  const top = new THREE.Mesh(new THREE.SphereGeometry(0.17, 32, 12, 0, TAU, 0, Math.PI / 2), headMat);
  top.position.y = 3.18;
  const nozzle = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.16, 16), headMat);
  nozzle.rotation.z = Math.PI / 2; nozzle.position.set(0.24, 3.05, 0);
  // capot transparent
  const over = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.9, 48, 1, true), glassMat());
  over.position.y = 2.9; over.material.opacity = 0.12;

  grp.add(sleeve, base, glass, collar, ring, head, top, nozzle, over);
  grp.position.y = -1.65;
  const wrap = new THREE.Group(); wrap.add(grp);
  return wrap;
}

function miniBottle(p, format) {
  const grp = new THREE.Group();
  const R = 0.66;
  const prof = [[0, 0], [0.58, 0], [0.65, 0.05], [R, 0.14], [R, 1.62], [0.6, 1.66]].map(([x, y]) => new THREE.Vector2(x, y));
  const glass = new THREE.Mesh(new THREE.LatheGeometry(prof, 96), glassMat());
  glass.renderOrder = 2;
  const sleeve = new THREE.Mesh(
    new THREE.CylinderGeometry(R - 0.012, R - 0.012, 1.48, 96, 1, true, Math.PI, TAU),
    new THREE.MeshPhysicalMaterial({ map: sleeveTexture(p, format, 1024, 360), roughness: 0.3, clearcoat: 1, clearcoatRoughness: 0.1 })
  );
  sleeve.position.y = 0.86;
  const capColor = format === 'candy' ? '#fbfbfb' : p.c[1];
  const capMat = new THREE.MeshPhysicalMaterial({ color: capColor, roughness: 0.28, clearcoat: 1, clearcoatRoughness: 0.08 });
  const cap = new THREE.Mesh(new THREE.CylinderGeometry(R + 0.01, R + 0.01, 0.86, 96), capMat);
  cap.position.y = 2.12;
  const capTop = new THREE.Mesh(new THREE.TorusGeometry(R - 0.05, 0.06, 16, 96), capMat);
  capTop.rotation.x = Math.PI / 2; capTop.position.y = 2.55;
  const capDisc = new THREE.Mesh(new THREE.CircleGeometry(R - 0.04, 64), capMat);
  capDisc.rotation.x = -Math.PI / 2; capDisc.position.y = 2.6;
  const ring = new THREE.Mesh(new THREE.CylinderGeometry(R + 0.012, R + 0.012, 0.05, 96),
    new THREE.MeshStandardMaterial({ color: '#d9b35e', metalness: 1, roughness: 0.25 }));
  ring.position.y = 1.67;
  grp.add(sleeve, glass, cap, capTop, capDisc, ring);
  grp.position.y = -1.3;
  const wrap = new THREE.Group(); wrap.add(grp);
  wrap.scale.setScalar(1.12);
  return wrap;
}

function pouch(p) {
  const grp = new THREE.Group();
  const body = new THREE.Mesh(new RoundedBoxGeometry(1.8, 2.6, 0.34, 6, 0.1),
    new THREE.MeshStandardMaterial({ color: '#dfe3e8', metalness: 0.95, roughness: 0.22 }));
  const front = new THREE.Mesh(new THREE.PlaneGeometry(1.36, 1.8),
    new THREE.MeshPhysicalMaterial({ map: pouchTexture(p), roughness: 0.4, clearcoat: 0.6 }));
  front.position.set(0, -0.15, 0.176);
  const zip = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.05, 0.36),
    new THREE.MeshStandardMaterial({ color: '#b7bec6', metalness: 1, roughness: 0.3 }));
  zip.position.y = 1.0;
  grp.add(body, front, zip);
  return grp;
}

/* ---------- Scène ---------- */

export function createStage(canvas) {
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  } catch (e) {
    return null;
  }
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 0.95;
  renderer.outputColorSpace = THREE.SRGBColorSpace;

  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;

  const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 60);
  camera.position.set(0, 0, 10);

  const key = new THREE.DirectionalLight('#fff4e6', 2.2); key.position.set(3, 4, 5);
  const rim = new THREE.DirectionalLight('#ffffff', 1.4); rim.position.set(-4, 2, -3);
  scene.add(key, rim, new THREE.AmbientLight('#ffffff', 0.25));

  // le groupe « héros » : flacon + ombre
  const hero = new THREE.Group();
  const holder = new THREE.Group();
  hero.add(holder);
  const shadow = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 0.7),
    new THREE.MeshBasicMaterial({ map: shadowTexture(), transparent: true, depthWrite: false }));
  shadow.rotation.x = -Math.PI / 2 + 0.25; shadow.position.y = -1.85;
  hero.add(shadow);
  scene.add(hero);

  // particules flottantes (bulles / pétales)
  const N = 140;
  const pos = new Float32Array(N * 3);
  const speed = new Float32Array(N);
  for (let i = 0; i < N; i++) {
    pos[i * 3] = (Math.random() - 0.5) * 18;
    pos[i * 3 + 1] = (Math.random() - 0.5) * 11;
    pos[i * 3 + 2] = (Math.random() - 0.5) * 6 - 1;
    speed[i] = 0.15 + Math.random() * 0.45;
  }
  const pGeo = new THREE.BufferGeometry();
  pGeo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const pMat = new THREE.PointsMaterial({ size: 0.16, map: dotTexture(), color: '#d4ad5a', transparent: true, opacity: 0.7, depthWrite: false });
  const points = new THREE.Points(pGeo, pMat);
  scene.add(points);

  let anchors = [];
  let current = null;
  let pending = null;
  let swapT = 1; // 0 → 1 : animation de changement (Motion)
  let spinBoost = 0;
  let swapAnim = null;
  let spinAnim = null;
  const pointer = { x: 0, y: 0 };
  const accent = new THREE.Color('#d4ad5a');
  const tmp = new THREE.Vector3();
  const target = { x: 0, y: 0, s: 1, vis: 0 };
  let visible = 0;
  let drag = null;
  let userRot = 0;
  let cleared = false;

  function build(p, format) {
    if (format === 'pouch') return pouch(p);
    if (format === 'mini' || format === 'candy') return miniBottle(p, format);
    return sprayBottle(p, format);
  }

  function dispose(obj) {
    obj.traverse((o) => {
      if (o.geometry) o.geometry.dispose();
      if (o.material) {
        if (o.material.map) o.material.map.dispose();
        o.material.dispose();
      }
    });
  }

  function setProduct(p, format, colAccent) {
    if (colAccent) accent.set(colAccent);
    if (!current) {
      current = build(p, format);
      holder.add(current);
      return;
    }
    pending = { p, format };
    // le flacon rétrécit en tournant, change à mi-course, puis revient
    swapAnim?.stop(); spinAnim?.stop();
    swapAnim = animate(0, 1, { duration: 0.45, ease: 'linear', onUpdate: (v) => { swapT = v; } });
    spinAnim = animate(1, 0, { duration: 1.2, ease: [0.05, 0.7, 0.1, 1], onUpdate: (v) => { spinBoost = v; } });
  }

  function resize() {
    const w = window.innerWidth, h = window.innerHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  }
  window.addEventListener('resize', resize);
  resize();

  window.addEventListener('pointermove', (e) => {
    pointer.x = (e.clientX / window.innerWidth) * 2 - 1;
    pointer.y = (e.clientY / window.innerHeight) * 2 - 1;
    if (drag) { userRot += (e.clientX - drag) * 0.012; drag = e.clientX; }
  }, { passive: true });
  // on peut faire tourner le flacon en le glissant sur sa zone
  const startDrag = (e) => { drag = e.clientX; };
  window.addEventListener('pointerup', () => { drag = null; });

  // position écran → monde (plan z = 0)
  const worldH = () => 2 * camera.position.z * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
  function screenToWorld(x, y) {
    tmp.set((x / window.innerWidth) * 2 - 1, -(y / window.innerHeight) * 2 + 1, 0.5).unproject(camera);
    tmp.sub(camera.position).normalize();
    const d = -camera.position.z / tmp.z;
    return camera.position.clone().add(tmp.multiplyScalar(d));
  }

  function updateAnchor() {
    let best = null, bestVis = 0;
    for (const el of anchors) {
      const r = el.getBoundingClientRect();
      const vh = window.innerHeight;
      const visH = Math.max(0, Math.min(r.bottom, vh) - Math.max(r.top, 0));
      const v = r.height ? visH / Math.min(r.height, vh) : 0;
      if (v > bestVis) { bestVis = v; best = r; }
    }
    target.vis = Math.min(1, bestVis * 1.4);
    if (best) {
      const w = screenToWorld(best.left + best.width / 2, best.top + best.height / 2);
      target.x = w.x; target.y = w.y;
      const fitH = (Math.min(best.height, window.innerHeight) * 0.78 / window.innerHeight) * worldH() / 3.6;
      const fitW = (best.width * 0.9 / window.innerWidth) * worldH() * camera.aspect / 1.9;
      target.s = Math.max(0.35, Math.min(fitH, fitW, 1.6));
    }
  }

  // boucle de rendu sur l'horloge de Motion
  let t = 0;
  function tick({ delta }) {
    const dt = Math.min(delta / 1000, 0.05);
    t += dt;
    updateAnchor();
    visible += (target.vis - visible) * Math.min(1, dt * 6);
    if (visible < 0.02 && target.vis === 0) { // rien à dessiner : on vide le canvas une fois
      if (!cleared) { renderer.clear(); cleared = true; }
      return;
    }
    cleared = false;

    // changement de produit : on remplace le flacon à mi-course
    if (pending && swapT >= 0.5) {
      holder.remove(current); dispose(current);
      current = build(pending.p, pending.format);
      holder.add(current);
      pending = null;
    }
    const pop = swapT < 1 ? Math.abs(Math.cos(swapT * Math.PI)) : 1;

    hero.position.x += (target.x - hero.position.x) * Math.min(1, dt * 5);
    hero.position.y += (target.y + Math.sin(t * 1.2) * 0.08 - hero.position.y) * Math.min(1, dt * 5);
    const s = target.s * (0.25 + 0.75 * visible) * (0.2 + 0.8 * pop);
    hero.scale.setScalar(hero.scale.x + (s - hero.scale.x) * Math.min(1, dt * 7));
    holder.rotation.y = t * 0.35 + userRot + spinBoost * TAU + pointer.x * 0.35;
    holder.rotation.x = pointer.y * 0.12;
    holder.rotation.z = Math.sin(t * 0.8) * 0.04;
    shadow.material.opacity = 0.9 * pop;

    pMat.color.lerp(accent, Math.min(1, dt * 3));
    pMat.opacity = 0.25 + 0.45 * visible;
    const arr = pGeo.attributes.position.array;
    for (let i = 0; i < N; i++) {
      arr[i * 3 + 1] += speed[i] * dt * 0.6;
      arr[i * 3] += Math.sin(t + i) * dt * 0.05;
      if (arr[i * 3 + 1] > 6) arr[i * 3 + 1] = -6;
    }
    pGeo.attributes.position.needsUpdate = true;

    renderer.render(scene, camera);
  }
  frame.render(tick, true);

  return {
    setProduct,
    setAnchors(list) {
      anchors = list;
      list.forEach((el) => el.addEventListener('pointerdown', startDrag));
    },
    stop() { cancelFrame(tick); swapAnim?.stop(); spinAnim?.stop(); },
  };
}
