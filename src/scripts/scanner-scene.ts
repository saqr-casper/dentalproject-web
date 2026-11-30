import * as THREE from 'three';
import { isLite, onLite } from './lite';
import { Y, batteryGeometry, bodyGeometry, headGeometry, tipGeometry } from './scanner-geometry';

/**
 * The home page's pinned 3D stage. One scroll-driven timeline (p = 0 → 1 across the tall
 * section) moves the intraoral scanner through four beats:
 *   hero      — assembled, turning slowly beside the headline
 *   anatomy   — centred, it comes apart and each part is labelled
 *   assembly  — it closes up again, the tip sliding home and the window lighting up
 *   outro     — back beside the closing line
 * The page reads the same beats from data attributes, so copy and motion stay in step.
 */

const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const smooth = (a: number, b: number, x: number) => {
  const t = clamp((x - a) / (b - a));
  return t * t * (3 - 2 * t);
};
const easeInOut = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

/** A dark studio of glowing panels: what the polished metal reflects. */
function studio(renderer: THREE.WebGLRenderer) {
  const env = new THREE.Scene();
  env.background = new THREE.Color(0x15191c);
  const panel = (w: number, h: number, color: THREE.ColorRepresentation, k: number, pos: [number, number, number]) => {
    const m = new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(k), side: THREE.DoubleSide, toneMapped: false });
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h), m);
    mesh.position.set(...pos);
    mesh.lookAt(0, 0, 0);
    env.add(mesh);
  };
  panel(22, 7, 0xffffff, 8, [0, 15, 7]); // overhead softbox
  panel(16, 10, 0xffffff, 2.4, [-6, 3, 16]); // broad front fill, behind the camera
  panel(3, 24, 0xd8e6ff, 3.2, [-15, 1, 3]); // cool strip, left
  panel(3, 22, 0x2aa5a5, 5, [15, 2, -5]); // brand-teal strip, right
  panel(18, 2.5, 0xffffff, 2.2, [0, -5, -15]); // back rim
  panel(30, 30, 0x1a1f22, 0.6, [0, -16, 0]); // faint floor bounce
  const pmrem = new THREE.PMREMGenerator(renderer);
  const tex = pmrem.fromScene(env, 0.035, 0.1, 100, { size: 512 }).texture;
  pmrem.dispose();
  return tex;
}

