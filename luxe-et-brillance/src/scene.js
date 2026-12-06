// Scène 3D en fond de page : un bracelet de perles et d'or avec un cœur, une bague,
// des perles et des paillettes qui flottent derrière tout le site.
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

const TAU = Math.PI * 2;

function heartShape() {
  const s = new THREE.Shape();
  s.moveTo(0, -0.5);
  s.bezierCurveTo(-0.1, -0.38, -0.62, -0.08, -0.62, 0.22);
  s.bezierCurveTo(-0.62, 0.48, -0.42, 0.62, -0.25, 0.62);
  s.bezierCurveTo(-0.12, 0.62, -0.03, 0.55, 0, 0.44);
  s.bezierCurveTo(0.03, 0.55, 0.12, 0.62, 0.25, 0.62);
  s.bezierCurveTo(0.42, 0.62, 0.62, 0.48, 0.62, 0.22);
  s.bezierCurveTo(0.62, -0.08, 0.1, -0.38, 0, -0.5);
  return s;
}

function sparkTexture() {
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const g = c.getContext('2d');
  const r = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  r.addColorStop(0, 'rgba(255,255,255,1)');
  r.addColorStop(0.25, 'rgba(255,236,200,.8)');
  r.addColorStop(1, 'rgba(255,220,230,0)');
  g.fillStyle = r;
  g.fillRect(0, 0, 64, 64);
  // petite croix d'éclat
  g.globalCompositeOperation = 'lighter';
  g.fillStyle = 'rgba(255,255,255,.55)';
  g.fillRect(31, 4, 2, 56);
  g.fillRect(4, 31, 56, 2);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

export function createStage(canvas, { anchor, reduceMotion }) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  const mobile = matchMedia('(max-width: 760px)').matches;
  renderer.setPixelRatio(Math.min(devicePixelRatio, mobile ? 1.5 : 2));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.08;

  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;

  const camera = new THREE.PerspectiveCamera(35, 1, 0.1, 100);
  camera.position.set(0, 0, 12);

  scene.add(new THREE.HemisphereLight(0xffe4ee, 0x8a4560, 0.9));
  const key = new THREE.DirectionalLight(0xfff1dc, 2.2);
  key.position.set(4, 6, 8);
  scene.add(key);
  const rim = new THREE.PointLight(0xff8fb8, 30, 30);
  rim.position.set(-5, -2, 4);
  scene.add(rim);

  /* ---------- matières ---------- */
  const pearl = new THREE.MeshPhysicalMaterial({
    color: 0xfff4f0, roughness: 0.16, clearcoat: 1, clearcoatRoughness: 0.06,
    sheen: 1, sheenColor: new THREE.Color(0xffc4d8), sheenRoughness: 0.35,
    iridescence: 0.55, iridescenceIOR: 1.3,
  });
  const gold = new THREE.MeshStandardMaterial({ color: 0xe6bb62, metalness: 1, roughness: 0.2 });
  const roseGold = new THREE.MeshStandardMaterial({ color: 0xf7c2b6, metalness: 1, roughness: 0.16 });
  const gem = new THREE.MeshPhysicalMaterial({
    color: 0xff7aa8, metalness: 0, roughness: 0.02, transmission: 0.85, thickness: 0.6, ior: 2.1,
    clearcoat: 1, flatShading: true,
  });

  /* ---------- bracelet ---------- */
  const piece = new THREE.Group();
  const bracelet = new THREE.Group();
  piece.add(bracelet);

  const N = 34, R = 2.15;
  const pearlGeo = new THREE.SphereGeometry(0.27, 32, 24);
  const beadGeo = new THREE.IcosahedronGeometry(0.2, 0);
  const nGold = Math.ceil(N / 3);
  const pearls = new THREE.InstancedMesh(pearlGeo, pearl, N - nGold);
  const beads = new THREE.InstancedMesh(beadGeo, gold, nGold);
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), v = new THREE.Vector3(), sc = new THREE.Vector3(1, 1, 1);
  let ip = 0, ib = 0;
  for (let i = 0; i < N; i++) {
    const a = (i / N) * TAU;
    v.set(Math.cos(a) * R, Math.sin(a) * R, 0);
    q.setFromEuler(new THREE.Euler(a, a * 2, 0));
    if (i % 3 === 0) beads.setMatrixAt(ib++, m.compose(v, q, sc));
    else pearls.setMatrixAt(ip++, m.compose(v, q, sc));
  }
  bracelet.add(pearls, beads);

  // fil doré très fin qui relie les perles
  const wire = new THREE.Mesh(new THREE.TorusGeometry(R, 0.025, 8, 160), gold);
  bracelet.add(wire);

  // breloque cœur
  const heart = new THREE.Mesh(
    new THREE.ExtrudeGeometry(heartShape(), { depth: 0.16, bevelEnabled: true, bevelThickness: 0.08, bevelSize: 0.06, bevelSegments: 6, curveSegments: 32 }),
    roseGold,
  );
  heart.geometry.center();
  heart.scale.setScalar(0.95);
  const charm = new THREE.Group();
  const ringLink = new THREE.Mesh(new THREE.TorusGeometry(0.12, 0.035, 10, 32), gold);
  ringLink.position.y = 0.62;
  charm.add(heart, ringLink);
  charm.position.set(0, -R - 0.78, 0.05);
  bracelet.add(charm);

  // bague avec pierre
  const ring = new THREE.Group();
  const band = new THREE.Mesh(new THREE.TorusGeometry(0.78, 0.11, 24, 96), gold);
  const setting = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.12, 0.22, 6), gold);
  setting.position.y = 0.92;
  const stone = new THREE.Mesh(new THREE.OctahedronGeometry(0.34, 0), gem);
  stone.scale.set(1, 0.8, 1);
  stone.position.y = 1.2;
  ring.add(band, setting, stone);
  ring.position.set(2.5, 2.0, -1.2);
  ring.scale.setScalar(0.85);
  piece.add(ring);
  scene.add(piece);

  /* ---------- perles et perles d'or qui flottent ---------- */
  const FLOAT = mobile ? 22 : 36;
  const floatP = new THREE.InstancedMesh(new THREE.SphereGeometry(0.16, 20, 14), pearl, FLOAT);
  const floatG = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.12, 0), gold, Math.round(FLOAT / 2));
  const floaters = [];
  const seedRand = (() => { let s = 7; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); })();
  const addFloaters = (mesh) => {
    for (let i = 0; i < mesh.count; i++) {
      floaters.push({
        mesh, i,
        x: (seedRand() - 0.5) * 16, y: (seedRand() - 0.5) * 12, z: -2 - seedRand() * 8,
        s: 0.5 + seedRand() * 1.1, sp: 0.2 + seedRand() * 0.5, ph: seedRand() * TAU,
      });
    }
  };
  addFloaters(floatP);
  addFloaters(floatG);
  const field = new THREE.Group();
  field.add(floatP, floatG);
  scene.add(field);

  // paillettes
  const SP = mobile ? 160 : 320;
  // motif répété deux fois en hauteur (période 16) pour boucler sans saut au scroll
  const sparkPos = new Float32Array(SP * 2 * 3);
  for (let i = 0; i < SP; i++) {
    const x = (seedRand() - 0.5) * 22, y = (seedRand() - 0.5) * 16, z = -1 - seedRand() * 10;
    sparkPos.set([x, y, z, x, y - 16, z], i * 6);
  }
  const sparkGeo = new THREE.BufferGeometry();
  sparkGeo.setAttribute('position', new THREE.BufferAttribute(sparkPos, 3));
  const sparks = new THREE.Points(sparkGeo, new THREE.PointsMaterial({
    size: 0.16, map: sparkTexture(), transparent: true, depthWrite: false,
    blending: THREE.AdditiveBlending, color: 0xffe2b8,
  }));
  scene.add(sparks);

  /* ---------- interaction ---------- */
  let W = 1, H = 1;
  const resize = () => {
    W = innerWidth; H = innerHeight;
    renderer.setSize(W, H, false);
    camera.aspect = W / H;
    camera.updateProjectionMatrix();
  };
  resize();
  addEventListener('resize', resize);

  const pointer = { x: 0, y: 0 };
  addEventListener('pointermove', (e) => {
    pointer.x = (e.clientX / W) * 2 - 1;
    pointer.y = (e.clientY / H) * 2 - 1;
  }, { passive: true });

  // glisser sur la zone du bracelet pour le faire tourner
  let drag = null, spinX = 0, spinY = 0, velY = 0;
  if (anchor) {
    anchor.addEventListener('pointerdown', (e) => { drag = { x: e.clientX, y: e.clientY }; anchor.setPointerCapture(e.pointerId); });
    anchor.addEventListener('pointermove', (e) => {
      if (!drag) return;
      const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
      velY = dx * 0.01; spinY += velY; spinX += dy * 0.008;
      drag = { x: e.clientX, y: e.clientY };
    });
    const end = () => { drag = null; };
    anchor.addEventListener('pointerup', end);
    anchor.addEventListener('pointercancel', end);
  }

  const halfH = () => Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * camera.position.z;

  let running = true, t0 = performance.now(), last = t0;
  document.addEventListener('visibilitychange', () => {
    running = !document.hidden;
    if (running) { last = performance.now(); requestAnimationFrame(tick); }
  });

  function tick(now) {
    if (!running) return;
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    const t = (now - t0) / 1000;
    const hh = halfH(), hw = hh * camera.aspect;

    // le bijou suit l'ancre du hero (et part avec elle au scroll)
    if (anchor) {
      const r = anchor.getBoundingClientRect();
      const cx = r.left + r.width / 2, cy = r.top + r.height / 2;
      piece.position.x = ((cx / W) * 2 - 1) * hw;
      piece.position.y = -((cy / H) * 2 - 1) * hh;
      const size = Math.min(r.width, r.height) / H * 2 * hh;
      piece.scale.setScalar(Math.max(0.35, size / 6.6));
      piece.visible = r.bottom > -40 && r.top < H + 40;
    }

    if (!drag) { velY *= 0.95; spinY += velY + (reduceMotion ? 0 : dt * 0.35); spinX *= 0.96; }
    bracelet.rotation.set(0.35 + spinX + pointer.y * 0.18, spinY + pointer.x * 0.3, Math.sin(t * 0.4) * 0.08);
    charm.rotation.z = Math.sin(t * 1.6) * 0.18;
    charm.rotation.y = -spinY;
    ring.rotation.set(0.5 + Math.sin(t * 0.7) * 0.2, t * 0.6, 0.3);
    ring.position.y = 2.0 + Math.sin(t * 0.9) * 0.15;

    // parallaxe du fond selon le scroll et la souris
    const sy = scrollY / H;
    field.position.x = -pointer.x * 0.4;
    sparks.position.y = (sy * 0.9) % 16;
    sparks.rotation.y = pointer.x * 0.05;
    for (const f of floaters) {
      const k = reduceMotion ? 0 : t * f.sp;
      const yy = f.y + k * 0.3 + sy * (1.2 + f.s * 0.6) + 7;
      v.set(f.x + Math.sin(k + f.ph) * 0.4, ((yy % 14) + 14) % 14 - 7, f.z);
      q.setFromEuler(new THREE.Euler(k + f.ph, k, 0));
      sc.setScalar(f.s);
      f.mesh.setMatrixAt(f.i, m.compose(v, q, sc));
    }
    sc.set(1, 1, 1);
    floatP.instanceMatrix.needsUpdate = true;
    floatG.instanceMatrix.needsUpdate = true;
    sparks.material.opacity = 0.65 + Math.sin(t * 2) * 0.25;

    renderer.render(scene, camera);
    requestAnimationFrame(tick);
  }
  requestAnimationFrame(tick);
}
