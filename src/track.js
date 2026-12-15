/* Heirloom Downs · course geometry and scenery, in metres.
   Course positions are measured from the winning post, increasing with travel.
   At s=0 the race is moving toward -Z, inside rail on the left. */
import * as T from 'three';
const PI = Math.PI,
  tau = 2 * PI,
  R = 300 / PI;
const { cos, sin, abs, floor, sqrt } = Math;
export function pose(s, lane = 0) {
  const lap = floor((s + 250) / 1200),
    u = s + 250 - 1200 * lap,
    r = R + lane;
  if (u < 300) return { x: r, z: 150 - u, yaw: lap * tau };
  if (u < 600) {
    const a = (u - 300) / R;
    return { x: r * cos(a), z: -150 - r * sin(a), yaw: a + lap * tau };
  }
  if (u < 900) return { x: -r, z: u - 750, yaw: PI + lap * tau };
  const a = PI + (u - 900) / R;
  return { x: r * cos(a), z: 150 - r * sin(a), yaw: a + lap * tau };
}
const cream = 0xf5edda,
  white = 0xfdfcf3,
  gold = 0xe7b768,
  stone = 0xd8c7af,
  green = 0x124f41,
  deep = 0x0a332c,
  light = 0x377968,
  ink = 0x152c37,
  red = 0xb83536;
