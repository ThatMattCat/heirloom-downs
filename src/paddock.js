import * as T from 'three';
import { estateBatch } from './estate-batch.js';

const HALF = Math.PI / 2,
  PI = Math.PI,
  TAU = PI * 2;
const C = (hex) => new T.Color(hex);

// A pair of swallowtails in the near flowers. The scalloped wings fold
// independently of the body so their markings remain visible on both sides.
function swallowtails(group) {
  const outline = [
    [0.015, -0.03],
    [0.04, -0.039],
    [0.054, -0.04],
    [0.063, -0.031],
    [0.06, -0.021],
    [0.054, -0.015],
    [0.051, -0.007],
    [0.044, -0.002],
    [0.048, 0.001],
    [0.048, 0.01],
    [0.044, 0.017],
    [0.038, 0.021],
    [0.039, 0.029],
    [0.029, 0.026],
    [0.02, 0.03],
    [0.011, 0.028],
    [0.004, 0.021],
  ];
  const p = [],
    c = [],
    idx = [],
    body = [0x33211e, 0x53422a],
    tips = [0xffd792, 0xfff7cb];
  function vertex(b, s, x, z, col) {
    p.push([b, s, s * x, z]);
    let tint = C(col);
    c.push(tint.r, tint.g, tint.b);
    return p.length - 1;
  }
  for (let b = 0; b < 2; b++)
    for (let s of [-1, 1]) {
      let m = vertex(b, s, 0, 0, 0x483122),
        prev = 0,
        i = 0;
      for (let [x, z] of outline) {
        const next = vertex(b, s, x, z, body[b]);
        if (i) {
          let [x0, z0] = outline[i - 1];
          let tone = b === 0 ? (i < 8 ? 0xe07516 : 0xee9827) : 0xf7dd8c;
          let a = vertex(b, s, x0 * 0.79, z0 * 0.79, tone);
          let e = vertex(b, s, x * 0.79, z * 0.79, tone);
          let j = vertex(b, s, x0 * 0.79, z0 * 0.79, body[b]);
          let l = vertex(b, s, x * 0.79, z * 0.79, body[b]);
          let h = vertex(b, s, (x0 + x) * 0.425, (z0 + z) * 0.425, i < 7 || i > 9 ? tips[b] : body[b]);
          idx.push(a, e, m, j, l, h, l, next, h, next, prev, h, prev, j, h);
        }
        i++;
        prev = next;
      }
      idx.push(m, prev, vertex(b, s, 0, 0.025, body[b]));
      const tail = vertex(b, s, 0, 0.03, body[b]),
        arm = vertex(b, s, 0.003, -0.011, body[b]);
      idx.push(tail, arm, vertex(b, s, 0, -0.019, body[b]));
    }
  const geom = new T.BufferGeometry(),
    pos = new T.BufferAttribute(new Float32Array(p.length * 3), 3);
  geom.setAttribute('position', pos);
  geom.setAttribute('color', new T.Float32BufferAttribute(c, 3));
  geom.setIndex(idx);
  const mesh = new T.Mesh(
    geom,
    new T.MeshBasicMaterial({
      vertexColors: true,
      side: T.DoubleSide,
      polygonOffset: true,
      polygonOffsetFactor: -1,
    }),
  );
  mesh.frustumCulled = false;
  mesh.name = 'Swallowtails';
  group.add(mesh);
  return (t) => {
    for (let b = 0; b < 2; b++) {
      const u = t * (b ? 0.87 : 0.76) + b * 5;
      const vx = 0.56 * Math.sin(u),
        vz = 0.39 * Math.cos(u * 1.43);
      const dx = b ? -0.98 + vx : -2.0 + vx * 0.64,
        dz = b ? -2.25 + vz : 0.135 + vz * 0.66;
      const y =
        0.428 +
        0.119 * Math.sin(u * 1.76) +
        0.028 * Math.sin(u * 13) +
        0.39 * Math.pow(0.5 + 0.5 * Math.cos(u * 0.94), 3);
      const yaw = Math.atan2(-0.42 * Math.cos(u), 0.51 * Math.sin(u * 1.43)),
        sy = Math.sin(yaw),
        cy = Math.cos(yaw);
      const wing = 0.57 + 0.847 * Math.sin(u * 54.4 + 2 * Math.sin(u * 9.34)),
        bank = 0.46 * Math.sin(u * 2.04);
      const scale = b ? 0.68 : 0.86;
      const a = wing - bank,
        f = wing + bank;
      for (let i = (p.length / 2) * b; i < (p.length / 2) * (b + 1); i++) {
        const [, s, w, z] = p[i];
        const x = w * Math.cos(s === 1 ? f : a);
        pos.setXYZ(
          i,
          dx + scale * (x * cy + z * sy),
          y + scale * Math.abs(w) * Math.sin(s === 1 ? f : a),
          dz + scale * (z * cy - x * sy),
        );
      }
    }
    pos.needsUpdate = true;
  };
}

