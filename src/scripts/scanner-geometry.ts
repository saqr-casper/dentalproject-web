import * as THREE from 'three';

/**
 * The intraoral scanner (an Aoralscan 3 Wireless), built from numbers rather than a model file:
 * nothing to download, sharp at any size. Units are centimetres (the scanner is 27 × 5 × 4 cm),
 * the joint between the tip and the optical head at y = 0, the tip up, the battery down.
 *
 * Every part is a loft: rounded-rectangle sections (superellipses) stacked along y, with rounded
 * caps, so the parts show a fine groove where they meet.
 */

const smooth = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

/** A cross-section: width along x, depth along z, superellipse exponent (2 = ellipse, higher = squarer). */
export type Section = { w: number; d: number; n: number };

/** Heights to sample: rings by angle across both caps (so they round smoothly), evenly between. */
function heights(y0: number, y1: number, capB: number, capT: number, n: number, k: number) {
  const out: number[] = [];
  for (let i = 0; i < k; i++) out.push(y0 + capB - capB * Math.cos(((i / k) * Math.PI) / 2));
  for (let i = 0; i <= n; i++) out.push(lerp(y0 + capB, y1 - capT, i / n));
  for (let i = 1; i <= k; i++) out.push(y1 - capT + capT * Math.sin(((i / k) * Math.PI) / 2));
  return out;
}

/** How much a cap shrinks the section at height y: 1 in the body, 0 at the very end (a soft dome). */
function capFactor(y: number, y0: number, y1: number, capB: number, capT: number) {
  let t = 0;
  if (capB > 0 && y < y0 + capB) t = (y0 + capB - y) / capB;
  if (capT > 0 && y > y1 - capT) t = (y - (y1 - capT)) / capT;
  t = Math.min(1, t);
  return Math.pow(Math.max(0, 1 - t ** 2.6), 1 / 2.6);
}

const pt = (s: Section, t: number, k = 1): [number, number] => {
  const c = Math.cos(t);
  const sn = Math.sin(t);
  const e = 2 / s.n;
  return [(s.w / 2) * k * Math.sign(c) * Math.abs(c) ** e, (s.d / 2) * k * Math.sign(sn) * Math.abs(sn) ** e];
};

type LoftSpec = {
  y0: number;
  y1: number;
  section: (y: number) => Section;
  capB?: number;
  capT?: number;
  segV: number;
  segU: number;
};

/**
 * A closed solid: rings from the top down, the seam column shared (index modulo segU), so the
 * normals are smooth all the way round. Winding as in the implant template: faces point out.
 */