function rng(seed) {
  let i = 1;
  for (let j of String(seed)) i = (i * 31 + j.charCodeAt(0)) >>> 0;
  return () => (i = (Math.imul(i, 1664525) + 1013904223) >>> 0) / 4294967296;
}
function canvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c.getContext('2d');
}
function texture(c) {
  const t = new T.CanvasTexture(c.canvas);
  t.colorSpace = T.SRGBColorSpace;
  t.wrapT = t.wrapS = T.RepeatWrapping;
  t.anisotropy = 4;
  return t;
}
function trackTexture(dirt, rand) {
  const w = 1024,
    h = 1536,
    c = canvas(w, h),
    data = c.createImageData(w, h),
    p = data.data;
  const base = dirt ? [178, 127, 84] : [104, 156, 65],
    a = new Float32Array(w);
  for (let x = 0; x < w; x++) {
    let m = x / w;
    a[x] = dirt
      ? 4 * sin(m * 1040) + 2 * sin(m * 610) + 5 * sin(m * 65) + 6 * rand()
      : ((x >> 7) % 2 ? 3 : -4) + 2 * sin(m * 40) + 4 * rand();
  }
  for (let y = 0, k = 0; y < h; y++) {
    let stripe = (y % 768 < 384 ? -1 : 1) * (dirt ? 1 : 9) + sin(y * 0.014) * 1.7;
    for (let x = 0; x < w; x++) {
      let frac = x / w;
      const v = (rand() - 0.5) * (dirt ? 39 : 54) + a[x] + stripe;
      const edge = 0.75 + 0.25 * Math.min(1, Math.min(frac, 1 - frac) * 22);
      p[k++] = (base[0] + v) * edge;
      p[k++] = (base[1] + v) * edge;
      p[k++] = (base[2] + v * 0.7) * edge;
      p[k++] = 255;
    }
  }
  c.putImageData(data, 0, 0);
  // A close camera can pick out grass blades, clods and impressions.
  for (let i = 0; i < 38000; i++) {
    let x = rand() * w,
      y = rand() * h,
      r = 0.35 + rand() * 1.45;
    c.fillStyle = i % 2 ? '#ffef9c44' : '#27261147';
    c.beginPath();
    c.ellipse(x, y, r * 0.55, dirt ? r : r * 2.7, rand() - 0.5, 0, tau);
    c.fill();
  }
  for (let i = 0; i < 350; i++) {
    let x = rand() * 0.92 * w + 0.04 * w,
      y = rand() * h;
    c.strokeStyle = dirt ? '#3f241d59' : '#4252244a';
    c.lineWidth = 1.7;
    c.beginPath();
    c.ellipse(x, y, 3.5, 4, rand() - 0.5, PI * 0.95, tau + PI * 0.11);
    c.stroke();
  }
  return texture(c);
}
function atlas(title, rand, venue) {
  const c = canvas(1024, 2048),
    uv = {};
  const primary = venue === 'Hartsfield' ? '#243865' : venue === 'Redbank' ? '#7a2823' : '#073c35';
  function area(name, x, y, w, h, fill) {
    uv[name] = [(x + 2) / 1024, 1 - (y + h - 2) / 2048, (x + w - 2) / 1024, 1 - (y + 2) / 2048];
    if (fill) {
      c.fillStyle = fill;
      c.fillRect(x, y, w, h);
    }
  }
  function disk(x, y, r, fill) {
    c.fillStyle = fill;
    c.beginPath();
    c.arc(x, y, r, 0, tau);
    c.fill();
  }
  function text(t, x, y, size, color, w, face = 'Georgia') {
    c.font = 'bold ' + size + 'px ' + face;
    c.fillStyle = color;
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillText(t, x, y, w);
  }
  const pick = (arr) => arr[Math.floor(rand() * arr.length)];
  const clothes = [
    '#25586a',
    '#f6efe1',
    '#b45245',
    '#2f6381',
    '#bbdada',
    '#ffdfa5',
    '#fdc35a',
    '#4d3d54',
    '#2d3a51',
    '#35877f',
    '#d88889',
    '#f9f8ec',
    '#fff5eb',
    '#355880',
    '#273445',
    '#2e5148',
  ];
  for (let row = 0; row < 2; row++) {
    let y = row * 168;
    area('crowd' + row, 0, y, 1024, 168);
    c.save();
    c.beginPath();
    c.rect(2, y + 2, 1020, 164);
    c.clip();
    for (let j = 0; j < 2; j++)
      for (let n = 0; n < 26; n++) {
        let x = n * 40 + rand() * 12 - j * 18,
          head = y + 38 + rand() * 27 + j * 52,
          coat = pick(clothes),
          skin = pick(['#955c42', '#eeb683', '#ffd4a3', '#f9c08c', '#663c32']),
          hair = pick(['#52352c', '#c88448', '#4e291d', '#f6cd84', '#36251e', '#292838']);
        for (let side of [-1, 1]) {
          let arm = rand() < 0.24;
          c.lineWidth = 10;
          c.strokeStyle = coat;
          c.lineCap = 'round';
          c.beginPath();
          c.moveTo(x, head + 23);
          c.lineTo(x + side * 19, head + (arm ? 7 : 30));
          c.lineTo(x + side * 21, head + (arm ? -17 : 51));
          c.stroke();
          if (arm) disk(x + side * 21, head - 17, 5, skin);
        }
        disk(x, head + 25, 16, coat);
        c.fillRect(x - 16, head + 24, 32, 42);
        c.fillStyle = '#07151848';
        c.fillRect(x - 15, head + 24, 9, 42);
        disk(x, head, 12, hair);
        disk(x + 2, head + 4, 10, skin);
        disk(x, head - 5, 9, hair);
        c.fillStyle = '#241c18';
        c.fillRect(x - 5, head + 3, 14, 3);
        if (rand() < 0.55) {
          let hat = pick(clothes);
          disk(x, head - 8, 11, hat);
          c.fillStyle = hat;
          c.fillRect(x - 16, head - 6, 34, 5);
        }
      }
    c.restore();
  }
  const signs = [
    ['HEIRLOOM  DOWNS', primary, '#ffda93'],
    [String(venue).toUpperCase(), '#fbf4e1', primary],
    [String(title || 'Royal Meeting').toUpperCase(), '#163b42', '#fef1d2'],
    ['◆    HEIRLOOM    ◆', '#982c3a', '#fce6b2'],
    ['WINNING   POST', '#084033', '#fcdf9a'],
    ['F I N I S H', '#fcf4d6', '#b43134'],
  ];
  signs.forEach(([label, bg, fg], j) => {
    let y = 336 + 112 * j;
    area('ad' + j, 0, y, 1024, 112, bg);
    c.strokeStyle = fg;
    c.lineWidth = 3;
    c.strokeRect(8, y + 8, 1008, 96);
    text(label, 512, y + 60, 69, fg, 955);
  });
  for (let i = 0; i < 12; i++) {
    let x = (i % 8) * 128,
      y = 1008 + 128 * floor(i / 8),
      q = (i + 1) * 100;
    area('mark' + i, x, y, 128, 128);
    disk(x + 64, y + 64, 61, '#fffcf4');
    disk(x + 64, y + 64, 56, i % 2 ? '#c92e37' : '#164a3b');
    disk(x + 64, y + 64, 48, '#fff9e6');
    text(q, x + 64, y + 67, 52, '#183736', 87, 'Arial');
  }
  for (let i = 0; i < 8; i++) {
    let x = i * 128,
      y = 1264;
    area('gate' + i, x, y, 128, 128, '#113e33');
    c.strokeStyle = '#e4be77';
    c.lineWidth = 6;
    c.strokeRect(x + 7, y + 7, 114, 114);
    text(i + 1, x + 64, y + 68, 100, '#fffcdb', 102, 'Arial');
  }
  area('clock', 0, 1392, 256, 256);
  disk(128, 1520, 125, '#c29648');
  disk(128, 1520, 118, '#172e31');
  disk(128, 1520, 105, '#fff6d2');
  c.save();
  c.translate(128, 1520);
  c.fillStyle = '#122d32';
  for (let j = 0; j < 60; j++) {
    c.fillRect(-2, -98, j % 5 ? 2 : 6, j % 5 ? 7 : 20);
    c.rotate(PI / 30);
  }
  c.rotate(-1.1);
  c.fillRect(-5, -67, 10, 72);
  c.rotate(2.1);
  c.fillRect(-4, -86, 8, 90);
  disk(0, 0, 10, '#d0a253');
  c.restore();
  area('flag', 256, 1392, 384, 256, primary);
  c.fillStyle = '#ffda90';
  c.fillRect(262, 1404, 373, 10);
  c.fillRect(262, 1625, 373, 10);
  text('◆  ♞  ◆', 448, 1525, 109, '#ffe0a4', 329);
  area('flag2', 640, 1392, 384, 256, '#b32d38');
  c.fillStyle = '#fff6dc';
  c.fillRect(645, 1404, 373, 10);
  c.fillRect(645, 1625, 373, 10);
  text('◆  ♞  ◆', 832, 1525, 109, '#fff7db', 329);
  area('windows', 0, 1648, 1024, 400, '#22414b');
  for (let i = 0; i < 6; i++) {
    let x = i * 171,
      cg = c.createLinearGradient(x, 1648, x, 2048);
    cg.addColorStop(0, '#1e3c43');
    cg.addColorStop(0.38, '#81a4af');
    cg.addColorStop(0.42, '#59848a');
    cg.addColorStop(0.8, '#17343d');
    cg.addColorStop(1, '#35605b');
    c.fillStyle = cg;
    c.fillRect(x + 6, 1654, 160, 388);
    c.fillStyle = '#d6d3bb';
    c.fillRect(x, 1648, 7, 400);
    c.fillRect(x, 1785, 170, 7);
    c.fillRect(x + 80, 1648, 5, 400);
  }
  return { uv, tex: texture(c) };
}
// Static geometry is batched by material, without one draw call per prop.
const cache = new Map();
function color(key) {
  if (!cache.has(key)) cache.set(key, new T.Color(key));
  return cache.get(key);
}
class Batch {
  constructor(uv) {
    this.v = [];
    this.c = [];
    this.i = [];
    this.uv = uv;
    this.u = [];
  }
  face(points, key, tex) {
    const n = this.v.length / 3,
      cc = color(key),
      len = points.length,
      uv = tex && this.uv[tex];
    for (let k = 0; k < len; k++) {
      let p = points[k],
        m = p[3] ?? 1;
      this.v.push(p[0], p[1], p[2]);
      this.c.push(cc.r * m, cc.g * m, cc.b * m);
      if (uv) this.u.push(uv[k === 0 || k === 3 ? 0 : 2], uv[k < 2 ? 1 : 3]);
    }
    this.i.push(n, n + 1, n + 2);
    if (len === 4) this.i.push(n + 2, n + 3, n);
  }
  box(x, y, z, w, h, d, col, a = 0, base = false) {
    let c = cos(a),
      s = sin(a);
    function corner(i, j, k) {
      return [
        x + (i * w * c) / 2 + (k * d * s) / 2,
        y + (j * h) / 2,
        z - (i * w * s) / 2 + (k * d * c) / 2,
        j < 0 ? 0.77 : 1,
      ];
    }
    let A = corner(-1, -1, 1),
      B = corner(1, -1, 1),
      C = corner(1, -1, -1),
      D = corner(-1, -1, -1),
      E = corner(-1, 1, 1),
      F = corner(1, 1, 1),
      G = corner(1, 1, -1),
      H = corner(-1, 1, -1);
    this.face([A, B, F, E], col);
    this.face([B, C, G, F], col);
    this.face([C, D, H, G], col);
    this.face([D, A, E, H], col);
    this.face([E, F, G, H], col);
    if (base) this.face([D, C, B, A], col);
  }
  panel(x, y, z, w, h, a, tex, col = white) {
    let u = w * cos(a) * 0.5,
      v = -w * sin(a) * 0.5;
    this.face(
      [
        [x - u, y - h / 2, z - v],
        [x + u, y - h / 2, z + v],
        [x + u, y + h / 2, z + v],
        [x - u, y + h / 2, z - v],
      ],
      col,
      tex,
    );
  }
  cone(x, y, z, b, t, h, col, n = 8, a = 0) {
    const p = (i, r, l) => [
      x + sin((i * tau) / n + a) * r,
      y + h * l,
      z + cos((i * tau) / n + a) * r,
      l ? 1 : 0.74,
    ];
    for (let i = 0; i < n; i++) {
      const f = [p(i, b, 0), p(i + 1, b, 0), p(i + 1, t, 1)];
      if (t) f.push(p(i, t, 1));
      this.face(f, col);
      if (t) this.face([p(i, t, 1), p(i + 1, t, 1), [x, y + h, z]], col);
    }
  }
  beam(p, q, w, h, col) {
    const dx = q[0] - p[0],
      dy = q[1] - p[1],
      dz = q[2] - p[2],
      l = Math.hypot(dx, dz) || 1,
      u = ((dz / l) * w) / 2,
      v = ((-dx / l) * w) / 2;
    let f = (r, i, j) => [r[0] + u * i, r[1] + (h * j) / 2, r[2] + v * i, j < 0 ? 0.82 : 1];
    this.face([f(p, -1, 1), f(q, -1, 1), f(q, 1, 1), f(p, 1, 1)], col);
    this.face([f(p, 1, -1), f(p, 1, 1), f(q, 1, 1), f(q, 1, -1)], col);
    this.face([f(q, -1, -1), f(q, -1, 1), f(p, -1, 1), f(p, -1, -1)], col);
  }
  add(scene, mat, cast = false, receive = true) {
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(this.v, 3));
    g.setAttribute('color', new T.Float32BufferAttribute(this.c, 3));
    if (this.u.length) g.setAttribute('uv', new T.Float32BufferAttribute(this.u, 2));
    g.setIndex(this.i);
    g.computeVertexNormals();
    const o = new T.Mesh(g, mat);
    o.castShadow = cast;
    o.receiveShadow = receive;
    scene.add(o);
    return o;
  }
}