export function buildPaddock(scene, themePalette, estate = false) {
  let seed = 4572;
  const R = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  const choose = (arr) => arr[Math.floor(R() * arr.length)];
  const obj = new T.Group();
  obj.name = 'Home pasture';
  scene.add(obj);
  let west = 0xf6edd9,
    cornice = 0xfff9e9,
    cream = 0xe6dec8,
    trim = 0xe7ddbf,
    eggshell = 0xe8e4d6,
    iron = 0x302f26,
    door = 0x20473d,
    shadow = 0x182a25,
    slate = 0x414e45,
    red = 0x923e32,
    red2 = 0xaa503f,
    oxide = 0x602a24,
    brass = 0xc89843;
  if (themePalette) {
    const palette = themePalette.map((c) => parseInt(c.slice(1), 16));
    [west, red2, door, brass, cream] = palette;
    const darken = (c, k) => new T.Color(c).multiplyScalar(k).getHex();
    trim = cream;
    cornice = brass;
    eggshell = west;
    red = darken(red2, 0.72);
    oxide = darken(red2, 0.45);
    shadow = darken(door, 0.4);
  }
  const dice = (c, lo = 0.86, hi = 1.03) => C(c).multiplyScalar(lo + (hi - lo) * R());

  const bush = new T.IcosahedronGeometry(1, 0),
    cap = new T.ConeGeometry(1, 1, 4).rotateY(PI / 4),
    slab = new T.PlaneGeometry(1, 1),
    petal = new T.OctahedronGeometry(1),
    planter = new T.CylinderGeometry(1, 0.665, 1, 12);
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 96;
  let ctx = canvas.getContext('2d');
  const grad = ctx.createRadialGradient(48, 48, 0, 48, 48, 48);
  grad.addColorStop(0, 'rgba(255,255,255,.92)');
  grad.addColorStop(0.46, 'rgba(255,255,255,.62)');
  grad.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 96, 96);
  const soft = new T.CanvasTexture(canvas);
  const shadeMat = new T.MeshBasicMaterial({
    transparent: true,
    depthWrite: false,
    opacity: 0.65,
    map: soft,
  });
  const { box, cyl, globe, push, set, flush } = estateBatch(obj, slab, shadeMat);
  const shade = (x, z, w, d) => push(slab, 0x22210f, x, -0.028, z, w, d, 1, -HALF);
  function mortise(c, x0, y0, x1, y1, z, w = 0.09, d = 0.07) {
    let a = Math.atan2(y1 - y0, x1 - x0);
    box(c, (x0 + x1) * 0.5, (y0 + y1) * 0.5, z, Math.hypot(x0 - x1, y0 - y1), w, d, 0, 0, a);
  }
  function cross(c, x, y, z, w, h, d = 0.08) {
    mortise(c, x - w / 2, y - h / 2, x + w / 2, y + h / 2, z, d, 0.045);
    mortise(c, x - w / 2, y + h / 2, x + w / 2, y - h / 2, z + 0.002, d, 0.045);
  }

  // Equestrian estate. The low wings are sided in overlapping white pine.
  function roofZ(x, y, z, span, depth, rise, light, dark, count) {
    const pitch = Math.atan2(rise, span / 2),
      length = Math.hypot(rise, span / 2);
    for (let s of [-1, 1]) {
      let a = -s * pitch;
      box(light, x + s * span * 0.25, y + rise * 0.5, z, length, 0.105, depth, 0, 0, a);
      for (let j = 1; j < count; j++) {
        box(
          dark,
          x + s * span * 0.25,
          y + rise * 0.5 + 0.058,
          z + depth * (j / count - 0.5),
          length,
          0.04,
          0.028,
          0,
          0,
          a,
        );
      }
      for (let f of [-1, 1]) {
        box(
          cornice,
          x + s * span * 0.25,
          y + rise * 0.5 - 0.073,
          z + f * depth * 0.5,
          length + 0.02,
          0.17,
          0.095,
          0,
          0,
          a,
        );
        box(
          dark,
          x + s * span * 0.25,
          y + rise * 0.5 + 0.055,
          z + f * depth * 0.5,
          length + 0.03,
          0.042,
          0.14,
          0,
          0,
          a,
        );
      }
      box(cream, x + s * span * 0.5, y - 0.08, z, 0.124, 0.168, depth + 0.17);
      box(iron, x + s * (span * 0.5 + 0.082), y - 0.05, z, 0.084, 0.104, depth + 0.11);
    }
    box(dark, x, y + rise + 0.05, z, 0.19, 0.125, depth + 0.18);
  }
  function cupola(x, y, z) {
    box(slate, x, y + 0.06, z, 1.59, 0.23, 1.59);
    box(cornice, x, y + 0.2, z, 1.5, 0.12, 1.5);
    box(west, x, y + 0.72, z, 1.24, 1.03, 1.24);
    for (let s of [-1, 1]) {
      box(shadow, x, y + 0.725, z + s * 0.627, 0.89, 0.81, 0.014);
      box(shadow, x + s * 0.627, y + 0.725, z, 0.014, 0.81, 0.89);
      for (let j = 0; j < 7; j++) {
        box(door, x, y + 0.38 + j * 0.107, z + s * 0.652, 0.89, 0.046, 0.09, s * 0.31);
        box(door, x + s * 0.652, y + 0.38 + j * 0.107, z, 0.09, 0.046, 0.89, 0, 0, -s * 0.31);
      }
      for (let f of [-1, 1]) box(west, x + s * 0.577, y + 0.74, z + f * 0.577, 0.155, 1.04, 0.155);
    }
    box(iron, x, y + 1.225, z, 1.39, 0.062, 1.39);
    box(cream, x, y + 1.29, z, 1.5, 0.115, 1.5);
    push(cap, red2, x, y + 1.76, z, 1.235, 0.89, 1.235);
    push(cap, oxide, x, y + 1.379, z, 1.24, 0.112, 1.24);
    globe(brass, x, y + 2.211, z, 0.1, 0.12, 0.1);
    cyl(iron, x, y + 2.58, z, 0.022, 0.83, 0.022);
    globe(brass, x, y + 3, z, 0.055, 0.066, 0.055);
    box(iron, x, y + 2.64, z, 1.24, 0.042, 0.042);
    mortise(iron, x - 0.68, y + 2.64, x - 0.5, y + 2.735, z, 0.052, 0.043);
    mortise(iron, x - 0.68, y + 2.64, x - 0.5, y + 2.545, z, 0.052, 0.043);
    for (let i = 0; i < 3; i++)
      box(brass, x + 0.38 + i * 0.095, y + 2.64, z, 0.065, 0.22, 0.03, 0, 0, -0.35);
  }
  function lantern(x, y, z) {
    box(iron, x, y + 0.14, z, 0.038, 0.059, 0.38);
    cyl(iron, x, y + 0.08, z + 0.19, 0.056, 0.135, 0.056);
    push(cap, iron, x, y - 0.01, z + 0.19, 0.179, 0.148, 0.179);
    box(0xf3c270, x, y - 0.193, z + 0.19, 0.167, 0.218, 0.167);
    box(iron, x, y - 0.315, z + 0.19, 0.2, 0.043, 0.2);
  }
  function shrubs(x, z, r) {
    shade(x, z, r * 3.3, r * 2.6);
    for (let j = 0; j < 12; j++) {
      let a = TAU * R(),
        h = r * (0.28 + 0.44 * R()),
        d = r * (0.4 + 0.22 * R());
      let xx = x + Math.sin(a) * d,
        zz = z + 0.7 * Math.cos(a) * d;
      push(
        bush,
        dice(h > 0.5 * r ? 0x547333 : 0x354b23),
        xx,
        h * 0.64,
        zz,
        r * 0.55,
        h,
        r * 0.4,
        0.16,
        a,
        0.1,
      );
      if (j % 3 === 0)
        for (let k = 0; k < 6; k++) {
          push(
            bush,
            choose([0xce5241, 0xe89b8b, 0xf9e0a3]),
            xx + (0.5 - R()) * 0.28,
            h * 1.58 + (R() - 0.5) * 0.19,
            zz + 0.13 * R(),
            0.05,
            0.052,
            0.065,
          );
        }
    }
  }
  function stable() {
    const W = 18.6,
      E = 3.02,
      D = 6.2,
      RISE = 1.985;
    box(0xb0ad9a, 0, 1.457, -D * 0.5, W, 3.1, D);
    box(0xaca187, 0, 0.13, -D * 0.5, W + 0.15, 0.38, D + 0.2);
    shade(0, -D / 2, W * 1.58, D * 2.45);
    for (let j = 0; j < 20; j++) {
      let y = 0.35 + j * 0.135;
      let c = dice(west, j < 16 ? 0.91 : 0.7, j < 16 ? 1 : 0.81);
      for (let s of [-1, 1]) {
        box(c, 0, y, -D * 0.5 + s * (D * 0.5 + 0.02), W, 0.137, 0.055, -s * 0.16);
        box(c, s * (W * 0.5 + 0.014), y, -D * 0.5, 0.055, 0.137, D, 0, 0, s * 0.16);
      }
    }
    let a = Math.atan2(RISE, D / 2);
    for (let s of [-1, 1]) {
      for (let j = 0; j < 16; j++)
        box(
          dice(cream),
          s * W * 0.5,
          E + 0.061 + (j * RISE) / 16,
          -D * 0.5,
          0.135,
          RISE / 16,
          D * (1 - (j + 0.35) / 16),
          0,
          0,
          s * 0.07,
        );
      for (let f of [-1, 1]) box(cornice, s * W * 0.5, 1.52, -D * 0.5 + f * D * 0.5, 0.21, 3.03, 0.21);
      box(cream, s * (W * 0.5 + 0.066), 3.7, -D * 0.5, 0.1, 1.16, 1.12);
      box(door, s * (W * 0.5 + 0.125), 3.7, -D * 0.5, 0.052, 0.98, 0.94);
      for (let j = 0; j < 7; j++)
        box(slate, s * (W * 0.5 + 0.164), 3.31 + j * 0.128, -D * 0.5, 0.08, 0.048, 0.9);
      box(0x9f9578, 0, E - 0.13, -D * 0.5 + s * D * 0.5, W, 0.22, 0.175);
      box(cream, 0, E - 0.06, -D * 0.5 + s * (D * 0.5 + 0.135), W, 0.105, 0.24);
    }
    // Standing seams, boxed eaves and ogee gutters.
    for (let s of [-1, 1]) {
      let pitch = -Math.atan2(RISE, D / 2),
        span = (D / 2 + 0.38) / Math.cos(pitch);
      let cy = E + RISE + (Math.sin(pitch) * span) / 2 + 0.08,
        cz = -D / 2 + (s * (D / 2 + 0.38)) / 2;
      let rot = -s * pitch;
      box(red2, 0, cy, cz, W + 0.76, 0.105, span, rot);
      for (let i = 0; i <= 40; i++)
        box(red, (W + 0.71) * (i / 40 - 0.5), cy + 0.058, cz, 0.038, 0.051, span, rot);
      box(cream, 0, E - 0.204, -D * 0.5 + s * (D * 0.5 + 0.38), W + 0.78, 0.182, 0.137);
      box(oxide, 0, E - 0.145, -D * 0.5 + s * (D * 0.5 + 0.456), W + 0.8, 0.121, 0.07);
      for (let f of [-1, 1]) {
        box(cornice, f * (W * 0.5 + 0.393), cy - 0.05, cz, 0.085, 0.21, span + 0.05, rot);
        box(oxide, f * (W * 0.5 + 0.397), cy + 0.058, cz, 0.14, 0.043, span + 0.075, rot);
      }
    }
    box(red, 0, E + RISE + 0.138, -D * 0.5, W + 0.97, 0.119, 0.224);
    for (let s of [-1, 1]) {
      for (let j = 0; j < 3; j++) {
        let x = s * (3.685 + j * 2.284);
        box(shadow, x, 1.38, 0.076, 1.77, 2.75, 0.13);
        box(0x364b42, x, 1.847, 0.16, 1.52, 1.56, 0.055);
        for (let k = 0; k < 7; k++) box(iron, x + (k - 3) * 0.181, 1.99, 0.213, 0.038, 1.246, 0.042);
        box(door, x, 0.685, 0.201, 1.596, 1.37, 0.105);
        for (let f of [-1, 1]) {
          box(cornice, x + f * 0.856, 1.35, 0.199, 0.121, 2.7, 0.11);
          box(trim, x, 0.7 + f * 0.575, 0.27, 1.59, 0.09, 0.055);
          box(iron, x - 0.68, 0.7 + f * 0.46, 0.312, 0.34, 0.05, 0.037);
        }
        cross(cream, x, 0.7, 0.279, 1.42, 1.05, 0.072);
        box(cornice, x, 2.575, 0.19, 1.8, 0.138, 0.137);
        box(iron, x, 2.664, 0.27, 1.92, 0.078, 0.069);
        if (j < 2) lantern(x + s * 1.14, 2.27, 0.072);
      }
      shrubs(s * 9.09, 0.5, 0.74);
    }
    // Projecting gable with lanterns and half-open sliding doors.
    box(cream, 0, 1.773, 0.573, 5.05, 3.56, 1.34);
    for (let i = 0; i < 15; i++)
      box(dice(west), 0, 3.469 + 0.098 * i, 0.31, 5.035 * (1 - (i + 0.16) / 15), 0.1, 1.88);
    roofZ(0, 3.29, -0.57, 5.73, 4.62, 1.66, red2, red, 11);
    box(0x152421, 0, 1.582, 1.26, 3.99, 3.23, 0.05);
    if (estate) {
      // Receding timbers and a strip of light at the far end of the aisle.
      box(0x171c1b, 0, 1.5, 1.292, 2.2, 3, 0.012);
      for (let i = 0; i < 4; i++) {
        const r = 0.86 - 0.18 * i;
        for (const s of [-1, 1])
          box(0x4a3928, r * s, 1.34, 1.312, 0.08 - i * 0.016, 2.74 - 0.41 * i, 0.01);
        box(0x61432d, 0, 2.71 - i * 0.205, 1.313, r * 2, 0.07, 0.015);
      }
      box(0x957644, 0, 1.1, 1.314, 0.5, 1.4, 0.012);
    } else {
      box(0x4e5b4b, 0, 1.25, 1.297, 1.16, 2.5, 0.02);
      box(0xa99b63, 0, 0.45, 1.307, 1.14, 0.9, 0.02);
    }
    for (let s of [-1, 1]) {
      let x = s * 1.615;
      box(door, x, 1.476, 1.337, 1.389, 2.958, 0.079);
      for (let i = 0; i < 9; i++)
        box(dice(door), x + (i - 4) * 0.141, 1.495, 1.382, 0.136, 2.912, 0.038);
      for (let f of [-1, 1]) box(cream, x + f * 0.689, 1.492, 1.42, 0.112, 2.946, 0.073);
      for (let j = 0; j < 3; j++) box(cream, x, 0.127 + 1.376 * j, 1.424, 1.45, 0.106, 0.081);
      cross(eggshell, x, 0.824, 1.446, 1.26, 1.29);
      cross(eggshell, x, 2.188, 1.446, 1.26, 1.29);
      box(iron, x - s * 0.49, 1.52, 1.49, 0.095, 0.32, 0.051);
      box(cornice, s * 2.493, 1.635, 1.285, 0.19, 3.297, 0.225);
      lantern(s * 2.487, 2.548, 1.39);
      shrubs(s * 2.482, 1.72, 0.682);
    }
    box(iron, 0, 3.038, 1.505, 4.913, 0.092, 0.12);
    box(cornice, 0, 3.24, 1.445, 5.22, 0.22, 0.202);
    if (!estate) {
      box(door, 0, 3.843, 1.302, 1.05, 0.88, 0.081);
      for (let j = 0; j < 5; j++) box(slate, 0, 3.52 + j * 0.154, 1.378, 1.012, 0.069, 0.104, 0.205);
    }
    cupola(0, E + RISE - 0.221, -D / 2);
  }
  function bouquet(x, y, z, r, full = false) {
    const petals = themePalette
      ? [brass, 0xf9f3eb, 0xe8a1bf, red2, 0xe087a6]
      : [0x9e1536, 0xd73d52, 0xfa6870, 0xffcc84, 0xfad597, 0xff644c, 0xf44266];
    let n = full ? 21 : 13;
    for (let j = 0; j < n; j++) {
      let a = j * 2.4,
        b = Math.sqrt(j / n),
        d = b * r;
      let ax = x + Math.sin(a) * d,
        az = z + Math.cos(a) * d;
      let ay = y + 0.32 * (1 - b * b) * r;
      let f = r * (0.18 + 0.13 * R());
      push(
        bush,
        dice(choose([0x4b7628, 0x336320, 0x719236])),
        ax,
        ay,
        az,
        f * 1.18,
        f,
        f * 1.24,
        a,
        0,
        1.5 - a,
      );
      let c = choose(petals);
      for (let i = 0; i < 4; i++) {
        const phi = i * HALF + a;
        push(
          petal,
          dice(c, 0.78, 1.32),
          ax + 0.4 * f * Math.sin(phi),
          ay + f,
          az + 0.4 * f * Math.cos(phi),
          f * 0.62,
          f * 0.71,
          f * 0.79,
          0.32,
          phi,
        );
      }
      if (full) push(petal, 0xffc965, ax, ay + f * 1.43, az, f * 0.44, f * 0.38, f * 0.43);
    }
  }
  // Woven pots of ivy and geraniums hanging from wrought iron brackets.
  function basket() {
    const x = 0,
      y = 0.688,
      z = 0.295;
    box(iron, x, 1.146, z * 0.56, 0.029, 0.027, 0.375);
    box(iron, x, 1.072, z * 0.58, 0.028, 0.028, 0.258, -0.626);
    push(planter, 0x985b2a, x, y - 0.077, z, 0.239, 0.189, 0.239);
    for (let [h, r] of [
      [0.023, 0.247],
      [-0.132, 0.191],
    ])
      cyl(iron, x, y + h, z, r, 0.023, r);
    for (let j = 0; j < 3; j++) {
      let a = (TAU * j) / 3;
      cyl(
        iron,
        x + 0.113 * Math.sin(a),
        y + 0.233,
        z + 0.113 * Math.cos(a),
        0.006,
        0.474,
        0.006,
        -0.482,
        a,
      );
    }
    bouquet(x, y + 0.055, z, 0.29, true);
    for (let i = 0; i < 7; i++) {
      let a = (i * TAU) / 7;
      let h = 0.118 + 0.176 * R();
      for (let j = 0; j < 7; j++) {
        let f = j / 7,
          d = 0.285 - 0.05 * f + 0.063 * Math.sin(f * 3),
          phi = a + 0.068 * Math.sin(j * PI * 0.68);
        push(
          petal,
          dice(choose([0x365f20, 0x456a24, 0x89a63b])),
          x + d * Math.sin(phi),
          y + 0.073 - f * h,
          z + d * Math.cos(phi),
          0.029,
          0.063 - f * 0.031,
          0.034,
          0.41,
          phi,
          -0.63 * Math.sign((j % 2) - 0.5),
        );
      }
    }
  }
  if (estate) set(0, 0, -7);
  else set(16.3, 0, 14.1, -HALF);
  stable();
  for (let s of [-1, 1]) {
    for (let i = 0; i < 4; i++) bouquet(s * (2.3 + 0.38 * i), 0.65 + 0.13 * R(), 1.79 - 0.33 * i, 0.42);
    for (let i = 0; i < 7; i++) {
      let dx = s * 9.38,
        dz = 0.78 - 0.82 * i;
      push(bush, 0x415e24, dx, 0.354, dz, 0.63, 0.55, 0.75, 0.2, 0.4, 0.1);
      bouquet(dx, 0.641 + 0.15 * R(), dz, 0.56);
    }
  }
  flush('Stud farm', estate);

  set(0, 0, 0);
  // A pair of white three-board rings, with latches and a cross-braced entry.
  function post(x, z, angle, hero = true, gate = false) {
    set(x, 0, z, angle);
    const top = gate ? 1.29 : 1.15,
      d = gate ? 0.195 : 0.132;
    box(dice(cream), 0, top * 0.5 - 0.037, 0, d, top + 0.07, d);
    box(cornice, 0, top, 0, d + 0.033, 0.045, d + 0.033);
    push(cap, west, 0, top + 0.058, 0, (d + 0.028) * 0.708, 0.074, (d + 0.028) * 0.708);
    if (gate) {
      box(door, 0, top - 0.096, 0, d + 0.015, 0.047, d + 0.015);
      globe(brass, 0, top + 0.144, 0, 0.069, 0.085, 0.069);
    }
    if (hero) shade(0, 0, 0.91, 0.9);
  }
  function rails(x0, z0, x1, z1, hero = true, gate = false) {
    const w = Math.hypot(x1 - x0, z1 - z0),
      a = Math.atan2(z0 - z1, x1 - x0);
    set((x0 + x1) / 2, 0, (z0 + z1) / 2, a);
    if (gate) {
      for (let i = 0; i < 15; i++) {
        let width = (w - 0.215) / 15;
        box(dice(door, 0.79, 1.11), (i - 7) * width, 0.645, 0, width - 0.006, 0.76, 0.034);
      }
      for (let s of [-1, 1]) {
        box(west, 0, 0.655 + s * 0.404, 0.024, w - 0.22, 0.109, 0.075);
        box(west, (w * 0.5 - 0.171) * s, 0.655, 0, 0.12, 0.807, 0.091);
        box(iron, (w * 0.5 - 0.335) * s, 0.67 + s * 0.284, 0.075, 0.415, 0.054, 0.043);
      }
      cross(cornice, 0, 0.651, 0.038, w - 0.28, 0.843, 0.095);
      box(door, 0, 0.654, 0.081, 0.334, 0.334, 0.062, 0, 0, PI / 4);
      const shoe = 0.101;
      for (let i = 0; i < 13; i++) {
        let a = -0.95 * PI + i * 0.158 * PI;
        box(brass, shoe * Math.sin(a), 0.664 + shoe * Math.cos(a), 0.122, 0.057, 0.026, 0.025, 0, 0, -a);
      }
    } else {
      for (let j = 0; j < 3; j++) {
        const y = 0.342 + 0.336 * j;
        box(dice(j === 2 ? west : cream, 0.89, 1.04), 0, y, 0, w - 0.078, 0.119, 0.054);
        if (hero)
          for (let s of [-1, 1]) {
            cyl(iron, s * (w * 0.5 - 0.119), y, 0, 0.012, 0.06, 0.012, HALF);
          }
      }
    }
    if (hero) shade(0, 0, w * 1.8, 0.77);
  }
  if (estate) {
    // Two grazing fields flank the drive. Splay the corners around the fountain.
    for (const side of [-1, 1]) {
      const path = [
        [3.5, 4.5], [5.6, 0], [11, 0], [13.6, 0], [21, 0],
        [21, 14], [5.6, 14], [3.5, 12], [3.5, 4.5],
      ];
      for (let i = 1; i < path.length; i++) {
        const [x, z] = path[i - 1], [u, v] = path[i];
        const count = Math.ceil(Math.hypot(u - x, v - z) / 2.8);
        const dx = (u - x) * side / count, dz = (v - z) / count;
        for (let j = 0; j < count; j++) {
          const px = side * x + j * dx, pz = z + j * dz;
          post(px, pz, 0, true, !j && (i === 3 || i === 4));
          if (i === 1 || i === 8 || i === 2 && !j) {
            set(px, 0, pz, -side * HALF);
            basket();
          }
          if (i === 3 && side < 0) rails(px + dx, pz + dz, px, pz, true, true);
          else rails(px, pz, px + dx, pz + dz, true, i === 3);
        }
      }
    }
    flush('Estate paddocks');
    return;
  }
  const n = 18;
  const ring = Array.from({ length: n }, (_, i) => {
    const a = ((i - 0.26) * TAU) / n;
    return [8.63 * Math.cos(a), 7.19 * Math.sin(a)];
  });
  for (let i = 0; i < n; i++) {
    const [x, z] = ring[i],
      [x1, z1] = ring[(i + 1) % n];
    post(x, z, -Math.atan2(z, x), true, [3, 4, 12, 13].includes(i));
    if ([0, 3, 6, 9, 12, 15].includes(i)) {
      set(x, 0, z, -PI * 0.5 - Math.atan2(z, x));
      basket();
    }
    rails(x, z, x1, z1, true, [3, 12].includes(i));
  }
  flush('White-oak paddock', true);
  for (let [x0, z0, x1, z1] of [
    [17, -24, 17, 4.2],
    [-18, -13, 17, -13],
    [-18, 19, -18, -13],
    [-17, 17, 12, 17],
  ]) {
    const d = Math.ceil(Math.hypot(x0 - x1, z0 - z1) / 3);
    const dx = (x1 - x0) / d,
      dz = (z1 - z0) / d;
    for (let i = 0; i < d; i++) {
      let x = x0 + dx * i,
        z = z0 + dz * i;
      post(x, z, 0, false);
      rails(x, z, x + dx, z + dz, false);
    }
    post(x1, z1, 0, false);
  }
  flush('Grazing fields', false);
  set(0, 0, 0);

  // Soft occlusion beneath the barrel and on the grass below the four hooves.
  push(slab, 0x395817, 0.018, -0.029, 0.053, 1.48, 3.25, 1, -HALF);
  for (let side of [-1, 1]) {
    for (let [x, z] of [
      [0.161 * side, -0.689],
      [0.178 * side, 0.743],
    ]) {
      shade(x, z, 0.424, 0.466);
      shade(x, z, 0.233, 0.25);
    }
  }
  flush('Paddock contact shadows');

  // Triangles grouped together as a single wildflower bed. Curved blades,
  // alternating leaves and small offset petals catch light in several planes.
  const verts = [],
    colors = [],
    idx = [];
  function point(x, y, z, col) {
    const v = verts.length / 3;
    verts.push(x, y, z);
    colors.push(col.r, col.g, col.b);
    return v;
  }
  function leaf(x, y, z, a, reach, h, w, col) {
    let c = Math.cos(a),
      s = Math.sin(a);
    const low = col.clone().multiplyScalar(0.54);
    let i = point(x, y, z, low);
    point(x + 0.52 * c * reach + w * s, y + h * 0.65, z + 0.52 * s * reach - w * c, col);
    point(x + 0.45 * c * reach, y + h * 0.74, z + 0.45 * s * reach, col);
    point(x + 0.52 * c * reach - w * s, y + h * 0.65, z + 0.52 * s * reach + w * c, col);
    point(x + c * reach, y + h, z + s * reach, col);
    idx.push(i, i + 1, i + 2, i, i + 2, i + 3, i + 2, i + 1, i + 4, i + 3, i + 2, i + 4);
  }
  function patch(x, z, r, n, isNear = false) {
    const greens = [0x78913c, 0x6e8631, 0x98ad35, 0x5c8132, 0x527738];
    const blooms = [0xffd565, 0xf8efd7, 0xfce5c3, 0xf5c55d, 0xffebd8];
    const iris = [0xac94cd, 0x8063a8, 0x937dc5, 0xa9a0d9, 0xc0b0e3];
    for (let k = 0; k < n; k++) {
      let dir = TAU * R(),
        q = r * Math.sqrt(R()),
        xx = x + q * Math.cos(dir),
        zz = z + q * Math.sin(dir),
        a = R() * TAU;
      let col = dice(choose(greens)),
        h = (0.5 + 0.63 * R()) * (0.82 - (0.26 * q) / r) * (isNear ? 0.485 : 0.56);
      for (let i = 0; i < 5; i++) {
        leaf(
          xx,
          -0.036,
          zz,
          a + i * 2.08,
          0.07 + R() * 0.126,
          h * (0.31 + 0.46 * R()),
          0.009 + R() * 0.018,
          col,
        );
      }
      if (R() < 0.4) continue;
      const dx = (R() - 0.5) * 0.19,
        dz = (R() - 0.5) * 0.19,
        tl = R() < 0.48;
      let i = point(xx, -0.036, zz, col);
      point(xx + 0.005, -0.036, zz + 0.003, col);
      point(xx + dx + 0.003, h, zz + dz + 0.002, col);
      point(xx + dx, h, zz + dz, col);
      idx.push(i, i + 1, i + 2, i, i + 2, i + 3);
      for (let j = 0; j < 5; j++) {
        let f = 0.1 + j * 0.123;
        leaf(
          xx + dx * f,
          h * f,
          zz + dz * f,
          a + j * 2.39,
          0.048 + R() * 0.042,
          h * 0.19,
          0.009,
          dice(choose(greens)),
        );
      }
      xx += dx;
      zz += dz;
      if (tl) {
        for (let j = 0; j < 15; j++) {
          const f = 1 - 0.016 * j;
          const y = h - 0.092 + j * 0.0077;
          let c = dice(choose(iris));
          leaf(
            xx - dx * (1 - y / h),
            y,
            zz - dz * (1 - y / h),
            a + j * 2.33,
            0.019 * f,
            0.016,
            0.009 * f,
            c,
          );
        }
      } else {
        let b = dice(choose(blooms)),
          sz = 0.023 + 0.014 * R();
        let phi = R() * TAU,
          tilt = 0.5 * R();
        for (let j = 0; j < 8; j++) {
          let dir = a + (TAU * j) / 8;
          leaf(xx, h, zz, dir, sz, sz * (0.23 + tilt * Math.sin(phi + dir)), sz * 0.263, b);
        }
        for (let j = 0; j < 5; j++)
          leaf(xx, h + 0.003, zz, (TAU * j) / 5, 0.011, 0.004, 0.006, C(0xe99a32));
      }
    }
  }
  for (let k = 0; k < n; k += 2) {
    const [x, z] = ring[k];
    patch(x * 0.93, z * 0.93, 0.47, 24);
  }
  patch(-2.62, -1.99, 0.545, 56, true);
  patch(-2.31, -2.76, 0.53, 68, true);
  patch(-1.88, -2.03, 0.43, 35, true);
  patch(-2.64, -0.18, 0.439, 48, true);
  patch(-2.18, 0.21, 0.37, 55, true);
  patch(-1.99, 0.81, 0.55, 46, true);
  const flowers = new T.BufferGeometry();
  flowers.setAttribute('position', new T.Float32BufferAttribute(verts, 3));
  flowers.setAttribute('color', new T.Float32BufferAttribute(colors, 3));
  flowers.setIndex(idx);
  flowers.computeVertexNormals();
  const plantMat = new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide });
  const flora = new T.Mesh(flowers, plantMat);
  flora.receiveShadow = true;
  flora.name = 'Wild marjoram and oxeye daisies';
  obj.add(flora);

  // Small drifting flecks near sunlit grass.
  const pollen = Array.from({ length: 87 }, () => ({
    x: 10 * R() - 2.6,
    z: 11 * R() - 4,
    y: 0.16 + R() * 1.92,
    a: TAU * R(),
    s: 0.32 + R() * 0.73,
  }));
  const dust = new T.BufferGeometry();
  const positions = new T.BufferAttribute(new Float32Array(pollen.length * 3), 3);
  const tint = new T.BufferAttribute(new Float32Array(pollen.length * 3), 3);
  dust.setAttribute('position', positions);
  dust.setAttribute('color', tint);
  const shimmer = new T.Points(
    dust,
    new T.PointsMaterial({
      size: 0.044,
      vertexColors: true,
      transparent: true,
      opacity: 0.77,
      depthWrite: false,
      map: soft,
      blending: T.AdditiveBlending,
    }),
  );
  shimmer.frustumCulled = false;
  shimmer.name = 'Evening pollen';
  obj.add(shimmer);
  const dance = swallowtails(obj);
  return {
    update(t) {
      dance(t);
      for (let i = 0; i < pollen.length; i++) {
        const { x, z, y, a, s } = pollen[i];
        let p = 0.52 + 0.46 * Math.sin(t * s * 1.28 + 4 * a);
        positions.setXYZ(
          i,
          x + 0.39 * Math.sin(a + t * 0.42),
          y + 0.205 * Math.cos(a * 2 + t * 0.37),
          z + 0.61 * Math.sin(a * 1.7 + t * s * 0.31),
        );
        tint.setXYZ(i, p, p * 0.82, p * 0.49);
      }
      positions.needsUpdate = true;
      tint.needsUpdate = true;
    },
  };
}