function dustSprite() {
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const g = c.getContext('2d')!;
  const grad = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  grad.addColorStop(0, 'rgba(255,255,255,1)');
  grad.addColorStop(0.35, 'rgba(255,255,255,0.35)');
  grad.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = grad;
  g.fillRect(0, 0, 64, 64);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

type Callout = {
  el: HTMLElement;
  part: THREE.Object3D;
  y: number;
  r: number;
  side: 1 | -1;
  at: number;
  dot: SVGCircleElement;
  line: SVGPathElement;
};

export function mountScannerStage(stage: HTMLElement) {
  const canvas = stage.querySelector<HTMLCanvasElement>('[data-canvas]')!;
  const pin = stage.querySelector<HTMLElement>('[data-pin]')!;
  const svg = stage.querySelector<SVGSVGElement>('[data-lines]')!;
  const beats = [...stage.querySelectorAll<HTMLElement>('[data-beat]')];
  const bar = stage.querySelector<HTMLElement>('[data-progress]');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;

  let renderer: THREE.WebGLRenderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas, antialias: !isLite(), alpha: true, powerPreference: 'high-performance' });
  } catch {
    stage.classList.add('no-webgl');
    return;
  }
  const small = Math.min(innerWidth, innerHeight) < 700;
  const q = small ? 0.75 : 1; // geometry detail (smooth shells need less than threads)
  // The light version (lite.ts) renders at one pixel per CSS pixel.
  const pixelRatio = () => (isLite() ? 1 : Math.min(devicePixelRatio || 1, 2));
  renderer.setPixelRatio(pixelRatio());
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.outputColorSpace = THREE.SRGBColorSpace;

  const scene = new THREE.Scene();
  scene.environment = studio(renderer);
  const camera = new THREE.PerspectiveCamera(28, 1, 0.1, 400);

  scene.add(new THREE.HemisphereLight(0xdfe8ff, 0x0b0d0e, 0.35));
  const key = new THREE.DirectionalLight(0xffffff, 2.6);
  key.position.set(6, 10, 10);
  const rim = new THREE.DirectionalLight(0x2aa5a5, 4.2);
  rim.position.set(9, 3, -10);
  const fill = new THREE.DirectionalLight(0x9cc3ff, 0.9);
  fill.position.set(-10, 2, 5);
  scene.add(key, rim, fill);

  // Materials: gloss-white shell, grey tip, polished collar, satin battery, black glass optics.
  const white = new THREE.MeshPhysicalMaterial({
    color: 0xf3f4f2,
    metalness: 0,
    roughness: 0.34,
    clearcoat: 1,
    clearcoatRoughness: 0.18,
    envMapIntensity: 0.95,
  });
  const grey = new THREE.MeshPhysicalMaterial({ color: 0x9aa2a8, metalness: 0, roughness: 0.42, clearcoat: 0.7, clearcoatRoughness: 0.3, envMapIntensity: 1 });
  const chrome = new THREE.MeshPhysicalMaterial({ color: 0xe4e8ec, metalness: 1, roughness: 0.12, envMapIntensity: 1.3 });
  const satin = new THREE.MeshPhysicalMaterial({ color: 0xb9bfc3, metalness: 0.75, roughness: 0.32, envMapIntensity: 1.15 });
  const glass = new THREE.MeshPhysicalMaterial({ color: 0x050708, metalness: 0, roughness: 0.06, clearcoat: 1, clearcoatRoughness: 0.04, envMapIntensity: 1.4 });
  // The scanning window and the indicators glow brand-teal (structured light, status lights).
  const windowMat = new THREE.MeshPhysicalMaterial({
    color: 0x06100f,
    metalness: 0,
    roughness: 0.08,
    clearcoat: 1,
    emissive: new THREE.Color(0x2aa5a5),
    emissiveIntensity: 0.14,
  });
  const led = new THREE.MeshBasicMaterial({ color: new THREE.Color(0x5fe0d8).multiplyScalar(1.6), toneMapped: false });

  const mesh = (g: THREE.BufferGeometry, m: THREE.Material) => new THREE.Mesh(g, m);
  const assembly = new THREE.Group();

  const tg = tipGeometry(q);
  const tipMat = grey.clone();
  const sleeve = new THREE.Group();
  sleeve.add(mesh(tg.body, tipMat), mesh(tg.window, windowMat));

  const hg = headGeometry(q);
  const headMat = white.clone();
  const head = new THREE.Group();
  head.add(mesh(hg.shell, headMat), mesh(hg.collar, chrome), mesh(hg.lens, glass), mesh(hg.lensRing, chrome), mesh(hg.button, white), mesh(hg.buttonRing, chrome));

  const bg = bodyGeometry(q);
  const bodyMat = white.clone();
  const gripMat = new THREE.MeshPhysicalMaterial({ color: 0xdde2e4, roughness: 0.55, metalness: 0 });
  const body = new THREE.Group();
  body.add(mesh(bg.shell, bodyMat), mesh(bg.led, led), mesh(bg.gripL, gripMat), mesh(bg.gripR, gripMat));

  const bt = batteryGeometry(q);
  const batteryMat = satin.clone();
  const battery = new THREE.Group();
  battery.add(mesh(bt.cap, batteryMat), mesh(bt.band, grey), ...bt.dots.map((d) => mesh(d, led)));

  assembly.add(sleeve, head, body, battery);
  // Centre the assembled scanner (y from -16.6 to 10.45) on the origin.
  const inner = new THREE.Group();
  inner.position.y = -(Y.tipTop + Y.batteryBottom) / 2;
  inner.add(assembly);
  const rig = new THREE.Group();
  rig.add(inner);
  scene.add(rig);

  // Seated positions, how far each part travels when the scanner comes apart, what it is called,
  // and a plain cylinder around it for picking (much cheaper to hit-test than the real mesh).
  type Part = {
    o: THREE.Object3D;
    seat: number;
    open: number;
    name: string;
    note: string;
    callout: string;
    mats: THREE.MeshPhysicalMaterial[];
    pick: [r: number, y0: number, y1: number];
    glow: number;
  };
  const parts: Part[] = [
    { o: sleeve, seat: 0, open: 4.4, name: 'Embout autoclavable', note: 'Autoclavable 100 fois · anti-buée en 40 s', callout: 'tip', mats: [tipMat], pick: [1.9, Y.tipBase, Y.tipTop], glow: 0 },
    { o: head, seat: 0, open: 1.7, name: 'Tête optique', note: 'Lumière structurée · numérisation sans contact', callout: 'optics', mats: [headMat], pick: [2.6, Y.headBottom, Y.collarTop + 0.1], glow: 0 },
    { o: body, seat: 0, open: 0, name: 'Corps ergonomique', note: 'Sans fil · Wi-Fi 6 · 330 g', callout: 'body', mats: [bodyMat], pick: [2.6, Y.bodyBottom, Y.headBottom], glow: 0 },
    { o: battery, seat: 0, open: -2.6, name: 'Batterie', note: '2 h de balayage continu · 3 batteries', callout: 'battery', mats: [batteryMat], pick: [2.3, Y.batteryBottom, Y.bodyBottom], glow: 0 },
  ];
  const pickables: THREE.Mesh[] = [];
  const hidden = new THREE.MeshBasicMaterial({ visible: false });
  for (const part of parts) {
    const [r, y0, y1] = part.pick;
    const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, y1 - y0, 24), hidden);
    m.position.y = (y0 + y1) / 2;
    m.userData.part = part;
    part.o.add(m);
    pickables.push(m);
    for (const mat of part.mats) mat.emissive = new THREE.Color(0x2aa5a5);
  }
  // Height of the scanner, closed and open, and how far the open one's middle sits above the closed one's.
  const SPAN = { closed: Y.tipTop - Y.batteryBottom, open: Y.tipTop + 4.4 - (Y.batteryBottom - 2.6), rise: (4.4 - 2.6) / 2 };

  // Dust in the light.
  const N = small ? 260 : 520;
  const dustPos = new Float32Array(N * 3);
  const dustSpeed = new Float32Array(N);
  for (let i = 0; i < N; i++) {
    dustPos[i * 3] = (Math.random() - 0.5) * 90;
    dustPos[i * 3 + 1] = (Math.random() - 0.5) * 60;
    dustPos[i * 3 + 2] = -30 + Math.random() * 40;
    dustSpeed[i] = 0.15 + Math.random() * 0.45;
  }
  const dustGeo = new THREE.BufferGeometry();
  dustGeo.setAttribute('position', new THREE.BufferAttribute(dustPos, 3));
  const dust = new THREE.Points(
    dustGeo,
    new THREE.PointsMaterial({ size: 0.3, map: dustSprite(), color: 0xa6e6e1, transparent: true, opacity: 0.55, depthWrite: false, blending: THREE.AdditiveBlending }),
  );
  scene.add(dust);

  // Callouts: label elements tied to a point on a part, with a leader line drawn to them.
  const NS = 'http://www.w3.org/2000/svg';
  const anchors: Record<string, { part: THREE.Object3D; y: number; r: number }> = {
    tip: { part: sleeve, y: 5.2, r: 1.45 },
    window: { part: sleeve, y: 9.3, r: 1.2 },
    optics: { part: head, y: -1.2, r: 2.4 },
    body: { part: body, y: -8, r: 2.25 },
    battery: { part: battery, y: -15, r: 2.05 },
  };
  const callouts: Callout[] = [...stage.querySelectorAll<HTMLElement>('[data-callout]')].map((el) => {
    const a = anchors[el.dataset.callout!];
    const line = document.createElementNS(NS, 'path');
    const dot = document.createElementNS(NS, 'circle');
    dot.setAttribute('r', '4');
    svg.append(line, dot);
    return { el, ...a, side: el.dataset.side === 'left' ? -1 : 1, at: Number(el.dataset.at), dot, line };
  });

  let W = 0;
  let H = 0;
  let compact = false;
  let titleBottom = 0;
  let captionTop = 0;
  let openBottom = 0;
  const title = stage.querySelector<HTMLElement>('.beat--title');
  const caption = stage.querySelector<HTMLElement>('.beat--caption');
  const resize = () => {
    const r = pin.getBoundingClientRect();
    W = r.width;
    H = r.height;
    renderer.setSize(W, H, false);
    camera.aspect = W / H;
    camera.updateProjectionMatrix();
    svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
    compact = W < 820;
    stage.classList.toggle('is-compact', compact);
    titleBottom = title ? title.offsetTop + title.offsetHeight : H * 0.2;
    captionTop = caption ? caption.offsetTop : H * 0.88;
    // On phones the labels show one at a time in a box at the bottom: the open scanner stays above it.
    openBottom = compact ? H - 44 - Math.max(0, ...callouts.map((c) => c.el.offsetHeight)) : H - 24;
  };
  resize();
  new ResizeObserver(resize).observe(pin);

  // Drag to turn the scanner (with inertia), click or tap a part to open it and name it.
  const user = { yaw: 0, pitch: 0, vel: 0, open: 0, openTo: 0, idle: 0 };
  let selected: Part | null = null;
  let hovered: Part | null = null;
  const ray = new THREE.Raycaster();
  const ndc = new THREE.Vector2();
  const partAt = (x: number, y: number) => {
    const r = canvas.getBoundingClientRect();
    ndc.set(((x - r.left) / r.width) * 2 - 1, -((y - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(ndc, camera);
    const hit = ray.intersectObjects(pickables, false)[0];
    return hit ? (hit.object.userData.part as Part) : null;
  };
  const drag = { on: false, id: 0, x: 0, y: 0, t: 0, moved: 0 };
  canvas.addEventListener('pointerdown', (e) => {
    if (e.button !== 0) return;
    Object.assign(drag, { on: true, id: e.pointerId, x: e.clientX, y: e.clientY, t: performance.now(), moved: 0 });
    user.vel = 0;
    canvas.setPointerCapture(e.pointerId);
    stage.classList.add('is-grabbing');
  });
  canvas.addEventListener('pointermove', (e) => {
    if (!drag.on) {
      if (e.pointerType === 'mouse') {
        hovered = partAt(e.clientX, e.clientY);
        canvas.style.cursor = hovered ? 'pointer' : '';
      }
      return;
    }
    const now = performance.now();
    const dx = e.clientX - drag.x;
    const dy = e.clientY - drag.y;
    const dt = Math.max(1, now - drag.t) / 1000;
    user.yaw += dx * 0.011;
    user.pitch = clamp(user.pitch + dy * 0.006, -0.5, 0.5);
    user.vel = lerp(user.vel, (dx * 0.011) / dt, 0.5);
    drag.moved += Math.abs(dx) + Math.abs(dy);
    Object.assign(drag, { x: e.clientX, y: e.clientY, t: now });
    user.idle = 0;
  });
  const release = (e: PointerEvent, cancelled = false) => {
    if (!drag.on || e.pointerId !== drag.id) return;
    drag.on = false;
    stage.classList.remove('is-grabbing');
    if (performance.now() - drag.t > 80) user.vel = 0; // held still before letting go: no fling
    if (cancelled || drag.moved > 6) return;
    // A click: open on a part (or switch part), close on the same part or on empty space.
    const hit = partAt(e.clientX, e.clientY);
    if (hit && hit !== selected) {
      selected = hit;
      user.openTo = 1;
    } else {
      selected = null;
      user.openTo = 0;
    }
    stage.classList.toggle('has-selection', !!selected);
  };
  canvas.addEventListener('pointerup', (e) => release(e));
  canvas.addEventListener('pointercancel', (e) => release(e, true));
  canvas.addEventListener('pointerleave', () => {
    hovered = null;
    canvas.style.cursor = '';
  });

  // A label that follows the chosen (or hovered) part outside the guided anatomy beat.
  const tip = document.createElement('div');
  tip.className = 'part-tip';
  tip.innerHTML = '<strong></strong><span></span>';
  pin.append(tip);
  const hint = stage.querySelector<HTMLElement>('[data-hint]');
  let tipFor: Part | null = null;

  // Pointer parallax.
  const look = { x: 0, y: 0, tx: 0, ty: 0 };
  addEventListener(
    'pointermove',
    (e) => {
      look.tx = (e.clientX / innerWidth - 0.5) * 2;
      look.ty = (e.clientY / innerHeight - 0.5) * 2;
    },
    { passive: true },
  );

  let visible = true;
  new IntersectionObserver(([e]) => {
    visible = e.isIntersecting;
    if (visible) loop();
  }).observe(stage);
  document.addEventListener('visibilitychange', () => !document.hidden && loop());

  const clock = new THREE.Clock();
  const t0 = performance.now();
  let spin = 0;
  let raf = 0;
  const tmp = new THREE.Vector3();
  const beatState = new Map<HTMLElement, string>();

  function progress() {
    const r = stage.getBoundingClientRect();
    const total = r.height - innerHeight;
    return total > 0 ? clamp(-r.top / total) : 0;
  }

  function frame() {
    const dt = Math.min(clock.getDelta(), 0.05);
    const p = progress();
    // The opening: parts fly in and settle, the camera eases in.
    const intro = reduced ? 1 : easeInOut(clamp((performance.now() - t0 - 250) / 2200));

    // Beats.
    const toCentre = smooth(0.1, 0.28, p);
    const opened = easeInOut(smooth(0.28, 0.5, p)) * (1 - easeInOut(smooth(0.76, 0.9, p)));
    const back = smooth(0.86, 0.97, p);
    // Leaving the hero (before the outro) closes anything the visitor opened.
    if (p > 0.16 && p < 0.9) user.openTo = 0;
    user.open += (user.openTo - user.open) * (1 - Math.pow(0.0015, dt));
    const handOpen = easeInOut(clamp(user.open));
    const apart = Math.max(opened, 1 - intro, handOpen);

    parts.forEach(({ o, seat, open }) => (o.position.y = seat + open * apart));
    // Assembly: as the tip slides home the scanning window flares, then settles back to its glow.
    const seated = smooth(0.85, 0.9, p) * (1 - smooth(0.9, 0.97, p));
    windowMat.emissiveIntensity = 0.14 + 1.1 * seated;

    // Framing. Hero and outro: the closed scanner fills ~78% of the height, right of the copy.
    // Anatomy: the open scanner fits the space under the title, its middle in the middle of it.
    // A tall object: once centred, closed or open, it fits between the title and the caption below.
    const tan = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
    const freeTop = titleBottom + 30;
    const freeBottom = Math.max(freeTop + H * 0.4, captionTop - 16);
    const room = (freeBottom - freeTop) / H; // share of the height between the title and the caption
    const distHero = SPAN.closed / (compact ? 0.44 : 0.78) / (2 * tan);
    const distFit = Math.max(distHero * 1.06, SPAN.closed / (room * 0.94) / (2 * tan));
    // Open, the caption is not there yet: it may use the height down to the labels (phones) or the edge.
    const roomOpen = (openBottom - freeTop) / H;
    const distOpen = SPAN.open / (roomOpen * 0.94) / (2 * tan);
    const distHand = SPAN.open / (compact ? 0.7 : 0.84) / (2 * tan); // opened by hand, in place
    const centred = toCentre * (1 - back);
    const dist = lerp(lerp(lerp(distHero, distFit, centred), distHand, handOpen * (1 - opened)), distOpen, opened) + (1 - intro) * 18;
    const halfW = tan * dist * camera.aspect;
    const halfH = tan * dist;
    const side = compact ? 0 : halfW * (W < 1280 ? 0.5 : 0.44);
    // Screen offset of the free space's middle, in world units at the scanner's depth.
    const below = ((freeTop + freeBottom) / 2 / H - 0.5) * 2 * halfH;
    const belowOpen = ((freeTop + openBottom) / 2 / H - 0.5) * 2 * halfH;
    const heroY = (compact ? halfH * 0.36 : 0) - SPAN.rise * handOpen;
    rig.position.x = lerp(side, 0, centred);
    rig.position.y = lerp(lerp(heroY, -below, centred), -belowOpen - SPAN.rise, opened);
    rig.rotation.z = lerp(-0.3, 0, centred);
    camera.position.set(0, 0, dist);
    camera.lookAt(0, 0, 0);

    // Turning: the idle spin pauses while the visitor holds or has just let go; a fling coasts.
    user.idle += dt;
    const auto = drag.on ? 0 : smooth(1.2, 3, user.idle);
    if (!reduced) spin += dt * (0.34 - 0.2 * Math.max(opened, handOpen)) * auto;
    if (!drag.on) {
      user.yaw += user.vel * dt;
      user.vel *= Math.pow(0.04, dt);
      user.pitch *= Math.pow(0.2, dt * auto);
    }
    look.x += (look.tx - look.x) * 0.05;
    look.y += (look.ty - look.y) * 0.05;
    assembly.rotation.y = spin + p * Math.PI * 1.5 + look.x * 0.2 * auto + user.yaw;
    inner.rotation.x = look.y * 0.08 * auto + user.pitch;

    // The chosen part glows faintly brand-teal; a hovered one a little less.
    for (const part of parts) {
      const want = part === selected ? 1 : part === hovered ? 0.55 : 0;
      part.glow += (want - part.glow) * (1 - Math.pow(0.002, dt));
      for (const mat of part.mats) mat.emissiveIntensity = part.glow * (mat === tipMat ? 0.3 : 0.16);
    }

    const pos = dustGeo.getAttribute('position') as THREE.BufferAttribute;
    for (let i = 0; i < N; i++) {
      let y = pos.getY(i) + dustSpeed[i] * dt * (reduced ? 0 : 1);
      if (y > 30) y = -30;
      pos.setY(i, y);
    }
    pos.needsUpdate = true;
    dust.rotation.y = p * 0.4;

    renderer.render(scene, camera);

    // Copy beats: each fades on its own window, read from data-beat="in,out".
    for (const el of beats) {
      const [a, b] = el.dataset.beat!.split(',').map(Number);
      const o = smooth(a, a + 0.06, p) * (1 - smooth(b - 0.06, b, p));
      const key = o.toFixed(3);
      if (beatState.get(el) === key) continue;
      beatState.set(el, key);
      el.style.opacity = key;
      el.style.transform = `translate3d(0, ${(1 - o) * 24}px, 0)`;
      el.style.visibility = o < 0.01 ? 'hidden' : 'visible';
    }

    // Callouts follow their parts on screen.
    let active = -1;
    callouts.forEach((c, i) => {
      if (p >= c.at) active = i;
    });
    const placed: { c: Callout; x: number; y: number; top: number; h: number; shown: number }[] = [];
    for (const [i, c] of callouts.entries()) {
      c.el.classList.toggle('is-focus', !!selected && selected.callout === c.el.dataset.callout);
      const o = smooth(c.at, c.at + 0.05, p) * (1 - smooth(0.74, 0.79, p));
      const shown = compact ? (i === active ? o : 0) : o;
      c.el.style.opacity = shown.toFixed(3);
      c.el.style.visibility = shown < 0.01 ? 'hidden' : 'visible';
      if (compact || shown < 0.01) {
        c.line.style.opacity = c.dot.style.opacity = '0';
        if (compact) c.el.style.transform = '';
        continue;
      }
      c.part.getWorldPosition(tmp);
      tmp.y += c.y;
      tmp.x += c.side * c.r;
      tmp.project(camera);
      const x = (tmp.x * 0.5 + 0.5) * W;
      const y = (-tmp.y * 0.5 + 0.5) * H;
      const h = c.el.offsetHeight;
      placed.push({ c, x, y, top: y - h / 2, h, shown });
    }
    for (const sideOf of [-1, 1]) {
      const col = placed.filter((q) => q.c.side === sideOf).sort((a, b) => a.y - b.y);
      if (col[0]) col[0].top = Math.max(col[0].top, titleBottom + 16);
      for (let k = 1; k < col.length; k++) col[k].top = Math.max(col[k].top, col[k - 1].top + col[k - 1].h + 14);
      // If the column now runs off the bottom, slide it back up.
      const last = col[col.length - 1];
      const over = last ? last.top + last.h - (H - 16) : 0;
      if (over > 0) col.forEach((q) => (q.top -= over));
    }
    const reach = Math.min(150, W * 0.11);
    for (const { c, x, y, top, h, shown } of placed) {
      const lx = x + c.side * reach;
      const ly = top + h / 2;
      const w = c.el.offsetWidth;
      const left = clamp(c.side > 0 ? lx + 12 : lx - 12 - w, 16, W - w - 16);
      c.el.style.transform = `translate3d(${left}px, ${top}px, 0)`;
      // Out level from the dot, then an elbow to the label.
      const drawn = smooth(c.at, c.at + 0.035, p);
      const ex = x + c.side * reach * 0.45;
      const end = { x: lerp(x, lx, drawn), y: lerp(y, ly, smooth(0.45, 1, drawn)) };
      c.line.setAttribute('d', `M${x},${y} L${lerp(x, ex, Math.min(1, drawn / 0.45))},${y} L${end.x},${end.y}`);
      c.dot.setAttribute('cx', String(x));
      c.dot.setAttribute('cy', String(y));
      c.line.style.opacity = c.dot.style.opacity = shown.toFixed(3);
    }
    // Part label: shown for the chosen (else hovered) part while the guided labels are away.
    const guided = smooth(0.38, 0.42, p) * (1 - smooth(0.74, 0.79, p));
    const focus = guided < 0.5 ? (selected ?? hovered) : null;
    if (focus && focus !== tipFor) {
      tip.querySelector('strong')!.textContent = focus.name;
      tip.querySelector('span')!.textContent = focus.note;
    }
    tipFor = focus ?? tipFor;
    tip.classList.toggle('is-on', !!focus);
    if (tipFor) {
      const [, y0, y1] = tipFor.pick;
      tipFor.o.getWorldPosition(tmp);
      tmp.y += (y0 + y1) / 2;
      tmp.project(camera);
      const x = (tmp.x * 0.5 + 0.5) * W;
      const y = (-tmp.y * 0.5 + 0.5) * H;
      const tw = tip.offsetWidth;
      const left = x + 90 + tw > W - 16 ? x - 90 - tw : x + 90;
      tip.style.transform = `translate3d(${clamp(left, 16, W - tw - 16)}px, ${clamp(y - tip.offsetHeight / 2, 90, H - tip.offsetHeight - 16)}px, 0)`;
    }
    // The "drag / click" hint sits under the scanner in the hero.
    if (hint) {
      battery.getWorldPosition(tmp);
      tmp.y += Y.batteryBottom - 0.6;
      tmp.project(camera);
      hint.style.left = `${clamp((tmp.x * 0.5 + 0.5) * W, 140, W - 140)}px`;
      hint.style.top = `${clamp((-tmp.y * 0.5 + 0.5) * H + 18, 0, H - 60)}px`;
      hint.classList.toggle('is-used', user.yaw !== 0 || !!selected);
    }
    if (bar) bar.style.transform = `scaleX(${p.toFixed(4)})`;
  }

  // The light version renders at most 30 times a second (motion runs on the clock, so it keeps
  // its speed); switching to it mid-visit drops the pixel ratio at once.
  let drawnAt = 0;
  function loop() {
    cancelAnimationFrame(raf);
    const tick = (t: number) => {
      if (!visible || document.hidden) return;
      if (!isLite() || t - drawnAt >= 32) {
        drawnAt = t;
        frame();
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
  }
  onLite(() => {
    renderer.setPixelRatio(pixelRatio());
    resize();
  });
  // For automated captures (the before/after video): where each part sits on screen right now.
  (window as unknown as { __stage?: unknown }).__stage = {
    parts: () =>
      parts.map((part) => {
        const [, y0, y1] = part.pick;
        part.o.getWorldPosition(tmp);
        tmp.y += (y0 + y1) / 2;
        tmp.project(camera);
        return { name: part.name, x: (tmp.x * 0.5 + 0.5) * W, y: (-tmp.y * 0.5 + 0.5) * H };
      }),
  };
  stage.classList.add('is-ready');
  loop();
}