export function createTrack(
  scene,
  {
    distance = 1200,
    wet = false,
    surface = 'Turf',
    title,
    seed = 37,
    venue,
    light: timeOfDay = 'golden',
  } = {},
) {
  const rand = rng(seed),
    dirt = surface.toLowerCase() === 'dirt';
  venue ||= dirt ? 'Redbank' : seed === 789 ? 'Hartsfield' : 'Willow Park';
  const royal = venue === 'Hartsfield',
    green = dirt ? 0x87392c : royal ? 0x233b63 : 0x124f41,
    light = dirt ? 0xad543b : royal ? 0x486089 : 0x377968;
  const { uv, tex } = atlas(title, rand, venue),
    mat = new T.MeshLambertMaterial({ side: T.DoubleSide, vertexColors: true }),
    signMat = new T.MeshBasicMaterial({
      side: T.DoubleSide,
      vertexColors: true,
      map: tex,
      alphaTest: 0.38,
    }),
    turfMat = wet
      ? new T.MeshPhongMaterial({
          map: trackTexture(dirt, rand),
          color: 0x996f5a,
          shininess: 14,
          specular: 0x45403b,
          side: T.DoubleSide,
          vertexColors: true,
        })
      : new T.MeshLambertMaterial({
          map: trackTexture(dirt, rand),
          side: T.DoubleSide,
          vertexColors: true,
        });
  const group = new T.Group();
  group.name = 'Heirloom Downs • ' + surface;
  scene.add(group);
  const flags = [],
    shades = new Batch();
  const shadeCtx = canvas(128, 128);
  const grad = shadeCtx.createRadialGradient(64, 64, 0, 64, 64, 64);
  grad.addColorStop(0, '#162014aa');
  grad.addColorStop(0.55, '#13240c74');
  grad.addColorStop(1, '#06121000');
  shadeCtx.fillStyle = grad;
  shadeCtx.fillRect(0, 0, 128, 128);
  function shade(x, z, rx, rz) {
    shades.face(
      [
        [x - rx, -0.017, z + rz],
        [x + rx, -0.017, z + rz],
        [x + rx, -0.017, z - rz],
        [x - rx, -0.017, z - rz],
      ],
      white,
    );
    shades.u.push(0, 0, 1, 0, 1, 1, 0, 1);
  }
  function pennant(x, y, z, w = 1.95, alternate = false) {
    flags.push({ x, y, z, w, alternate, offset: rand() * tau });
  }
  function flagpole(b, x, y, z, h = 6, w = 2, alt = false) {
    b.box(x, y + h / 2, z, 0.078, h, 0.078, cream);
    b.cone(x, y + h - 0.025, z, 0.108, 0.055, 0.23, gold, 6);
    pennant(x + 0.03, y + h - 0.15, z, w, alt);
  }
  const stripe = new Batch();
  for (let i = -250; i < 950; i += 2) {
    let a = pose(i, -9.65),
      b = pose(i, 9.65),
      c = pose(i + 2, 9.65),
      d = pose(i + 2, -9.65);
    stripe.face(
      [
        [a.x, 0.008, a.z],
        [b.x, 0.008, b.z],
        [c.x, 0.008, c.z],
        [d.x, 0.008, d.z],
      ],
      white,
    );
    stripe.u.push(0, i / 30, 1, i / 30, 1, (i + 2) / 30, 0, (i + 2) / 30);
  }
  stripe.add(group, turfMat, false, true).name = 'Racing surface';
  const hedges = [0x447239, 0x477839, 0x386431, 0x3a6932, 0x427135];
  const foliage = [0x347043, 0x396e36, 0x567c3f, 0x2c5d3f, 0x3d763d];
  const pick = (arr) => arr[floor(rand() * arr.length)];
  function cypress(b, x, z, h) {
    let sunset = timeOfDay === 'sunset';
    shade(
      x + (timeOfDay === 'noon' ? -1 : 1) * h * 0.22,
      z + h * (sunset ? -0.42 : 0.265),
      h * 0.33,
      h * 0.59,
    );
    shade(x, z, 1.36, 1.51);
    b.box(x, 0.5, z, 0.31, 1, 0.31, 0x67462d);
    let c = pick(foliage),
      w = h * 0.113;
    b.cone(x, 0.55, z, w * 0.68, w, h * 0.27, c, 7);
    b.cone(x, 0.55 + h * 0.27, z, w, w * 0.62, h * 0.4, c, 7);
    b.cone(x, 0.55 + h * 0.67, z, w * 0.62, 0, h * 0.33, c, 7);
  }
  // Every 200 m has an independent bounding box for frustum culling.
  for (let start = -250; start < 950; start += 200) {
    const rail = new Batch(),
      b = new Batch(),
      sign = new Batch(uv),
      flora = new Batch();
    for (let side of [-1, 1]) {
      for (let s = start; s < start + 200; s += 2.5) {
        let p = pose(s, side * 9.5),
          q = pose(s + 2.5, side * 9.5),
          foot = pose(s, side * 9.73);
        rail.beam([p.x, 1.18, p.z], [q.x, 1.18, q.z], 0.155, 0.145, white);
        rail.beam([p.x, 0.68, p.z], [q.x, 0.68, q.z], 0.075, 0.065, cream);
        rail.box(p.x, 0.565, p.z, 0.09, 1.17, 0.107, white, p.yaw);
        rail.box(p.x, 0.126, p.z, 0.125, 0.25, 0.138, green, p.yaw);
        if (s % 5 === 0) {
          const m = pose(s, side * 9.15);
          // Ground contact under stanchions and rail.
          let low = pose(s - 1.25, side * 9.48),
            high = pose(s + 1.25, side * 9.48);
          flora.face(
            [
              [low.x, 0.012, low.z],
              [foot.x, 0.012, foot.z],
              [high.x, 0.012, high.z],
              [m.x, 0.012, m.z],
            ],
            dirt ? 0x8c583b : 0x4b742f,
          );
        }
      }
      for (let s = start; s < start + 200; s += 5) {
        const nearStand = (s >= -250 && s < 60) || s >= 937;
        const formal = nearStand || abs(s - 506) < 86 || abs(s - 695) < 65;
        const bend = (s >= 50 && s < 350) || s >= 650;
        let hedge = side === 1 || formal || s % 40 < 18;
        if (hedge) {
          const h = side === 1 ? 1.27 : 0.64,
            l = side * (side === 1 ? 13.25 : 12.7),
            a = pose(s + 2.5, l);
          let len = 5.07 * (bend ? 1 + l / R : 1);
          b.box(a.x, h / 2 - 0.03, a.z, 1.12, h, len, pick(hedges), a.yaw);
          for (let k = 0; k < 9; k++) {
            let p = pose(s + k * 0.55, l + rand() - 0.5);
            let r = 0.16 + rand() * 0.18;
            flora.cone(p.x, h - 0.12, p.z, r, r * 0.58, 0.13 + rand() * 0.14, pick(hedges), 4, rand());
          }
        }
        if (formal || s % 25 === 0) {
          let l = side * 11.34,
            a = pose(s + 2.5, l);
          let len = 5.06 * (bend ? 1 + l / R : 1);
          b.box(a.x, 0.182, a.z, 0.94, 0.44, len, 0x4c7937, a.yaw);
          let flowers = pick([
            [0xe73d50, 0xe32536, 0xf37978],
            [0xffc548, 0xfedd7c, 0xff9f43],
            [0xffedda, 0xefe0d6, 0xfff7ef],
            [0xc83b54, 0xe75883, 0xff9caa],
          ]);
          for (let j = 0; j < 55; j++) {
            let p = pose(s + 5 * rand(), l + (rand() - 0.5) * 0.94),
              h = 0.37 + 0.22 * rand(),
              r = 0.055 + rand() * 0.09,
              c = pick(flowers);
            let x = p.x,
              z = p.z;
            flora.face(
              [
                [x - r, h, z],
                [x, h + 0.1, z - r],
                [x + r, h, z],
                [x, h - 0.03, z + r],
              ],
              c,
            );
            flora.face(
              [
                [x - 0.02, h - r, z - r],
                [x - 0.02, h - r, z + r],
                [x + 0.03, h + 0.04, z + r],
                [x + 0.03, h + 0.04, z - r],
              ],
              c,
            );
          }
        }
        if (side === 1 && s % 10 === 0) {
          let p = pose(s + 5, 12.6);
          if (formal || s % 40 === 0)
            sign.panel(p.x, 1.07, p.z, 7.8, 0.9, p.yaw - PI / 2, 'ad' + floor(rand() * 4));
          if (nearStand || (s > 435 && s < 595)) {
            let q = pose(s + 5, 14.25);
            sign.panel(q.x, 1.55, q.z, 10, 1.59, q.yaw - PI / 2, 'crowd' + floor(rand() * 2));
          }
          if (!nearStand && s % 20 === 0) {
            let q = pose(s + 10, 16);
            cypress(b, q.x, q.z, rand() * 3 + 5);
          }
        }
        if (
          (side === 1 && s % 40 === 0 && s !== 0) ||
          (side === -1 && nearStand && s % 20 === 0 && s !== 0)
        ) {
          let p = pose(s, side * 13.9);
          flagpole(b, p.x, 0, p.z, 6.1, 1.95, (s / 20) % 2 !== 0);
        }
        if (side === -1 && s % 10 === 0 && nearStand && s !== 0) {
          let q = pose(s, -15.5);
          cypress(b, q.x, q.z, 6.2 + 3 * rand());
        }
        if (s % 100 === 0 && s !== 0) {
          const l = side * 10.29,
            p = pose(s, l),
            n = ((-s + 1200) % 1200) / 100 - 1;
          b.box(p.x, 1.16, p.z, 0.135, 2.38, 0.135, cream, p.yaw);
          for (let k = 0; k < 3; k++)
            b.box(p.x, 1.1 + k * 0.39, p.z, 0.152, 0.22, 0.152, n % 2 ? red : green, p.yaw);
          sign.panel(p.x, 2.86, p.z, 1.55, 1.55, p.yaw - 0.47 * side, 'mark' + n);
        }
      }
    }
    rail.add(group, mat, true).name = 'Course rail';
    b.add(group, mat, true).name = 'Hedges and flags';
    flora.add(group, mat, false).name = 'Parterre';
    sign.add(group, signMat, false, false).name = 'Course signage';
  }
  // The finish is a pair of fluted white timing towers on gilded plinths.
  const finish = new Batch(),
    placard = new Batch(uv);
  finish.box(R, 0.013, -100, 19, 0.01, 0.22, white);
  for (let side of [-1, 1]) {
    let x = R + side * 10.32,
      z = -100;
    finish.box(x, 0.37, z, 1.25, 0.8, 1.2, green);
    finish.box(x, 0.82, z, 1.35, 0.13, 1.3, gold);
    finish.box(x, 3.28, z, 0.68, 5, 0.56, white);
    for (let j of [-1, 1]) {
      finish.box(x + j * 0.32, 3.2, z, 0.1, 4.6, 0.66, green);
      finish.box(x, 3.2, z + j * 0.294, 0.16, 4.6, 0.05, red);
    }
    for (let y of [1, 5.56, 5.89]) finish.box(x, y, z, 1.07, 0.18, 1.06, gold);
    finish.cone(x, 6, z, 0.71, 0.15, 0.8, green, 8);
    finish.cone(x, 6.8, z, 0.17, 0.12, 0.39, gold);
    flagpole(finish, x, 6.8, z, 2.87, 2.5, true);
    finish.box(x + side * 1.42, 5.22, z, 4.45, 0.87, 0.76, green);
    placard.panel(x + side * 1.42, 5.22, z + 0.397, 4.31, 0.76, 0, 'ad5');
    placard.panel(x + side * 1.42, 5.22, z - 0.397, 4.31, 0.76, PI, 'ad5');
    placard.panel(x - side * 0.391, 3.22, z, 4.36, 0.58, (-side * PI) / 2, 'ad4');
  }
  finish.add(group, mat, true);
  placard.add(group, signMat, false, false);
  // Eight independent numbered stalls follow the tangent of the starting line.
  const stalls = new T.Group();
  group.add(stalls);
  const gate = new Batch(),
    numbers = new Batch(uv);
  for (let i = 0; i <= 8; i++) {
    const l = -8 + 2 * i;
    let p = pose(-distance, l),
      front = pose(-distance + 1.97, l),
      rear = pose(-distance - 1.26, l);
    gate.box(p.x, 0.72, p.z, 0.13, 1.17, 2.99, green, p.yaw, true);
    gate.box(p.x, 1.345, p.z, 0.16, 0.105, 3.04, light, p.yaw, true);
    gate.box(rear.x, 0.72, rear.z, 0.076, 1.22, 0.107, cream, rear.yaw);
    gate.box(
      front.x + 0.24 * sin(front.yaw),
      1.19,
      front.z + 0.24 * cos(front.yaw),
      0.091,
      0.13,
      0.55,
      green,
      p.yaw,
      true,
    );
    gate.box(front.x, 1.72, front.z, 0.14, 3.44, 0.16, green, p.yaw, true);
    gate.box(front.x, 1.24, front.z, 0.165, 0.76, 0.21, cream, p.yaw);
    if (i !== 8) {
      let q = pose(-distance + 1.97, l + 1),
        r = pose(-distance + 1.786, l + 1);
      gate.box(q.x, 3.54, q.z, 2.06, 0.82, 0.32, green, p.yaw, true);
      gate.box(q.x, 3.98, q.z, 2.06, 0.09, 0.38, gold, p.yaw, true);
      numbers.panel(r.x, 3.535, r.z, 0.86, 0.84, r.yaw, 'gate' + i);
    }
  }
  const gateMat = mat.clone(),
    gateSigns = signMat.clone();
  gateMat.transparent = gateSigns.transparent = true;
  gateSigns.alphaTest = 0.04;
  gate.add(stalls, gateMat, true);
  numbers.add(stalls, gateSigns, false, false);
  const leaves = new Batch(),
    hinges = [];
  for (let i = 0; i < 8; i++)
    for (const side of [-1, 1]) {
      const anchor = pose(2 - distance, -7 + i * 2 + side * 0.91);
      const first = leaves.v.length / 3;
      for (let h of [0.47, 1.35]) leaves.box(-side * 0.45, h, 0, 0.9, 0.088, 0.068, green, 0, true);
      leaves.box(-side * 0.44, 0.67, 0, 0.83, 0.38, 0.055, light, 0, true);
      for (let j = 0; j < 6; j++)
        leaves.box(-side * (0.06 + j * 0.154), 1.08, 0, 0.033, 0.49, 0.026, cream);
      hinges.push({ first, anchor, end: leaves.v.length / 3, side });
    }
  const gatePos = leaves.add(stalls, gateMat, true).geometry.attributes.position;
  let prevAngle = -1;
  function swing(time) {
    let a = 1.53 * (1 - (1 - Math.min(1, Math.max(0, time * 4))) ** 3);
    if (a === prevAngle) return;
    prevAngle = a;
    for (let { first, end, anchor, side } of hinges) {
      let yaw = anchor.yaw - side * a,
        c = cos(yaw),
        s = sin(yaw);
      for (let j = first; j < end; j++) {
        let x = leaves.v[3 * j],
          z = leaves.v[3 * j + 2];
        gatePos.setXYZ(j, anchor.x + x * c + z * s, leaves.v[3 * j + 1], anchor.z - x * s + z * c);
      }
    }
    gatePos.needsUpdate = true;
  }
  // Vernacular grandstand: stacked terraces, promenade, glazing, copper canopies,
  // narrow clerestory lights and projecting clock pavilions.
  function grandstand(x, z, n, bays, royal = false) {
    const b = new Batch(),
      a = new Batch(uv),
      w = 18 * bays;
    const box = (dx, y, dz, wx, h, wz, c) => b.box(x + dx, y, z + dz, wx, h, wz, c, 0, true);
    const panel = (dx, y, dz, w, h, key, c) => a.panel(x + dx, y, z + dz, w, h, -PI / 2, key, c);
    const leg = (x1, y1, x2, y2, dz, r, c) =>
      b.beam([x + x1, y1, z + dz], [x + x2, y2, z + dz], r, r, c);
    box(14, -0.014, 0, 32, 0.03, w + 3, 0xcca985);
    box(18, 4, 0, 12, 8.12, w, stone);
    for (let tier = 0; tier < n; tier++) {
      let base = 8 * tier,
        h = base + 1.25,
        front = 6 * tier;
      if (tier) box(20, base + 3.04, 0, 9, 6.28, w, cream);
      box(front + 7, h - 0.93, 0, 14, 1.95, w, stone);
      box(front + 7, h - 0.4, 0, 14.2, 0.54, w + 0.48, cream);
      box(front + 6.93, h - 0.13, 0, 14.36, 0.15, w + 0.65, green);
      for (let row = 0; row < 9; row++) {
        let px = front + 0.73 + row * 1.04,
          py = h + 0.47 * row;
        box(px, py - 0.34, 0, 1.15, 0.6, w, 0x596458);
        for (let j = 0; j < bays; j++) {
          let dz = (j + 0.5) * 18 - w * 0.5;
          let flip = rand() > 0.5 ? 1 : -1;
          for (let q of [-1, 1]) {
            let key = 'crowd' + (rand() > 0.5 ? 1 : 0),
              u = uv[key],
              x0 = u[0],
              x1 = u[2];
            u[0] = rand() * 0.48;
            u[2] = u[0] + 0.5;
            panel(
              px - 0.17,
              py + 0.67,
              dz + 4.14 * q,
              flip * 8.26,
              1.59 + rand() * 0.11,
              key,
              tier ? pick([0xcfcac8, 0xc5ced3, 0xe4dfdc]) : pick([0xfffcec, 0xf8fafe, 0xd2d5d7]),
            );
            u[0] = x0;
            u[2] = x1;
          }
          box(px, py, dz - 8.64, 1.1, 0.15, 1.1, cream);
        }
      }
      for (let j = 0; j < bays; j++) {
        let dz = (j + 0.5) * 18 - w * 0.5;
        panel(front + 9.32, h + 4.94, dz, 17.85, 3.05, 'windows');
        panel(front - 0.262, h - 0.67, dz, 12.65, 1.14, 'ad' + ((j + 2 * tier) % 4));
        for (let k = -7; k <= 7; k += 2) box(front + 0.11, h + 0.38, dz + k, 0.077, 0.82, 0.069, white);
      }
      for (let j = 0; j <= bays; j++) {
        const dz = 18 * j - w * 0.5;
        box(front + 9.5, h + 5, dz, 0.77, 4.1, 0.61, cream);
        box(front + 0.26, h + 2.64, dz, 0.36, 7.88, 0.38, green);
        box(front + 0.26, h + 0.34, dz, 0.54, 2, 0.5, cream);
        box(front + 0.26, h + 6.45, dz, 0.68, 0.51, 0.7, gold);
        for (let s of [-1, 1])
          b.beam(
            [x + front + 0.26, h + 4.3, z + dz],
            [x + front + 0.26, h + 6.48, z + dz + s * 2.2],
            0.16,
            0.15,
            cream,
          );
        if (!tier && j % 2) flagpole(b, x - 1, 0, z + dz, 6.3, 2.08, true);
      }
      for (let y of [0.23, 0.78]) box(front + 0.1, h + y, 0, 0.095, 0.082, w, white);
      for (let side of [-1, 1]) {
        let dz = (side * w) / 2;
        leg(front, h, front + 10, h + 4.5, dz, 0.45, cream);
        let mx = tier ? 20 : 18,
          span = tier ? 8.76 : 11.93;
        for (let y of [1.87, 5.38]) {
          a.panel(x + mx, y + base, z + dz + side * 0.063, span, 2.77, side === 1 ? 0 : PI, 'windows');
          box(mx, y + base - 1.45, dz, span + 0.16, 0.33, 0.59, cream);
          for (let k of [-1, 0, 1]) box(mx + k * span * 0.5, y + base, dz, 0.44, 3.52, 0.57, cream);
        }
        box(mx, base + 7.36, dz, span + 0.6, 0.99, 0.77, green);
        a.panel(
          x + mx,
          base + 7.35,
          z + dz + 0.41 * side,
          span - 0.31,
          0.91,
          side === 1 ? 0 : PI,
          'ad1',
        );
        // Stepped side infill.
        b.face(
          [
            [x + front, h, z + dz + side * 0.13],
            [x + front + 10, h, z + dz + side * 0.13],
            [x + front + 10, h + 4.73, z + dz + side * 0.13],
          ],
          green,
        );
      }
    }
    let h = n * 8 + 0.15,
      dx = (n - 1) * 6;
    box(dx + 10, h - 0.1, 0, 24, 0.31, w + 1.41, deep);
    box(dx - 2, h + 0.03, 0, 0.46, 0.8, w + 1.64, cream);
    box(dx - 2.26, h + 0.31, 0, 0.16, 0.23, w + 1.87, gold);
    box(dx + 5, h + 0.49, 0, 14.5, 0.54, w + 1.6, green);
    for (let s of [-1, 1]) {
      b.face(
        [
          [x + dx - 2, h + 0.36, z + s * (w / 2 + 0.84)],
          [x + dx + 10, h + 3.41, z + s * (w / 2 + 0.84)],
          [x + dx + 22, h + 0.36, z + s * (w / 2 + 0.84)],
        ],
        green,
      );
    }
    for (let s of [-1, 1]) {
      let m = x + dx + 10,
        v = m + s * 12.25;
      b.face(
        [
          [v, h + 0.36, z - w / 2 - 0.84],
          [v, h + 0.36, z + w / 2 + 0.84],
          [m, h + 3.41, z + w / 2 + 0.84],
          [m, h + 3.41, z - w / 2 - 0.84],
        ],
        light,
      );
      for (let k = -w * 0.5; k <= w * 0.5; k += 3)
        leg(dx + 10, h + 3.46, dx + 10 + s * 12.28, h + 0.43, k, 0.087, green);
    }
    box(dx + 10, h + 3.45, 0, 0.32, 0.28, w + 1.91, gold);
    for (let j = 0; j <= bays; j++) {
      let dz = 18 * j - w * 0.5;
      if (j && j < bays) flagpole(b, x + dx - 1.93, h + 0.2, z + dz, 4.93, 2.81, j % 2);
      leg(dx - 1.97, h - 0.4, dx + 1.42, h - 2.26, dz, 0.17, cream);
    }
    if (royal) {
      for (let dz of [-w * 0.5, 0, w * 0.5]) {
        let y = h + 3.2,
          d = dz ? 5.6 : 8.3,
          q = dx + 2.8;
        box(q, h + 1.49, dz, d, 4.68, d, cream);
        box(q, y, dz, d + 0.41, 0.48, d + 0.41, gold);
        box(q, y + 1.66, dz, d * 0.91, 3.5, d * 0.91, green);
        for (let k of [-1, 1])
          for (let l of [-1, 1])
            box(q + d * 0.419 * k, y + 1.67, dz + l * d * 0.419, 0.31, 3.61, 0.34, cream);
        if (!dz) {
          panel(q - d * 0.456, y + 1.83, dz, 3.84, 3.84, 'clock');
          for (let s of [-1, 1])
            a.panel(x + q, y + 1.83, z + dz + s * d * 0.458, 3.79, 3.79, s === 1 ? 0 : PI, 'clock');
        } else panel(q - d * 0.457, y + 1.8, dz, 4.08, 2.75, 'flag');
        box(q, y + 3.54, dz, d + 0.48, 0.34, d + 0.5, cream);
        b.cone(x + q, y + 3.68, z + dz, d * 0.78, d * 0.33, 2.4, green, 4, PI / 4);
        b.cone(x + q, y + 6.04, z + dz, d * 0.33, 0.25, 2.83, light, 4, PI / 4);
        b.cone(x + q, y + 8.84, z + dz, 0.45, 0.22, 0.69, gold, 8);
        flagpole(b, x + q, y + 9.45, z + dz, 3.75, 3.5, !!dz);
      }
    }
    b.add(group, mat, false).name = 'Grandstand';
    a.add(group, signMat, false, false).name = 'Spectators';
  }
  grandstand(R + 17, -100, 2, 7, true);
  grandstand(R + 18, 23, 1, 6);
  grandstand(R + 17, 111, 1, 3);
  function tent(b, x, z, r, c = cream) {
    shade(x, z, r * 1.68, r * 1.55);
    for (let side of [-1, 1]) {
      for (let j of [-1, 1]) b.box(x + side * r, 0.98, z + j * r, 0.13, 2.7, 0.13, stone);
      b.box(x + side * r, 2.49, z, 0.1, 0.45, r * 2, white);
      b.box(x, 2.49, z + side * r, r * 2, 0.45, 0.1, white);
    }
    b.box(x, 0.373, z, 2 * r + 0.18, 0.788, 2 * r + 0.05, green);
    b.box(x, 0.777, z, 2 * r + 0.25, 0.11, 2 * r + 0.12, cream);
    b.box(x, 2.285, z, 2 * r + 0.17, 0.13, 2 * r + 0.12, green);
    b.cone(x, 2.65, z, r * 1.54, 0.23, r * 0.85, c, 4, PI / 4);
    b.cone(x, 2.66 + r * 0.85, z, 0.085, 0.04, 0.65, gold, 6);
  }
  const park = new Batch(),
    guests = new Batch(uv);
  for (let k = 0; k < 18; k++) {
    let z = -134 + k * 14.7;
    tent(park, -R - 19, z, 5.32, k % 3 ? cream : 0xcedacb);
    guests.panel(-R - 14.15, 1.32, z, 10.41, 1.85, PI / 2, 'crowd' + (k % 2));
    if (k % 2 === 1) flagpole(park, -R - 15, 0, z + 6.2, 6.9, 2.5, k % 3 === 1);
  }
  for (let k = 0; k < 11; k++) {
    tent(park, R - 24, -150 + k * 16, 5.92, k % 3 ? white : cream);
    guests.panel(R - 18.31, 1.33, -150 + k * 16, 10.4, 1.86, PI / 2, 'crowd' + (k % 2));
  }
  for (let k = 0; k < 38; k++) {
    let p = pose(k * 30, -19);
    if (p.x > 31 && p.z < 40 && p.z > -167) continue;
    cypress(park, p.x + rand() * 2, p.z, 8 + rand() * 5);
    cypress(park, p.x - 4, p.z - 4, 5 + rand() * 5);
  }
  // The infield's two end gardens identify the venue from both bends.
  function lodge(x, z, w, h, body, roof) {
    shade(x, z, w * 0.95, 18);
    park.box(x, h / 2, z, w, h, 11, body);
    for (let k = 0; k < 2; k++) {
      const p = h * (0.26 + 0.46 * k);
      park.box(x, p - h * 0.202, z, w + 0.6, 0.42, 11.47, cream);
      for (let u = -w / 2 + 3; u <= w / 2 - 2; u += 4) {
        park.box(x + u, p, z, 2.38, h * 0.32, 11.26, stone);
        park.box(x + u, p, z, 2, h * 0.288, 11.33, ink);
        park.box(x + u, p, z, 0.105, h * 0.288, 11.44, cream);
        park.box(x + u, p + 0.31, z, 2, 0.106, 11.45, cream);
      }
      for (let y of [p, p + 0.42]) park.box(x, y, z, w + 0.37, 0.092, 11.4, cream);
    }
    park.box(x, h, z, w + 1, 0.74, 11.9, cream);
    for (let sign of [-1, 1]) {
      let p = x + (w * sign) / 2;
      park.face(
        [
          [p, h + 0.35, z - 6.4],
          [p, h + 0.35, z + 6.4],
          [p - sign * 2, h + 4.4, z],
        ],
        roof,
      );
      park.face(
        [
          [x - w / 2, h + 0.35, z + sign * 6.4],
          [x + w / 2, h + 0.35, z + sign * 6.4],
          [x + w / 2 - 2, h + 4.4, z],
          [x - w / 2 + 2, h + 4.4, z],
        ],
        roof,
      );
      guests.panel(x, h - 0.96, z + 5.62 * sign, 12.2, 1.53, sign > 0 ? 0 : PI, 'ad1');
    }
    park.box(x, h + 4.39, z, w - 3.7, 0.26, 0.44, gold);
  }
  function folly(x, z, scale) {
    let s = scale;
    shade(x, z, s * 16, s * 16);
    park.cone(x, 0, z, 11 * s, 10 * s, 1.11 * s, stone, 12);
    park.cone(x, s, z, 10.65 * s, 10.65 * s, 0.32 * s, cream, 12);
    for (let j = 0; j < 12; j++) {
      const a = (j * PI) / 6,
        px = x + 9 * s * cos(a),
        pz = z + 9 * s * sin(a);
      park.cone(px, 1.22 * s, pz, 0.45 * s, 0.31 * s, 6.1 * s, white, 7);
      for (let y of [1.34, 6.97])
        park.box(px, (y + 0.14) * s, pz, 1.12 * s, 0.47 * s, 1.12 * s, cream, a);
    }
    park.cone(x, 7.22 * s, z, 10.39 * s, 10.39 * s, 0.82 * s, cream, 12);
    park.cone(x, 8 * s, z, 11 * s, 5 * s, 2.5 * s, green, 12);
    park.cone(x, 10.5 * s, z, 5 * s, 3 * s, 2.8 * s, light, 12);
    park.cone(x, 13.29 * s, z, 3.1 * s, 1.16 * s, 2.4 * s, green, 12);
    park.cone(x, 15.53 * s, z, 1.21 * s, 0.25 * s, 0.9 * s, gold, 8);
    flagpole(park, x, s * 16.33, z, 4.22, 3.26);
  }
  function airship(x, y, z, r, c) {
    const bands = [
      [0.18, -1.31],
      [0.35, -1.12],
      [0.76, -0.58],
      [0.94, -0.18],
      [1, 0.14],
      [0.954, 0.51],
      [0.76, 0.82],
      [0.47, 1.031],
      [0.17, 1.12],
      [0, 1.14],
    ];
    const slices = 28;
    function vertex(i, k) {
      let [r0, y0] = bands[k],
        a = (tau * i) / slices;
      return [
        x + cos(a) * r * r0,
        y + r * y0,
        z + sin(a) * r * r0,
        0.67 + 0.34 * (k / (bands.length - 1)),
      ];
    }
    for (let j = 0; j < slices; j++)
      for (let k = 0; k < bands.length - 1; k++) {
        park.face(
          [vertex(j, k), vertex(j, k + 1), vertex(j + 1, k + 1), vertex(j + 1, k)],
          k === 1 || k === 7 ? gold : j % 4 < 2 ? c : cream,
        );
      }
    park.cone(x, y - 1.72 * r, z, r * 0.093, r * 0.119, r * 0.18, 0x634529);
    for (let side of [-1, 1]) park.box(x + side * r * 0.092, y - 1.43 * r, z, 0.13, 0.33 * r, 0.13, ink);
  }
  if (royal) {
    lodge(0, -174, 53, 14, 0xe5cdaa, green);
    for (let x of [-25, 0, 25]) {
      let h = x ? 19 : 23,
        r = x ? 5.6 : 6.58;
      park.cone(x, 0, -174, r, r, h, cream, 12);
      for (let j = 0; j < 3; j++)
        park.cone(x, h * (0.07 + 0.36 * j), -174, r + 0.29, r + 0.29, 0.72, stone, 12);
      for (let j = 0; j < 12; j++) {
        let a = (j * PI) / 6 + PI / 12;
        for (let k = 0; k < 3; k++)
          park.box(
            x + sin(a) * r * 0.97,
            h * (0.237 + 0.355 * k),
            -174 + cos(a) * r * 0.97,
            1.16,
            2.74,
            0.24,
            ink,
            a,
          );
      }
      park.cone(x, h, -174, r + 1, 0.68, 11.16, green, 12);
      park.cone(x, h + 11.11, -174, 0.67, 0.19, 1.6, gold, 8);
      flagpole(park, x, h + 12.34, -174, 4.6, 3.6, true);
    }
    for (let side of [-1, 1]) {
      airship(side * 104, 52, side * 317, 13.3, green);
      airship(side * 35, 69, side * 302, 10.7, red);
      airship(-side * 46, 43, side * 293, 8.9, 0x177f70);
    }
    folly(8, 184, 1.23);
  } else if (dirt) {
    lodge(-6, -181, 49, 10, 0xb46146, 0x34393f);
    lodge(12, 179, 42, 9, 0xc17e56, 0x4e4846);
    for (let [x, z] of [
      [30, -162],
      [-29, 181],
    ]) {
      shade(x, z, 11, 11);
      for (let a of [-1, 1])
        for (let b of [-1, 1]) {
          let u = x + a * 3.9,
            v = z + b * 3.9;
          park.box(u, 7, v, 0.62, 14, 0.62, 0x63402c);
          for (let k = 0; k < 2; k++) {
            park.beam([u, 7 * k, v], [u, 7 * (k + 1), z - b * 3.9], 0.29, 0.36, 0x543424);
            park.beam([u, 7 * k, v], [x - a * 3.9, 7 * (k + 1), v], 0.29, 0.36, 0x543424);
          }
        }
      park.cone(x, 13.78, z, 6.6, 6.6, 0.71, 0x49392e, 16);
      park.cone(x, 14.45, z, 5.84, 5.84, 7.81, 0xa35d38, 20);
      for (let j = 0; j < 6; j++) park.cone(x, 14.92 + j * 1.37, z, 5.93, 5.93, 0.16, ink, 20);
      park.cone(x, 22.26, z, 6.73, 0.29, 3.49, 0x415052, 20);
      flagpole(park, x, 25.66, z, 4.31, 3.14, true);
      for (let j = 0; j < 4; j++)
        guests.panel(
          x + 5.84 * sin((j * PI) / 2),
          18.45,
          z + 5.84 * cos((j * PI) / 2),
          8.3,
          1.56,
          (j * PI) / 2,
          'ad1',
        );
    }
  } else {
    folly(0, -178, 1.19);
    for (let x of [-32, 32]) folly(x, -167, 0.76);
    lodge(5, 181, 39, 10, cream, green);
  }
  for (let i = 0; i < 19; i++) {
    let p = pose(90 + 7 * i, -21);
    park.box(p.x, 0.39, p.z, 1.69, 0.83, 5.86, pick(hedges), p.yaw);
    if (i % 2 === 0) cypress(park, p.x, p.z, 5 + rand() * 3);
  }
  // Water garden in the centre of the infield.
  const lake = new Batch(),
    mist = [];
  function reflectingPool(x, z, rx, rz) {
    const loc = (i, r, y) => [x + rx * r * cos((tau * i) / 64), y, z + rz * r * sin((tau * i) / 64)];
    for (let j = 0; j < 64; j++) {
      lake.face([[x, 0.045, z], loc(j + 1, 1, 0.044), loc(j, 1, 0.044)], 0x57969c);
      lake.face(
        [loc(j, 1, 0.045), loc(j + 1, 1, 0.045), loc(j + 1, 1.016, 0.19), loc(j, 1.016, 0.19)],
        stone,
      );
      lake.face(
        [loc(j, 1.016, 0.19), loc(j + 1, 1.016, 0.19), loc(j + 1, 1.032, -0.03), loc(j, 1.032, -0.03)],
        cream,
      );
    }
    for (let i = 0; i < 480; i++) {
      let a = rand() * tau,
        r = sqrt(rand()) * 0.945,
        px = x + r * rx * cos(a),
        pz = z + r * rz * sin(a);
      lake.face(
        [
          [px, 0.055, pz],
          [px + 0.4 + rand() * 2, 0.055, pz + 0.052],
          [px, 0.055, pz + 0.18],
        ],
        rand() > 0.6 ? 0xbfcfc2 : 0x438789,
      );
    }
    for (let q = -1; q <= 1; q++) {
      let fz = z + q * rz * 0.57;
      park.cone(x, 0, fz, 2.7, 2.25, 0.59, stone, 12);
      park.cone(x, 0.6, fz, 2.25, 0.75, 1.14, cream, 12);
      park.cone(x, 1.73, fz, 1.03, 2.34, 0.54, gold, 12);
      for (let i = 0; i < 600; i++) {
        let a = rand() * tau,
          h = q ? 4 : 6.5;
        mist.push([x, fz, 0.74 + rand() * 0.37, h * (1 - 0.6 * rand() ** 3), a, rand()]);
      }
    }
  }
  reflectingPool(8, 21, 48, 123);
  shades.add(
    group,
    new T.MeshBasicMaterial({ transparent: true, depthWrite: false, map: texture(shadeCtx) }),
    false,
    false,
  );
  park.add(group, mat, false);
  lake.add(group, mat, false);
  guests.add(group, signMat, false, false);
  const mistGeo = new T.BufferGeometry(),
    px = new T.BufferAttribute(new Float32Array(mist.length * 3), 3);
  mistGeo.setAttribute('position', px);
  const spray = new T.Points(
    mistGeo,
    new T.PointsMaterial({
      size: 0.24,
      color: 0xf2ffff,
      transparent: true,
      opacity: 0.63,
      depthWrite: false,
    }),
  );
  group.add(spray);
  function runWater(t) {
    for (let i = 0; i < mist.length; i++) {
      let [x, z, w, h, a, offset] = mist[i],
        f = (offset + t * 0.46) % 1,
        r = f * w * 6;
      px.setXYZ(i, x + cos(a) * r, 2.28 + 4 * f * (1 - f) * h - 2.27 * f * f, z + sin(a) * r);
    }
    px.needsUpdate = true;
  }
  // Flexible fabric on racecourse and rooftop flagstaffs.
  let fabric = new Batch(uv);
  for (const f of flags) {
    f.index = fabric.v.length / 3;
    for (let j = 0; j <= 9; j++) {
      const [u, v, u2, v2] = uv[f.alternate ? 'flag2' : 'flag'];
      for (let k = 0; k <= 1; k++) {
        fabric.v.push(f.x + (f.w * j) / 9, f.y - f.w * 0.6 * k, f.z);
        fabric.u.push(u + ((u2 - u) * j) / 9, k ? v : v2);
        fabric.c.push(1, 1, 1);
      }
      if (j) {
        let i = f.index + 2 * j;
        fabric.i.push(i - 2, i - 1, i, i, i - 1, i + 1);
      }
    }
  }
  let flagmesh = fabric.add(group, signMat, false, false),
    pos = flagmesh.geometry.attributes.position;
  function flutter(t) {
    for (const f of flags) {
      for (let j = 1; j <= 9; j++) {
        let k = j / 9,
          q = f.offset + k * 7 - 5 * t,
          r = k * f.w,
          y = f.y + r * (0.065 * cos(q) - 0.12),
          z = f.z + r * (0.48 + 0.155 * sin(q)),
          x = f.x + r * (0.78 + 0.055 * cos(q));
        pos.setXYZ(f.index + 2 * j, x, y, z);
        pos.setXYZ(f.index + 2 * j + 1, x, y - 0.6 * f.w, z - 0.052 * k);
      }
    }
    pos.needsUpdate = true;
  }
  function update(t, playerDistance = 0, runningTime = 0) {
    // Fade the gantry as it crosses the chase camera's near plane.
    stalls.visible = playerDistance < 3.62 && runningTime < 8;
    if (stalls.visible) {
      gateMat.opacity = gateSigns.opacity = Math.min(1, (3.62 - playerDistance) / 2.13);
      swing(runningTime);
    }
    flutter(t);
    runWater(t);
  }
  update(0);
  return { update, group };
}