function loft({ y0, y1, section, capB = 0.1, capT = 0.1, segV, segU }: LoftSpec) {
  const ys = heights(y0, y1, capB, capT, segV, Math.max(6, Math.round(segV / 12))).reverse();
  const pos = new Float32Array(ys.length * segU * 3);
  let k = 0;
  for (const y of ys) {
    const s = section(y);
    const f = capFactor(y, y0, y1, capB, capT);
    for (let i = 0; i < segU; i++) {
      const [x, z] = pt(s, (i / segU) * Math.PI * 2, f);
      pos[k++] = x;
      pos[k++] = y;
      pos[k++] = z;
    }
  }
  const idx: number[] = [];
  for (let j = 0; j < ys.length - 1; j++) {
    for (let i = 0; i < segU; i++) {
      const a = j * segU + i;
      const b = j * segU + ((i + 1) % segU);
      idx.push(a, b, a + segU, b, b + segU, a + segU);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

/** A patch lying on a loft's surface (pushed out by `lift`), between two heights and two angles. */
function patch(section: (y: number) => Section, ya: number, yb: number, t0: number, t1: number, lift: number, segV = 24, segU = 32) {
  const pos: number[] = [];
  for (let j = 0; j <= segV; j++) {
    const y = lerp(yb, ya, j / segV);
    const s = section(y);
    const grown = { w: s.w + 2 * lift, d: s.d + 2 * lift, n: s.n };
    for (let i = 0; i <= segU; i++) {
      const [x, z] = pt(grown, lerp(t0, t1, i / segU));
      pos.push(x, y, z);
    }
  }
  const idx: number[] = [];
  const row = segU + 1;
  for (let j = 0; j < segV; j++) {
    for (let i = 0; i < segU; i++) {
      const a = j * row + i;
      idx.push(a, a + 1, a + row, a + 1, a + row + 1, a + row);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

// ── The outline ──────────────────────────────────────────────────────────────────────────────

/** Head, body and battery share one outer shell: widest under the head, narrowing to the battery. */
export const shell = (y: number): Section => {
  const w = lerp(4.05, 4.75, smooth(-15.5, -2.2, y)) - 0.32 * smooth(-0.9, 0.2, y);
  const d = lerp(3.4, 3.95, smooth(-15.5, -2.2, y)) - 0.26 * smooth(-0.9, 0.2, y);
  return { w, d, n: 3.1 };
};

/** The scanning tip: a long, gently tapered, flattened sleeve. */
export const tipSection = (y: number): Section => {
  const t = smooth(0.3, 10.4, y);
  return { w: lerp(3.05, 2.15, t), d: lerp(2.6, 1.6, t), n: 3.4 };
};

export const Y = {
  tipTop: 10.45,
  tipBase: 0.3,
  collarTop: 0.3,
  headTop: 0.2,
  headBottom: -2.6,
  bodyBottom: -13.6,
  batteryBottom: -16.6,
};

// ── Parts ────────────────────────────────────────────────────────────────────────────────────

export function tipGeometry(q: number) {
  const body = loft({ y0: Y.tipBase, y1: Y.tipTop, section: tipSection, capB: 0.12, capT: 0.55, segV: Math.round(170 * q), segU: Math.round(96 * q) });
  // The scanning window near the end, on the front face (+z).
  const window = patch(tipSection, 8.55, 9.95, Math.PI / 2 - 0.62, Math.PI / 2 + 0.62, 0.012);
  return { body, window };
}

export function headGeometry(q: number) {
  const shellPart = loft({ y0: Y.headBottom, y1: Y.headTop, section: shell, capB: 0.09, capT: 0.12, segV: Math.round(60 * q), segU: Math.round(110 * q) });
  // The polished collar the tip seats on, its top face a chrome plate.
  const collar = loft({
    y0: -0.32,
    y1: Y.collarTop,
    section: (y) => {
      const s = shell(Math.min(y, 0));
      return { w: s.w + 0.1, d: s.d + 0.1, n: s.n };
    },
    capB: 0.05,
    capT: 0.06,
    segV: 10,
    segU: Math.round(110 * q),
  });
  // The optics behind the tip: a dark lens in a chrome ring, seen when the tip comes off.
  const lens = new THREE.CylinderGeometry(0.8, 0.8, 0.08, 48);
  lens.translate(0, Y.collarTop + 0.02, 0);
  const lensRing = new THREE.TorusGeometry(0.86, 0.07, 12, 64);
  lensRing.rotateX(Math.PI / 2);
  lensRing.translate(0, Y.collarTop + 0.03, 0);
  // The scan button on the front face, in a chrome ring.
  const by = -1.35;
  const front = shell(by).d / 2;
  const button = new THREE.CylinderGeometry(0.42, 0.42, 0.14, 40);
  button.rotateX(Math.PI / 2);
  button.translate(0, by, front + 0.02);
  const buttonRing = new THREE.TorusGeometry(0.47, 0.06, 12, 48);
  buttonRing.translate(0, by, front + 0.05);
  return { shell: shellPart, collar, lens, lensRing, button, buttonRing };
}

export function bodyGeometry(q: number) {
  const shellPart = loft({ y0: Y.bodyBottom, y1: Y.headBottom, section: shell, capB: 0.09, capT: 0.09, segV: Math.round(150 * q), segU: Math.round(110 * q) });
  // The scan indicator under the button.
  const y = -3.6;
  const led = new THREE.SphereGeometry(0.11, 16, 12);
  led.scale(1, 1, 0.5);
  led.translate(0, y, shell(y).d / 2 + 0.01);
  // A fine grip line down each side.
  const grip = (side: 1 | -1) => patch(shell, -11.8, -4.4, side > 0 ? -0.05 : Math.PI - 0.05, side > 0 ? 0.05 : Math.PI + 0.05, 0.004, 40, 4);
  return { shell: shellPart, led, gripL: grip(-1), gripR: grip(1) };
}

export function batteryGeometry(q: number) {
  const cap = loft({ y0: Y.batteryBottom, y1: Y.bodyBottom, section: shell, capB: 0.85, capT: 0.08, segV: Math.round(40 * q), segU: Math.round(110 * q) });
  // A satin band where the battery locks in.
  const band = loft({
    y0: Y.bodyBottom - 0.42,
    y1: Y.bodyBottom - 0.06,
    section: (y) => {
      const s = shell(y);
      return { w: s.w + 0.05, d: s.d + 0.05, n: s.n };
    },
    capB: 0.04,
    capT: 0.04,
    segV: 6,
    segU: Math.round(110 * q),
  });
  // The battery indicator: three small lights on the front.
  const parts: THREE.BufferGeometry[] = [];
  for (let i = 0; i < 3; i++) {
    const y = -14.55 - i * 0.34;
    const s = new THREE.SphereGeometry(0.075, 12, 10);
    s.scale(1, 1, 0.5);
    s.translate(0, y, shell(y).d / 2 + 0.005);
    parts.push(s);
  }
  return { cap, band, dots: parts };
}
