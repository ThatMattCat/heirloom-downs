import * as T from 'three';

const { sin, cos, atan2, PI, max, min, sqrt, abs, pow, hypot } = Math,
  TAU = PI * 2;
const clamp = (x) => min(1, max(0, x)),
  mix = (a, b, t) => a + (b - a) * t;
const color = (x) => new T.Color(x),
  shade = (c, f) => color(c).multiplyScalar(f),
  blend = (c, b, t) => color(c).lerp(color(b), t);
const v = (a, b, c) => new T.Vector3(a, b, c),
  vec = (p) => (Array.isArray(p) ? v(...p) : p.clone());
const point = (x, y, z = 0) => [x, y, z];
function between(a, b, f) {
  return a.map((x, i) => mix(x, b[i], f));
}
function move(x, y, z = 0) {
  return new T.Matrix4().makeTranslation(x, y, z);
}
function rz(a) {
  return new T.Matrix4().makeRotationZ(a);
}
function pivot(p, rot) {
  return move(...p)
    .multiply(rot)
    .multiply(move(...p.map((x) => -x)));
}
function offset(p, m) {
  return vec(p).applyMatrix4(m).toArray();
}
function segment(a, b, c, d) {
  let u = vec(b).sub(vec(a)),
    w = vec(d).sub(vec(c)),
    s = w.length() / u.length();
  const q = new T.Quaternion().setFromUnitVectors(u.normalize(), w.normalize());
  let m = new T.Matrix4().makeRotationFromQuaternion(q);
  // Only lengthen along the axis of the bone
  if (abs(s - 1) > 0.001) {
    let x = u.x,
      y = u.y,
      z = u.z,
      k = s - 1;
    m.multiply(
      new T.Matrix4().set(
        1 + k * x * x,
        k * x * y,
        k * x * z,
        0,
        k * y * x,
        1 + k * y * y,
        k * y * z,
        0,
        k * z * x,
        k * z * y,
        1 + k * z * z,
        0,
        0,
        0,
        0,
        1,
      ),
    );
  }
  return m.setPosition(...c).multiply(move(-a[0], -a[1], -a[2]));
}
function ik(a, b, r, s, side) {
  let dx = b[0] - a[0],
    dy = b[1] - a[1],
    d = max(0.05, hypot(dx, dy));
  let x = (r * r - s * s + d * d) / (2 * d),
    y = side * sqrt(max(0.0004, r * r - x * x));
  return [a[0] + (x * dx - y * dy) / d, a[1] + (x * dy + y * dx) / d, mix(a[2], b[2], 0.5)];
}
// Key times in one stride, toe position, pastern angle and elbow / stifle
const fore = [
  [0, 1.225, 0.064, 0.48, 0.76, 0.93],
  [0.08, 0.715, 0.064, 0.26, 0.565, 0.93],
  [0.18, 0.075, 0.068, -0.38, 0.37, 0.98],
  [0.25, -0.06, 0.18, -0.86, 0.365, 1.045],
  [0.36, 0.07, 0.375, -1.17, 0.475, 1.03],
  [0.51, 0.385, 0.555, -1.36, 0.665, 1.04],
  [0.64, 0.695, 0.59, -1.1, 0.835, 1.09],
  [0.76, 1.16, 0.477, -0.32, 0.91, 1.08],
  [0.86, 1.58, 0.32, 0.58, 0.936, 1.015],
  [0.925, 1.555, 0.19, 0.7, 0.89, 0.95],
  [1, 1.225, 0.064, 0.48, 0.76, 0.93],
];
const hind = [
  [0, -0.145, 0.064, 0.33, -0.315, 0.96],
  [0.095, -0.75, 0.064, 0.34, -0.49, 0.94],
  [0.195, -1.39, 0.068, -0.42, -0.675, 1.0],
  [0.26, -1.695, 0.185, -0.87, -0.795, 1.06],
  [0.36, -1.765, 0.355, -1.03, -0.78, 1.075],
  [0.5, -1.39, 0.4, -1.0, -0.66, 1.05],
  [0.63, -0.8, 0.38, -0.715, -0.475, 1.04],
  [0.75, -0.335, 0.315, -0.3, -0.32, 1.04],
  [0.855, -0.025, 0.254, 0.25, -0.19, 1.04],
  [0.935, 0.07, 0.162, 0.45, -0.208, 1.0],
  [1, -0.145, 0.064, 0.33, -0.315, 0.96],
];
function stride(a, t) {
  let i = 0;
  while (a[i + 1][0] < t) i++;
  const A = a[i - 1] || a[a.length - 2],
    B = a[i],
    C = a[i + 1],
    D = a[i + 2] || a[1],
    f = (t - B[0]) / (C[0] - B[0]);
  return B.map(
    (b, j) =>
      b +
      0.5 *
        f *
        (C[j] - A[j] + f * (2 * A[j] - 5 * b + 4 * C[j] - D[j] + f * (3 * (b - C[j]) + D[j] - A[j]))),
  );
}

// Extract a shared, continuous skin from the overlapping anatomical cross sections.
// A cached surface net keeps the shoulder, chest and haunches seamless as they flex.
const coatMeshCache = [];
function coatMesh(parts, ridden, lite) {
  let id = lite ? 2 : +ridden;
  if (coatMeshCache[id]) return coatMeshCache[id];
  const step = lite ? 0.047 : ridden ? 0.038 : 0.027,
    x0 = -1.1,
    y0 = 0.36,
    z0 = -0.47;
  const nx = Math.ceil(2.5 / step),
    ny = Math.ceil(1.87 / step),
    nz = Math.ceil(0.95 / step);
  let N = nx * ny * nz,
    field = new Float32Array(N).fill(1),
    indices = new Uint32Array(N),
    dirs = [1, nx, nx * ny],
    corners = [0, 1, nx, nx + 1, nx * ny, nx * ny + 1, nx * ny + nx, nx * ny + nx + 1];
  const pts = [],
    tris = [],
    colors = [],
    joints = [],
    weights = [],
    w = new Float32Array(40);
  for (const [i, part] of parts.entries()) {
    const { rows, bone, axis } = part;
    part.u = axis[0] / hypot(axis[0], axis[1]);
    part.v = axis[1] / hypot(axis[0], axis[1]);
    let left = 2,
      bot = 2,
      right = -2,
      top = 0,
      wide = 0;
    if (i > 1 && i % 2 === 1) {
      let [x, y, z] = rows.at(-1);
      rows.push([x, y - 0.03, z, 0.031, 0.03, null, rows.at(-1)[6]]);
    }
    for (const r of rows) {
      const b = r[6] || bone;
      r.s = r[0] * part.u + r[1] * part.v;
      r.h = r[1] * part.u - r[0] * part.v;
      r.b = b.index !== undefined ? [b.index, b.index, 0] : [b[0].index, b[1].index, b[2]];
      left = min(left, r[0] - abs(part.v * r[3]));
      right = max(right, r[0] + abs(part.v * r[3]));
      bot = min(bot, r[1] - abs(part.u * r[3]));
      top = max(top, r[1] + abs(part.u * r[3]));
      wide = max(wide, r[4]);
    }
    part.left = left - 0.116;
    part.right = right + 0.116;
    part.bot = bot - 0.116;
    part.top = top + 0.116;
    part.wide = wide + 0.14;
    part.k = i === 1 ? 0.104 : i > 1 ? 0.066 : 0.057;
  }
  function evalField(x, y, z, bake) {
    let d = 1,
      l = 1;
    if (bake) w.fill(0);
    for (let i = 0; i < parts.length; i++) {
      const p = parts[i],
        rows = p.rows;
      if (x < p.left || x > p.right || y < p.bot || y > p.top || abs(z - rows[0][2]) > p.wide) continue;
      let s = x * p.u + y * p.v,
        h = y * p.u - x * p.v;
      let along = max(rows[0].s - s, s - rows[rows.length - 1].s);
      if (along > 0.13) continue;
      let j = 0;
      while (j < rows.length - 2 && s > rows[j + 1].s) j++;
      const A = rows[j],
        B = rows[j + 1],
        t = clamp((s - A.s) / (B.s - A.s));
      let r = mix(A[3], B[3], t),
        q = mix(A[4], B[4], t);
      let a = (h - mix(A.h, B.h, t)) / r;
      if (i === 1) q *= max(0.4, 1 - 0.32 * a);
      else if (i === 0 && x < -0.33) q *= max(0.5, 1 + 0.175 * a * clamp((-x - 0.33) * 6));
      // Sculpt the brachiocephalicus ridge, pectoral cleft and haunch.
      if (i === 1) {
        q += 0.011 * clamp(1 - abs(a - 0.28) * 2.44) + 0.015 * clamp(1 - abs(a + 0.48) * 3.64);
        q -= 0.012 * clamp(1 - abs(a + 0.12) * 5);
      } else if (i === 2 || i === 4) {
        q += 0.024 * clamp((y - 1.03) * 5) * clamp(1 - abs(a - 0.04) * 1.43);
        q += 0.013 * clamp((1.28 - y) * 7) * clamp(1 - abs(a + 0.51) * 2.89);
      } else if (i === 6 || i === 8) {
        q += 0.021 * clamp((y - 0.96) * 5) * clamp(1 - abs(a + 0.28) * 1.66);
        r += 0.023 * clamp((y - 0.92) * 4);
      }
      let b = (z - mix(A[2], B[2], t)) / q;
      let diff = max(along, (sqrt(a * a + b * b) - 1) * min(r, q)),
        k = p.k;
      if (i < 2 && x > 0.71 && y < 1.31) diff += 0.027 * clamp(1 - abs(z) * 7) * clamp((1.31 - y) * 8);
      if (diff > d + k) continue;
      let f = clamp(0.5 + ((d - diff) / k) * 0.5);
      d = mix(d, diff, f) - k * f * (1 - f);
      if (!bake) continue;
      for (let v = 0; v < w.length; v++) w[v] *= 1 - f;
      w[A.b[0]] += f * (1 - t) * (1 - A.b[2]);
      w[A.b[1]] += f * (1 - t) * A.b[2];
      w[B.b[0]] += f * t * (1 - B.b[2]);
      w[B.b[1]] += f * t * B.b[2];
      let light =
        i === 0
          ? (0.95 + 0.21 * a - 0.34 * max(0, -a)) *
            (1 - 0.29 * Math.exp(-((x + 0.4) ** 2) / 0.014) * max(0, 0.59 - a))
          : i === 1
            ? 0.98 +
              0.19 * a -
              0.235 * max(0, -a) +
              0.11 * sin(a * 7 + 0.5) * abs(b) -
              0.18 * max(0, a - 0.5)
            : (0.97 + 0.069 * sin(a * 6 + y * 4) - 0.18 * max(0, -b * Math.sign(A[2]))) *
              (0.75 + 0.25 * clamp((y - 0.93) * 4));
      l = mix(l, light, f);
    }
    if (bake) {
      let sum = 0;
      for (let n = 0; n < 4; n++) {
        let j = 0;
        for (let k = 1; k < w.length; k++) if (w[k] > w[j]) j = k;
        joints.push(j);
        weights.push(w[j]);
        sum += w[j];
        w[j] = 0;
      }
      for (let j = weights.length - 4; j < weights.length; j++) weights[j] /= max(0.001, sum);
      colors.push(mix(0.954, l, clamp((y - 0.58) * 4.8)), 0.634 * clamp((0.834 - y) * 4.1));
    }
    return d;
  }
  for (let k = 0, m = 0; k < nz; k++)
    for (let j = 0; j < ny; j++)
      for (let i = 0; i < nx; i++)
        field[m++] = evalField(x0 + i * step, y0 + j * step, z0 + k * step, false);
  const edges = [];
  for (let a = 0; a < 8; a++) for (let b = 1; b <= 4; b *= 2) if (!(a & b)) edges.push([a, a + b]);
  let adj = [];
  for (let k = 0; k < nz - 1; k++)
    for (let j = 0; j < ny - 1; j++)
      for (let i = 0; i < nx - 1; i++) {
        let m = i + j * nx + k * nx * ny,
          mask = 0;
        for (let u = 0; u < 8; u++) if (field[m + corners[u]] < 0) mask |= 1 << u;
        if (!mask || mask === 255) continue;
        let n = 0,
          x = 0,
          y = 0,
          z = 0;
        for (let e of edges) {
          let a = e[0],
            b = e[1];
          if (((mask >> a) & 1) === ((mask >> b) & 1)) continue;
          let da = field[m + corners[a]],
            db = field[m + corners[b]],
            t = da / (da - db);
          x += mix(a & 1, b & 1, t);
          y += mix((a >> 1) & 1, (b >> 1) & 1, t);
          z += mix(a >> 2, b >> 2, t);
          n++;
        }
        let h = (indices[m] = pts.length / 3);
        pts.push(x0 + step * (i + x / n), y0 + step * (j + y / n), z0 + step * (k + z / n));
        adj.push([]);
        for (let r = 0; r < 3; r++) {
          if (field[m] < 0 === field[m + dirs[r]] < 0) continue;
          let u = dirs[(r + 1) % 3],
            v = dirs[(r + 2) % 3],
            a = indices[m - u],
            b = indices[m - u - v],
            c = indices[m - v];
          if (field[m] < 0) tris.push(h, a, b, h, b, c);
          else tris.push(h, c, b, h, b, a);
          adj[h].push(a, c);
          adj[a].push(h, b);
          adj[b].push(a, c);
          adj[c].push(h, b);
        }
      }
  for (let k = 0; k < 3; k++) {
    let source = pts.slice();
    for (let i = 0; i < adj.length; i++)
      for (let a = 0; a < 3; a++) {
        let sum = 0;
        for (let j of adj[i]) sum += source[j * 3 + a];
        pts[i * 3 + a] = mix(source[i * 3 + a], sum / adj[i].length, 0.47);
      }
  }
  for (let i = 0; i < pts.length; i += 3) evalField(pts[i], pts[i + 1], pts[i + 2], true);
  return (coatMeshCache[id] = { pts, tris, joints, weights, colors });
}

let coatAtlas;
function furAtlas() {
  if (coatAtlas) return coatAtlas;
  let n = 768,
    data = new Uint8Array(n * n * 4),
    seed = 1277;
  function rnd() {
    seed = (seed * 48271) % 2147483647;
    return seed / 2147483647;
  }
  const noise = new Float32Array(256 * 256);
  for (let i = 0; i < noise.length; i++) noise[i] = rnd();
  function sample(x, y) {
    let i = Math.floor(x),
      j = Math.floor(y),
      u = x - i,
      v = y - j;
    u = u * u * (3 - 2 * u);
    v = v * v * (3 - 2 * v);
    let p = (i & 255) + (j & 255) * 256;
    return mix(
      mix(noise[p], noise[(p + 1) & 65535], u),
      mix(noise[(p + 256) & 65535], noise[(p + 257) & 65535], u),
      v,
    );
  }
  // Soft dapples over warm, short hair. The last fifth is a combed hair atlas.
  for (let y = 0, i = 0; y < n; y++)
    for (let x = 0; x < n; x++) {
      let u = x / n,
        v = y / n,
        value = 1;
      if (v < 0.71) {
        let a = x * 0.048,
          b = y * 0.049;
        let X = a + 0.97 * sample(a * 0.82, b * 0.89),
          Y = b + 0.92 * sample(a * 0.76 + 42, b * 0.71);
        let f = 1;
        for (let dx = -1; dx <= 1; dx++)
          for (let dy = -1; dy <= 1; dy++) {
            let cx = Math.floor(X) + dx,
              cy = Math.floor(Y) + dy;
            let ox = X - cx - sample(cx, cy),
              oy = Y - cy - sample(cx + 17, cy + 13);
            f = min(f, ox * ox + oy * oy);
          }
        let fade = clamp((v - 0.13) * 9) * clamp((0.7 - v) * 12),
          xg = clamp((0.88 - u) * 8),
          mottling = (0.14 + 0.86 * sample(a * 0.21, b * 0.17)) * fade * xg;
        let spots = 0.9 * clamp(1 - f * 5) + 0.14 * sample(a * 3.2, b * 2);
        value =
          0.885 +
          mottling * (spots - 0.37) * 0.207 +
          0.027 * (sample(a * 0.39, b * 0.3) - 0.5) +
          0.067 * (rnd() - 0.5);
      } else if (v > 0.773) {
        let s = x + 0.0015 * (y - 577) * sin(x * 0.041) + 3 * sin(y * 0.027 + x * 0.011),
          w = y * 0.019;
        value = 0.602 + 0.36 * sample(s * 0.63, w * 0.18) + 0.126 * sample(s * 0.16, w) + 0.026 * rnd();
      }
      let k = Math.round(255 * clamp(value));
      data[i++] = k;
      data[i++] = k;
      data[i++] = k;
      data[i++] = 255;
    }
  coatAtlas = new T.DataTexture(data, n, n);
  coatAtlas.magFilter = T.LinearFilter;
  coatAtlas.minFilter = T.LinearMipmapLinearFilter;
  coatAtlas.generateMipmaps = true;
  coatAtlas.needsUpdate = true;
  return coatAtlas;
}

export function makeHorse({
  coat = '#914128',
  mane = '#201516',
  silk = '#307057',
  accent = '#ffdf84',
  number = 1,
  blaze = 2,
  socks = 5,
  rider = false,
  luxury = false,
  lite = false,
} = {}) {
  // A single draw with custom lofts, hand-painted vertex shading and a matrix palette.
  lite = lite && rider;
  const root = new T.Group(),
    bones = [],
    pos = [],
    uv = [],
    col = [],
    idx = [],
    bi = [],
    bw = [];
  function bone() {
    let b = new T.Bone();
    b.matrixAutoUpdate = false;
    b.index = bones.length;
    bones.push(b);
    return b;
  }
  const body = bone(),
    neck = bone(),
    head = bone(),
    ears = [bone(), bone()],
    eyes = bone(),
    tail = [bone(), bone(), bone(), bone(), bone()];
  const set = (b, m) => {
    b.matrix.copy(m);
    b.matrixWorldNeedsUpdate = true;
  };
  function joint(a, b, t) {
    return [a, b, clamp(t)];
  }
  function vert(p, c, b) {
    let i = pos.length / 3;
    pos.push(p.x, p.y, p.z);
    if (hair || shortHair) {
      let f = hair ? 1.22 : 1.125;
      col.push(c.r * f, c.g * f, c.b * f);
    } else col.push(c.r, c.g, c.b);
    if (shortHair) uv.push((p.x + 1.17) * 0.365, p.y * 0.303);
    else uv.push(0.5, 0.745);
    if (b.index !== undefined) {
      bi.push(b.index, 0, 0, 0);
      bw.push(1, 0, 0, 0);
    } else {
      bi.push(b[0].index, b[1].index, 0, 0);
      bw.push(1 - b[2], b[2], 0, 0);
    }
    return i;
  }
  function quad(a, b, c, d) {
    idx.push(a, b, c, a, c, d);
  }
  // Rings: [x, y, z, in-plane radius, width, optional color, optional bone]
  const skinParts = [];
  let organic = false,
    hair = false,
    shortHair = false;
  function loft(rs, c, b, n = 10, axis = null, paint = null) {
    if (organic) {
      skinParts.push({ rows: rs, bone: b, axis });
      return;
    }
    if (lite) n = max(4, Math.round(0.625 * n));
    let base = pos.length / 3,
      prev;
    for (let i = 0; i < rs.length; i++) {
      let r = rs[i],
        p = v(...r),
        u = axis
          ? vec(axis).normalize()
          : v(...rs[min(i + 1, rs.length - 1)])
              .sub(v(...rs[max(i - 1, 0)]))
              .normalize();
      let h = prev ? prev.clone().addScaledVector(u, -prev.dot(u)) : v(-u.y, u.x, 0);
      if (h.lengthSq() < 0.0001) h = v(1, 0, 0);
      h.normalize();
      prev = h;
      let l = v().crossVectors(u, h),
        c0 = color(r[5] ?? c);
      for (let j = 0; j < n; j++) {
        let a = (TAU * j) / n,
          ca = cos(a),
          sa = sin(a),
          p0 = p
            .clone()
            .addScaledVector(h, ca * r[3])
            .addScaledVector(l, sa * (r[4] ?? r[3]));
        let rgb = paint ? paint(c0.clone(), i, ca, sa, p0) : c0;
        let k = vert(p0, rgb, r[6] ?? b);
        if (hair) {
          uv[k * 2] = 0.07 + (base % 251) * 0.0027 + 0.072 * cos(a + 0.3);
          uv[k * 2 + 1] = 0.79 + (0.2 * i) / (rs.length - 1);
        }
        if (i) {
          let next = k + (j === n - 1 ? 1 - n : 1);
          quad(k - n, next - n, next, k);
        }
      }
    }
    for (let j = 1; j < n - 1; j++) {
      let end = base + (rs.length - 1) * n;
      idx.push(base, base + j + 1, base + j, end, end + j, end + j + 1);
    }
  }
  function lock(rows, c, b, n) {
    if (lite) return loft(rows, c, b, n);
    let smooth = [];
    for (let j = 0; j < rows.length - 1; j++) {
      let a = rows[max(0, j - 1)],
        d = rows[min(rows.length - 1, j + 2)];
      smooth.push(
        rows[j],
        rows[j].map((v, i) => (9 * (v + rows[j + 1][i]) - a[i] - d[i]) / 16),
      );
    }
    smooth.push(rows.at(-1));
    loft(smooth, c, b, n);
  }
  function oval(p, rx, ry, rz, c, b, ang = 0, n = 10, m = 6) {
    if (lite) m = max(3, Math.round(0.63 * m));
    let rows = [],
      x = cos(ang),
      y = sin(ang);
    for (let i = 0; i <= m; i++) {
      let a = PI * (i / m - 0.5),
        d = sin(a) * rx;
      rows.push([p[0] + x * d, p[1] + y * d, p[2], ry * max(0.006, cos(a)), rz * max(0.006, cos(a))]);
    }
    loft(rows, c, b, n, [x, y, 0]);
  }
  function pipe(ps, r, c, b, n = 6) {
    loft(
      ps.map((p, i) => [...p, Array.isArray(r) ? r[i] : r]),
      c,
      b,
      n,
    );
  }
  function stick(a, d, r, c, b, n = 6) {
    pipe([a, d], r, c, b, n);
  }
  function loop(p, rx, ry, w, c, b, n = 12) {
    if (lite) n = 7;
    let a = [];
    for (let j = 0; j <= n; j++)
      a.push([p[0] + rx * cos((TAU * j) / n), p[1] + ry * sin((TAU * j) / n), p[2]]);
    pipe(a, w, c, b, 5);
  }
  const leather = luxury ? silk : '#2b1c1d',
    edge = luxury ? accent : '#673920',
    brass = luxury ? accent : '#e4af57',
    white = '#fff7e3',
    black = '#100e13',
    hoof = '#130f12';
  const shadeCoat = blend(coat, mane, 0.24),
    deep = blend(coat, mane, 0.62),
    hi = shade(coat, 1.23);
  // Flanks, loin, ribcage, withers and breast
  organic = true;
  const torso = [
    [-0.962, 1.258, 1.303, 0.058],
    [-0.95, 1.14, 1.414, 0.139],
    [-0.91, 1.065, 1.5, 0.2],
    [-0.83, 1.0, 1.58, 0.272],
    [-0.735, 0.966, 1.617, 0.303],
    [-0.64, 0.958, 1.625, 0.312],
    [-0.51, 0.98, 1.602, 0.3],
    [-0.38, 0.971, 1.58, 0.286],
    [-0.235, 0.948, 1.563, 0.294],
    [-0.08, 0.903, 1.55, 0.313],
    [0.067, 0.873, 1.555, 0.328],
    [0.216, 0.86, 1.575, 0.335],
    [0.347, 0.86, 1.625, 0.316],
    [0.451, 0.873, 1.66, 0.302],
    [0.536, 0.894, 1.644, 0.295],
    [0.655, 0.925, 1.58, 0.275],
    [0.771, 0.974, 1.488, 0.241],
    [0.827, 1.036, 1.39, 0.188],
    [0.86, 1.1, 1.305, 0.128],
    [0.873, 1.171, 1.24, 0.063],
  ];
  loft(
    torso.map(([x, bot, top, w]) => [x, (bot + top) / 2, 0, (top - bot) / 2, w]),
    coat,
    body,
    20,
    [1, 0, 0],
  );
  // Sweeping neck with a rounded crest and darker throat
  const neckShape = [
    [0.256, 1.36, 0.2, 0.265, 0],
    [0.445, 1.32, 0.269, 0.27, 0.03],
    [0.586, 1.368, 0.327, 0.242, 0.15],
    [0.693, 1.459, 0.321, 0.214, 0.38],
    [0.768, 1.57, 0.288, 0.191, 0.65],
    [0.816, 1.664, 0.245, 0.164, 0.84],
    [0.866, 1.762, 0.206, 0.145, 1],
    [0.94, 1.838, 0.169, 0.126, 1],
    [1.029, 1.888, 0.143, 0.112, 1],
    [1.12, 1.918, 0.106, 0.087, 1],
  ];
  loft(
    neckShape.map(([x, y, r, z, t]) => [x, y, 0, r, z, coat, joint(body, neck, t)]),
    coat,
    neck,
    16,
    [0.73, 0.68, 0],
  );
  // The facial plane, taper and muzzle
  organic = false;
  const face = [
    [1.014, 1.949, 0.061, 0.067, shadeCoat],
    [1.047, 1.932, 0.121, 0.094, shadeCoat],
    [1.088, 1.905, 0.157, 0.121, coat],
    [1.134, 1.864, 0.163, 0.127, coat],
    [1.179, 1.823, 0.152, 0.118, coat],
    [1.224, 1.775, 0.128, 0.102, coat],
    [1.268, 1.724, 0.11, 0.086, coat],
    [1.31, 1.675, 0.097, 0.077, shadeCoat],
    [1.345, 1.633, 0.093, 0.081, deep],
    [1.362, 1.612, 0.091, 0.09, deep],
    [1.386, 1.584, 0.087, 0.087, blend(deep, black, 0.23)],
    [1.407, 1.559, 0.065, 0.07, blend(deep, black, 0.32)],
    [1.414, 1.549, 0.041, 0.049, deep],
  ];
  shortHair = true;
  loft(
    face.map(([x, y, r, z, c]) => [x, y, 0, r, z, c]),
    coat,
    head,
    16,
    [0.65, -0.76, 0],
    (c, i, h, l, p) => {
      p.z *= 1 - 0.12 * h;
      return c.multiplyScalar(0.96 + 0.26 * h - 0.1 * cos(5 * h));
    },
  );
  shortHair = false;
  // Irregular blaze follows the forehead and nasal ridge
  if (blaze) {
    let widths =
      blaze === 1
        ? [0, 0.33, 0.36, 0.045, 0]
        : blaze === 2
          ? [0, 0.16, 0.29, 0.175, 0.13, 0.168, 0.16, 0.125, 0.18, 0.16, 0.21, 0]
          : [0, 0.37, 0.56, 0.51, 0.46, 0.41, 0.5, 0.37, 0.42, 0.5, 0.48, 0.47, 0];
    for (let i = 0; i < widths.length; i++) {
      let [x, y, r, z] = face[i];
      for (let j = -2; j <= 2; j++) {
        let a = j * widths[i] * 0.5 + 0.04 * sin(i * 2),
          h = cos(a) * r + 0.002;
        let k = vert(
          v(x + 0.76 * h, y + 0.65 * h, z * sin(a) * (1 - 0.12 * cos(a))),
          color(i > 8 ? '#efc6ad' : white),
          head,
        );
        if (i && j > -2) quad(k - 6, k - 5, k, k - 1);
      }
    }
  }
  for (let s of [-1, 1]) {
    const a = ears[s === 1 ? 1 : 0];
    loft(
      [
        [1.051, 2.026, s * 0.065, 0.043, 0.041],
        [1.054, 2.094, s * 0.077, 0.045, 0.03],
        [1.067, 2.141, s * 0.087, 0.035, 0.021],
        [1.089, 2.197, s * 0.094, 0.003, 0.004, deep],
      ],
      coat,
      a,
      9,
    );
    oval([1.075, 2.122, s * 0.098], 0.061, 0.019, 0.008, deep, a, 1.272, 8, 5);
    oval([1.089, 1.822, s * 0.073], 0.123, 0.103, 0.061, shadeCoat, head, -0.9, 12, 8);
    oval([1.195, 1.879, s * 0.06], 0.084, 0.061, 0.052, blend(coat, shadeCoat, 0.4), head, -0.46, 16, 8);
    oval([1.214, 1.89, s * 0.105], 0.036, 0.021, 0.016, '#261513', eyes, -0.19, 12, 6);
    oval([1.22, 1.889, s * 0.114], 0.023, 0.016, 0.01, '#100d0c', eyes, 0, 10, 5);
    oval([1.227, 1.895, s * 0.124], 0.006, 0.005, 0.002, '#fffad6', eyes, 0, 7, 4);
    pipe(
      [
        [1.177, 1.887, s * 0.107],
        [1.198, 1.905, s * 0.116],
        [1.227, 1.907, s * 0.114],
        [1.251, 1.887, s * 0.098],
      ],
      [0.003, 0.006, 0.006, 0.002],
      deep,
      head,
    );
    oval([1.414, 1.638, s * 0.067], 0.042, 0.026, 0.015, deep, head, -0.52);
    oval([1.418, 1.64, s * 0.077], 0.031, 0.016, 0.007, black, head, -0.54);
    pipe(
      [
        [1.32, 1.601, s * 0.069],
        [1.361, 1.568, s * 0.079],
        [1.39, 1.553, s * 0.068],
        [1.409, 1.548, s * 0.046],
      ],
      0.004,
      black,
      head,
      5,
    );
    // Headstall, noseband and brass fittings
    let bridle = [
      [1.037, 2.06, s * 0.054],
      [1.04, 1.987, s * 0.117],
      [1.136, 1.876, s * 0.138],
      [1.257, 1.737, s * 0.105],
      [1.312, 1.661, s * 0.089],
      [1.35, 1.588, s * 0.095],
    ];
    pipe(bridle, 0.012, leather, head);
    pipe(
      bridle.slice(1, 4).map(([x, y, z]) => [x, y, z + s * 0.011]),
      0.0025,
      edge,
      head,
      4,
    );
    pipe(
      [
        [1.04, 2, s * 0.117],
        [1.126, 2.006, s * 0.095],
        [1.205, 1.994, s * 0.055],
        [1.223, 1.987, 0],
      ],
      0.014,
      leather,
      head,
    );
    pipe(
      [
        [1.249, 1.624, s * 0.015],
        [1.275, 1.647, s * 0.073],
        [1.319, 1.675, s * 0.094],
        [1.37, 1.726, s * 0.063],
        [1.389, 1.747, 0],
      ],
      0.018,
      rider ? leather : silk,
      head,
      8,
    );
    pipe(
      [
        [1.264, 1.632, s * 0.061],
        [1.329, 1.685, s * 0.097],
        [1.379, 1.734, s * 0.065],
        [1.396, 1.754, 0],
      ],
      0.005,
      brass,
      head,
    );
    loop([1.35, 1.587, s * 0.098], 0.028, 0.028, 0.005, brass, head);
    oval([1.042, 1.991, s * 0.131], 0.017, 0.017, 0.006, brass, head);
    oval([1.319, 1.67, s * 0.104], 0.014, 0.014, 0.005, brass, head);
    pipe(
      [
        [1.079, 1.946, s * 0.124],
        [1.035, 1.818, s * 0.138],
        [1.04, 1.737, s * 0.112],
        [1.064, 1.711, 0],
      ],
      0.011,
      leather,
      head,
    );
  }
  hair = true;
  // Individually tapered locks overlap a solid mane and forelock.
  const crest = [
    [0.32, 1.57, 0.15],
    [0.408, 1.655, 0.21],
    [0.491, 1.731, 0.45],
    [0.57, 1.806, 0.68],
    [0.652, 1.864, 0.84],
    [0.729, 1.925, 0.96],
    [0.82, 1.976, 1],
    [0.92, 2.009, 1],
    [1.047, 2.026, 1],
  ];
  const shadeHair = shade(mane, 1.62),
    lightHair = blend(mane, hi, 0.19);
  loft(
    crest.map(([x, y, t], i) => [
      x,
      y,
      0,
      0.05 + (i % 3) * 0.007,
      0.051,
      i % 2 ? shadeHair : mane,
      joint(body, neck, t),
    ]),
    mane,
    neck,
    10,
  );
  for (let i = 0; i < (crest.length - 1) * 3; i += lite ? 2 : 1) {
    let j = Math.floor(i / 3),
      [x, y, t] = between(crest[j], crest[j + 1], (i % 3) / 3),
      f = 0.7 + 0.3 * cos(i * 4.3),
      s = i % 4 === 0 ? 1 : -1;
    let length = (0.13 + 0.103 * f) * (s > 0 ? 0.5 : 1);
    let b = joint(body, neck, t);
    lock(
      [
        [x + 0.035, y - 0.04, 0, 0.038, 0.045],
        [x - 0.021, y + 0.032, s * 0.014, 0.045, 0.032],
        [x - 0.071, y + 0.048 * f, s * 0.046, 0.031, 0.029],
        [x - length * 0.6, y - 0.008, s * 0.086, 0.018, 0.023],
        [x - length * 0.89, y - 0.128 + 0.032 * sin(i * 4.89), s * (0.1 + 0.017 * f), 0.002, 0.002],
      ],
      i % 3 === 0 ? lightHair : i % 2 ? shadeHair : mane,
      b,
      6,
    );
  }
  for (let i = 0; i < 6; i += lite ? 2 : 1) {
    let z = (i - 2.5) * 0.015;
    lock(
      [
        [1.034, 2.033, z, 0.031, 0.017],
        [1.117, 2.041, z, 0.029, 0.022],
        [1.193, 2.023, z + 0.013, 0.021, 0.017],
        [1.233 + 0.009 * sin(i), 1.992 + 0.005 * cos(i), z + 0.024, 0.013, 0.014],
        [1.259 + sin(i) * 0.01, 1.956 + 0.023 * sin(i), z + 0.032, 0.001, 0.001],
      ],
      i % 2 ? shadeHair : mane,
      head,
      6,
    );
  }
  if (!rider)
    for (let i = 0; i < 50; i++) {
      let j = i % 8,
        [x, y, t] = between(crest[j], crest[j + 1], 0.03 + (0.91 * ((i * 37) % 53)) / 53),
        s = i % 5 === 0 ? 1 : -1,
        h = sin(i * 4.89),
        d = 0.19 + h * 0.056;
      let b = joint(body, neck, t),
        p = [],
        vol = 1 + 0.46 * cos(i * 5.137),
        D = d * 0.73;
      for (let a = 0; a <= 8; a++) {
        let k = a / 8,
          rad = 0.001 + vol * 0.008 * sin((0.19 + 0.81 * k) * PI),
          X = x + 0.024 - D * k - 0.012 * k * k,
          Y = y + 0.025 + (0.016 + 0.011 * h) * sin(PI * k) - (0.125 + 0.049 * sin(i * 18)) * k * k,
          Z = s * (0.031 + 0.095 * sin(k * 1.77) + 0.016 * h * k);
        p.push([X, Y, Z, rad, rad]);
      }
      loft(p, i % 4 === 0 ? lightHair : i % 3 === 0 ? mane : shadeHair, b, 5);
    }
  const tailChain = [
    [-0.826, 1.491, 0],
    [-1.011, 1.359, 0],
    [-1.088, 1.104, 0],
    [-1.127, 0.86, 0],
    [-1.156, 0.6, 0],
    [-1.214, 0.335, 0],
  ];
  for (let a = -1; a < (lite ? 6 : rider ? 16 : 34); a++) {
    let rows = [];
    for (let k = 0; k <= 10; k++) {
      const f = k / 10,
        j = min(4, Math.floor(k / 2)),
        [x, y, z] = between(tailChain[j], tailChain[j + 1], k / 2 - j);
      let r = 0.071 + 0.016 * sin(f * PI) - 0.07 * f ** 7,
        angle = a * 2.4 + 0.47 * sin(f * 8 + a * 0.08),
        rd = a < 0 ? 0 : a < 12 ? 0.059 + 0.037 * f : 0.078 + 0.058 * f;
      let o =
        a < 0
          ? r
          : (a < 12 ? 0.033 + 0.008 * sin(a) : 0.008 + 0.006 * cos(a * 0.7)) * (1 - 0.99 * f ** 3);
      rows.push([
        x + cos(angle) * rd * (0.29 + 0.75 * f),
        y + (a < 0 ? -0.082 * f ** 4 : 0.135 * sin(a * 3.82) * f ** 3),
        z + rd * sin(angle) * (0.74 + 0.16 * f),
        o,
        o,
        a < 0 ? mane : a % 4 === 0 ? lightHair : a % 3 === 0 ? shadeHair : mane,
        joint(tail[max(j - 1, 0)], tail[j], f >= 1 ? 1 : k / 2 - j),
      ]);
    }
    loft(rows, mane, tail[0], a < 0 ? 9 : 6);
  }
  hair = false;
  // Joint centres in bind pose, feet alternate in the four-beat stride.
  const legs = [];
  for (let front of [false, true])
    for (let s of [-1, 1]) {
      let z = s * (front ? 0.161 : 0.178),
        upper = bone(),
        middle = bone(),
        lower = bone(),
        pastern = bone(),
        foot = bone();
      let [a, b, c, d, e] = front
        ? [
            [0.739, 1.234, z],
            [0.508, 0.971, z],
            [0.628, 0.548, z],
            [0.617, 0.194, z],
            [0.681, 0.064, z],
          ]
        : [
            [-0.728, 1.382, z],
            [-0.507, 0.971, z],
            [-0.813, 0.59, z],
            [-0.823, 0.194, z],
            [-0.751, 0.064, z],
          ];
      const sock = (socks & (1 << legs.length)) !== 0;
      legs.push({ s, front, a, b, c, d, e, upper, middle, lower, pastern, foot });

      const U = (p) => joint(body, upper, p),
        M = (p) => joint(upper, middle, p),
        L = (p) => joint(middle, lower, p),
        P = (p) => joint(lower, pastern, p),
        F = (p) => joint(pastern, foot, p);
      organic = true;
      if (front) {
        loft(
          [
            [0.536, 1.59, z * 0.61, 0.067, 0.06, coat, U(0.03)],
            [0.572, 1.49, z * 0.86, 0.143, 0.107, coat, U(0.12)],
            [0.632, 1.397, z, 0.183, 0.124, hi, U(0.35)],
            [0.658, 1.287, z * 1.065, 0.203, 0.13, coat, U(0.52)],
            [0.653, 1.198, z * 1.07, 0.2, 0.128, coat, U(0.71)],
            [0.606, 1.105, z * 1.06, 0.181, 0.119, coat, U(0.8)],
            [0.554, 1.019, z, 0.152, 0.11, shadeCoat, M(0.08)],
            [0.514, 0.95, z, 0.121, 0.099, shadeCoat, M(0.46)],
            [0.49, 0.881, z, 0.062, 0.075, shadeCoat, M(0.95)],
          ],
          coat,
          upper,
          13,
          [0, -1, 0],
        );
        loft(
          [
            [0.503, 1.059, z, 0.083, 0.08, shadeCoat, M(0.12)],
            [0.523, 0.962, z, 0.113, 0.096, shadeCoat, M(0.62)],
            [0.541, 0.873, z, 0.108, 0.085, coat, middle],
            [0.562, 0.809, z, 0.094, 0.074, coat],
            [0.584, 0.733, z, 0.076, 0.063, coat],
            [0.611, 0.646, z, 0.055, 0.05, shadeCoat],
            [0.62, 0.604, z, 0.057, 0.056, deep, L(0.13)],
            [0.625, 0.563, z, 0.064, 0.061, deep, L(0.42)],
            [0.63, 0.523, z, 0.061, 0.056, deep, L(0.76)],
            [0.626, 0.476, z, 0.048, 0.047, deep, lower],
          ],
          coat,
          middle,
          10,
          [0, -1, 0],
        );
      } else {
        loft(
          [
            [-0.707, 1.588, z * 0.68, 0.079, 0.06, coat, U(0.04)],
            [-0.712, 1.542, z * 0.803, 0.15, 0.109, coat, U(0.12)],
            [-0.719, 1.453, z, 0.196, 0.129, hi, U(0.18)],
            [-0.716, 1.343, z, 0.231, 0.141, coat, U(0.36)],
            [-0.701, 1.237, z * 1.023, 0.255, 0.14, coat, U(0.62)],
            [-0.666, 1.121, z * 1.02, 0.255, 0.137, coat, U(0.73)],
            [-0.63, 1.018, z, 0.232, 0.117, coat, U(0.89)],
            [-0.594, 0.954, z, 0.186, 0.1, shadeCoat, M(0.23)],
            [-0.54, 0.893, z, 0.105, 0.071, shadeCoat, M(0.69)],
            [-0.545, 0.85, z, 0.047, 0.04, shadeCoat, middle],
          ],
          coat,
          upper,
          15,
          [0, -1, 0],
        );
        loft(
          [
            [-0.581, 1.11, z, 0.113, 0.085, shadeCoat, U(0.56)],
            [-0.601, 1.005, z, 0.177, 0.097, shadeCoat, M(0.32)],
            [-0.635, 0.927, z, 0.173, 0.099, shadeCoat, M(0.74)],
            [-0.681, 0.86, z, 0.148, 0.086, shadeCoat, middle],
            [-0.724, 0.794, z, 0.114, 0.076, coat],
            [-0.768, 0.72, z, 0.088, 0.06, shadeCoat],
            [-0.799, 0.656, z, 0.078, 0.054, deep, L(0.12)],
            [-0.818, 0.612, z, 0.073, 0.055, deep, L(0.35)],
            [-0.816, 0.575, z, 0.065, 0.061, deep, L(0.73)],
            [-0.812, 0.514, z, 0.05, 0.052, deep, lower],
          ],
          shadeCoat,
          middle,
          11,
          [0, -1, 0],
        );
      }
      organic = false;
      const x = d[0],
        H = sock ? white : deep;
      if (luxury)
        loft(
          [
            [mix(c[0], x, 0.33), 0.445, z, 0.048, 0.044, accent],
            [mix(c[0], x, 0.45), 0.43, z, 0.048, 0.044, accent],
            [x + 0.003, 0.423, z, 0.048, 0.044, silk],
            [x + 0.002, 0.359, z, 0.047, 0.043, silk],
            [x + 0.001, 0.35, z, 0.047, 0.043, accent],
            [x + 0.001, 0.335, z, 0.047, 0.043, accent],
            [x, 0.327, z, 0.047, 0.043, silk],
            [x, 0.27, z, 0.05, 0.045, silk],
            [x, 0.263, z, 0.051, 0.046, accent],
            [x, 0.25, z, 0.052, 0.047, accent],
          ],
          silk,
          lower,
          12,
          [0, -1, 0],
        );
      loft(
        [
          [...c, 0.044, 0.039, deep, L(0.57)],
          [c[0], c[1] - 0.055, z, 0.042, 0.041, deep, lower],
          [mix(c[0], x, 0.38), 0.415, z, 0.041, 0.035, deep, lower],
          [x + 0.003, 0.356, z, 0.04, 0.034, deep, lower],
          [x + 0.002, 0.339, z, 0.04, 0.034, sock && s === 1 ? H : deep, lower],
          [x + 0.001, 0.296, z, 0.041, 0.034, sock && s === 1 ? H : deep, lower],
          [x, 0.276, z, 0.043, 0.037, H, lower],
          [x, 0.22, z, 0.051, 0.041, H, P(0.14)],
          [x - 0.008, 0.194, z, 0.058, 0.05, H, P(0.47)],
          [x, 0.168, z, 0.05, 0.046, H, P(0.79)],
          [x + 0.022, 0.132, z, 0.04, 0.041, H, pastern],
          [x + 0.044, 0.106, z, 0.047, 0.05, H, F(0.14)],
          [e[0], 0.074, z, 0.054, 0.052, H, F(0.73)],
        ],
        deep,
        lower,
        9,
        [0, -1, 0],
      );
      loft(
        [
          [e[0] - 0.021, 0.11, z, 0.042, 0.045, H, F(0.33)],
          [e[0] - 0.018, 0.093, z, 0.057, 0.056, H, F(0.77)],
          [e[0] - 0.013, 0.088, z, 0.061, 0.057, sock ? '#7d5537' : hoof],
          [e[0] + 0.006, 0.026, z, 0.077, 0.065, sock ? '#503725' : hoof],
          [e[0] + 0.008, 0.012, z, 0.079, 0.066, '#322626'],
          [e[0] + 0.008, 0.003, z, 0.077, 0.063, '#443c34'],
        ],
        hoof,
        foot,
        10,
        [0, -1, 0],
      );
    }
  const surface = coatMesh(skinParts, rider, lite),
    baseId = pos.length / 3;
  for (let i = 0; i < surface.pts.length; i++) pos.push(surface.pts[i]);
  for (let i = 0; i < surface.joints.length; i++) {
    bi.push(surface.joints[i]);
    bw.push(surface.weights[i]);
  }
  for (let i = 0; i < surface.tris.length; i++) idx.push(surface.tris[i] + baseId);
  for (let i = 0; i < surface.colors.length; i += 2) {
    let c = blend(coat, mane, surface.colors[i + 1]).multiplyScalar(1.127 * surface.colors[i]);
    col.push(c.r, c.g, c.b);
    let n = (i / 2) * 3;
    uv.push((surface.pts[n] + 1.17) * 0.365, surface.pts[n + 1] * 0.303);
  }
  // Racing pad, saddle, jockey and tack
  let jockey,
    helmet,
    links = [];
  const seat = [-0.076, 1.825, 0],
    shoulder = [0.349, 1.976, 0],
    skull = [0.54, 2.085, 0];
  if (rider) {
    jockey = bone();
    helmet = bone();
    const pants = '#f8f2df',
      seam = '#d1c9b7',
      boot = '#1c1719',
      glove = '#302328',
      skin = ['#ba7350', '#95593b', '#e4a878', '#ae6646'][number % 4],
      visor = '#182633';
    const pad = shade(silk, 0.71),
      breeches = [[], []];
    function padPt(x, a, s, r = 0.0) {
      return [x, 1.224 + (0.364 + r) * cos(a) + max(0, x - 0.14) * 0.16, s * (0.351 + r) * sin(a)];
    }
    for (const s of [-1, 1]) {
      for (let i = 0; i <= 9; i++)
        for (let j = 0; j <= 9; j++) {
          let x = -0.393 + (i / 9) * 0.72,
            a = (j / 9) * 1.85;
          if (j === 9 && i === 0) x += 0.035;
          let k = vert(vec(padPt(x, a, s)), shade(pad, 0.78 + 0.2 * cos(a) + 0.1 * sin(i * 4)), body);
          if (i && j) {
            if (s === -1) quad(k - 11, k - 1, k, k - 10);
            else quad(k - 11, k - 10, k, k - 1);
          }
        }
      for (let [r, tint] of [
        [0.011, accent],
        [0.004, white],
      ]) {
        let ps = [];
        for (let i = 0; i <= 12; i++)
          ps.push(padPt(-0.393 + (r < 0.005 ? 0.023 : 0), (i / 12) * 1.774, s, 0.003));
        ps.push(
          padPt(-0.36 + (r < 0.005 ? 0.023 : 0), r < 0.005 ? 1.79 : 1.85, s, 0.003),
          padPt(0.32, r < 0.005 ? 1.79 : 1.85, s, 0.003),
        );
        pipe(ps, r, tint, body);
      }
      let n = String(number);
      const digits = [
        [
          [0, 0],
          [1, 0],
          [1, 2],
          [0, 2],
          [0, 0],
        ],
        [
          [0.15, 0.41],
          [0.56, 0],
          [0.56, 2],
        ],
        [
          [0, 0.08],
          [0.72, 0],
          [1, 0.23],
          [1, 0.62],
          [0, 1.98],
          [1, 1.98],
        ],
        [
          [0, 0],
          [1, 0],
          [0.44, 0.87],
          [0.86, 0.93],
          [1, 1.31],
          [0.9, 1.84],
          [0.62, 2],
          [0, 1.89],
        ],
        [
          [0.8, 2],
          [0.8, 0],
          [0, 1.33],
          [1, 1.33],
        ],
        [
          [1, 0],
          [0, 0],
          [0, 0.9],
          [0.7, 0.9],
          [1, 1.14],
          [1, 1.73],
          [0.61, 2],
          [0, 1.89],
        ],
        [
          [0.93, 0],
          [0.47, 0.08],
          [0, 0.74],
          [0, 1.65],
          [0.3, 2],
          [0.71, 1.98],
          [1, 1.67],
          [1, 1.16],
          [0.63, 0.91],
          [0, 1.1],
        ],
        [
          [0, 0],
          [1, 0],
          [0.23, 2],
        ],
        [
          [0.43, 1],
          [0, 0.7],
          [0, 0.2],
          [0.3, 0],
          [0.71, 0],
          [1, 0.2],
          [1, 0.7],
          [0.5, 1],
          [0, 1.3],
          [0, 1.77],
          [0.3, 2],
          [0.7, 2],
          [1, 1.77],
          [1, 1.3],
          [0.43, 1],
        ],
        [
          [0, 2],
          [0.53, 1.87],
          [1, 1.29],
          [1, 0.35],
          [0.73, 0],
          [0.3, 0],
          [0, 0.32],
          [0, 0.83],
          [0.31, 1.1],
          [1, 0.89],
        ],
      ];
      for (let j = 0; j < n.length; j++) {
        let path = digits[+n[j]] || digits[0],
          w = n.length > 1 ? 0.067 : 0.103;
        let pts = path.map(([u, v]) =>
          padPt(
            -0.225 + s * ((u - 0.5) * w + (j - (n.length - 1) * 0.5) * 0.104),
            1.13 + v * 0.268,
            s,
            0.011,
          ),
        );
        for (let i = 1; i < pts.length; i++) stick(pts[i - 1], pts[i], 0.014, white, body);
        for (let p of pts) oval(p, 0.014, 0.014, 0.013, white, body, 0, 6, 4);
      }
      const a = padPt(0.28, 0, s);
      pipe(
        [
          a,
          padPt(0.28, 0.5, s),
          padPt(0.28, 0.95, s),
          padPt(0.28, 1.42, s),
          padPt(0.28, 1.87, s),
          [0.28, 0.966, 0.261 * s],
          [0.28, 0.874, 0.15 * s],
          [0.28, 0.842, 0],
        ],
        0.036,
        leather,
        body,
        8,
      );
      oval([0.104, 1.437, 0.281 * s], 0.233, 0.083, 0.043, leather, body, -0.64);
      oval([0.133, 1.455, 0.308 * s], 0.189, 0.071, 0.031, edge, body, -0.64);
      let hip = point(seat[0], seat[1], s * 0.092),
        knee = point(0.25, 1.526, s * 0.302),
        ankle = point(-0.034, 1.216, s * 0.354);
      let thigh = bone(),
        shin = bone(),
        arm = bone(),
        forearm = bone(),
        rein1 = bone(),
        rein2 = bone();
      let top = [hip[0], hip[1], s * 0.086];
      let thighRows = [
        [...top, 0.118, 0.143, pants, joint(jockey, thigh, 0.38)],
        [...between(hip, knee, 0.078), 0.123, 0.134, pants, joint(jockey, thigh, 0.66)],
        [...between(hip, knee, 0.18), 0.121, 0.113, pants, thigh],
        [...between(hip, knee, 0.34), 0.11, 0.099, pants, thigh],
        [...between(hip, knee, 0.56), 0.097, 0.089, pants, thigh],
        [...between(hip, knee, 0.82), 0.075, 0.068, seam, thigh],
        [...knee, 0.056, 0.059, pants, joint(thigh, shin, 0.53)],
      ];
      breeches[s > 0 ? 1 : 0] = s < 0 ? thighRows.reverse() : thighRows;
      oval(knee, 0.071, 0.061, 0.061, pants, thigh, -0.6);
      pipe(
        [knee, between(knee, ankle, 0.27), between(knee, ankle, 0.44)],
        [0.06, 0.07, 0.048],
        pants,
        shin,
        10,
      );
      pipe(
        [between(knee, ankle, 0.19), between(knee, ankle, 0.32), between(knee, ankle, 0.67), ankle],
        [0.073, 0.071, 0.053, 0.044],
        boot,
        shin,
        10,
      );
      stick(between(knee, ankle, 0.16), between(knee, ankle, 0.26), 0.075, edge, shin, 10);
      oval([0.015, 1.19, s * 0.358], 0.126, 0.046, 0.049, boot, body, 0.093);
      oval([0.082, 1.203, s * 0.358], 0.068, 0.033, 0.046, boot, body, 0.075);
      pipe(
        [
          [0.03, 1.568, s * 0.22],
          [0.052, 1.42, s * 0.348],
          [0.075, 1.258, s * 0.365],
        ],
        0.011,
        leather,
        body,
      );
      pipe(
        [
          [0.078, 1.154, s * 0.351],
          [0.076, 1.154, s * 0.416],
          [0.075, 1.241, s * 0.399],
          [0.074, 1.26, s * 0.368],
          [0.075, 1.228, s * 0.333],
          [0.075, 1.154, s * 0.326],
        ],
        0.006,
        brass,
        body,
      );
      let sh = point(shoulder[0], shoulder[1], s * 0.158),
        el = point(0.243, 1.733, s * 0.25),
        hand = point(0.526, 1.742, s * 0.174),
        bit = point(1.35, 1.587, s * 0.102),
        bend = point(0.917, 1.61, s * 0.212);
      const A = (t) => joint(jockey, arm, t),
        B = (t) => joint(arm, forearm, t);
      loft(
        [
          [...sh, 0.063, 0.062, silk, A(0.4)],
          [...between(sh, el, 0.24), 0.08, 0.076, silk, A(0.83)],
          [...between(sh, el, 0.38), 0.074, 0.074, silk],
          [...between(sh, el, 0.39), 0.074, 0.074, accent],
          [...between(sh, el, 0.57), 0.066, 0.068, accent],
          [...between(sh, el, 0.58), 0.066, 0.068, silk],
          [...between(sh, el, 0.73), 0.065, 0.062, silk],
          [...between(sh, el, 0.74), 0.064, 0.062, accent],
          [...between(sh, el, 0.85), 0.065, 0.061, accent],
          [...between(sh, el, 0.86), 0.063, 0.06, silk],
          [...el, 0.053, 0.054, silk, B(0.44)],
        ],
        silk,
        arm,
        10,
      );
      oval(sh, 0.086, 0.079, 0.073, silk, jockey, 0.45);
      oval(el, 0.055, 0.059, 0.057, silk, arm);
      pipe(
        [el, between(el, hand, 0.28), between(el, hand, 0.63), between(el, hand, 0.88)],
        [0.057, 0.062, 0.049, 0.039],
        silk,
        forearm,
        10,
      );
      stick(between(el, hand, 0.73), between(el, hand, 0.9), 0.046, accent, forearm, 9);
      oval(hand, 0.064, 0.046, 0.047, glove, forearm, -0.18);
      oval(
        [hand[0] + 0.029, hand[1] + 0.009, hand[2] + s * 0.024],
        0.04,
        0.028,
        0.027,
        boot,
        forearm,
        -0.72,
      );
      stick(hand, bend, 0.009, leather, rein1);
      stick(bend, bit, 0.009, leather, rein2);
      links.push({
        s,
        hip,
        knee,
        ankle,
        thigh,
        shin,
        sh,
        el,
        hand,
        bit,
        bend,
        arm,
        forearm,
        rein1,
        rein2,
      });
    }
    oval([0.024, 1.588, 0], 0.314, 0.054, 0.228, leather, body, 0.03);
    oval([-0.198, 1.622, 0], 0.108, 0.046, 0.174, edge, body, -0.18);
    loft(
      [
        ...breeches[0],
        [-0.082, 1.819, -0.044, 0.115, 0.147, pants, jockey],
        [-0.082, 1.819, 0, 0.111, 0.139, pants, jockey],
        [-0.082, 1.819, 0.044, 0.115, 0.147, pants, jockey],
        ...breeches[1],
      ],
      pants,
      jockey,
      14,
      null,
      (c, i, h, l, p) => c.multiplyScalar(1 - 0.06 * max(0, h) - 0.056 * Math.exp(-((i - 8) ** 2))),
    );
    loft(
      [
        [-0.12, 1.855, 0, 0.104, 0.145, silk],
        [-0.087, 1.866, 0, 0.125, 0.156, silk],
        [-0.055, 1.875, 0, 0.124, 0.152, accent],
        [-0.039, 1.88, 0, 0.118, 0.15, accent],
        [0, 1.897, 0, 0.117, 0.14, silk],
      ],
      silk,
      jockey,
      15,
      [0.96, 0.27, 0],
    );
    loft(
      [
        [-0.116, 1.838, 0, 0.095, 0.137, pants],
        [-0.064, 1.854, 0, 0.109, 0.14, silk],
        [0.011, 1.899, 0, 0.114, 0.142, silk],
        [0.126, 1.943, 0, 0.113, 0.147, silk],
        [0.238, 1.967, 0, 0.126, 0.17, silk],
        [0.321, 1.979, 0, 0.13, 0.195, silk],
        [0.381, 1.977, 0, 0.118, 0.173, silk],
        [0.434, 1.982, 0, 0.074, 0.115, accent],
      ],
      silk,
      jockey,
      15,
      [0.97, 0.23, 0],
      (c, i, h, l, p) => c.multiplyScalar(0.9 + 0.16 * h + 0.117 * sin(i * 3.1 + l * 9)),
    );
    // Diamond on the back and contrast waistband

    for (const s of [-1, 1]) {
      const pts = [
        [0.042, 2.04, 0],
        [0.176, 2.071, s * 0.1],
        [0.326, 2.119, 0],
        [0.176, 2.096, 0],
      ];
      let a = pts.map((p) => vert(vec(p), color(accent), jockey));
      if (s === 1) quad(...a);
      else quad(...a.reverse());
    }
    stick([0.385, 1.982, 0], skull, 0.075, skin, jockey, 10);
    oval(skull, 0.113, 0.136, 0.101, skin, helmet, -0.26, 14, 8);
    oval([0.605, 2.024, 0], 0.071, 0.078, 0.081, skin, helmet, -0.31, 12);
    oval([0.664, 2.035, 0], 0.029, 0.023, 0.024, skin, helmet, -0.7);
    oval([0.494, 2.102, 0], 0.11, 0.109, 0.102, boot, helmet, -0.16, 12);
    for (let s of [-1, 1]) {
      oval([0.514, 2.054, s * 0.093], 0.023, 0.034, 0.015, skin, helmet);
      pipe(
        [
          [0.437, 2.151, 0],
          [0.473, 2.133, s * 0.095],
          [0.553, 2.103, s * 0.105],
          [0.618, 2.071, s * 0.085],
        ],
        0.016,
        boot,
        helmet,
      );
      pipe(
        [
          [0.503, 2.122, s * 0.099],
          [0.553, 2.013, s * 0.095],
          [0.597, 1.966, s * 0.062],
          [0.619, 1.954, 0],
        ],
        0.011,
        boot,
        helmet,
      );
      oval([0.619, 2.078, s * 0.061], 0.06, 0.042, 0.042, boot, helmet, -0.5);
      oval([0.628, 2.079, s * 0.065], 0.057, 0.035, 0.039, visor, helmet, -0.51);
      oval([0.649, 2.09, s * 0.081], 0.019, 0.006, 0.013, '#90ccdd', helmet, -0.38, 7);
    }
    loft(
      [
        [0.522, 2.105, 0, 0.122, 0.115, boot],
        [0.521, 2.122, 0, 0.134, 0.12, silk],
        [0.522, 2.171, 0, 0.135, 0.123, silk],
        [0.524, 2.214, 0, 0.114, 0.104, silk],
        [0.526, 2.25, 0, 0.078, 0.071, silk],
        [0.53, 2.267, 0, 0.024, 0.02, silk],
      ],
      silk,
      helmet,
      16,
      [0.28, 0.96, 0],
    );
    oval([0.651, 2.113, 0], 0.091, 0.012, 0.108, boot, helmet, -0.24, 12);
    pipe(
      [
        [0.382, 2.146, 0],
        [0.394, 2.199, 0],
        [0.432, 2.239, 0],
        [0.492, 2.263, 0],
        [0.545, 2.265, 0],
        [0.603, 2.237, 0],
        [0.651, 2.183, 0],
        [0.666, 2.112, 0],
      ],
      0.019,
      accent,
      helmet,
      8,
    );
    oval([0.526, 2.276, 0], 0.026, 0.017, 0.024, accent, helmet);
  }
  const g = new T.BufferGeometry();
  g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new T.Float32BufferAttribute(col, 3));
  g.setAttribute('skinIndex', new T.Uint16BufferAttribute(bi, 4));
  g.setAttribute('skinWeight', new T.Float32BufferAttribute(bw, 4));
  g.setIndex(idx);
  g.computeVertexNormals();
  const mat = new T.MeshStandardMaterial({
    vertexColors: true,
    map: furAtlas(),
    roughness: 0.506,
    metalness: 0.025,
  });
  const mesh = new T.SkinnedMesh(g, mat);
  mesh.name = 'Thoroughbred';
  mesh.castShadow = true;
  mesh.receiveShadow = false;
  mesh.boundingSphere = new T.Sphere(v(0, 1.1, 0), 2.57);
  mesh.add(...bones);
  mesh.bind(new T.Skeleton(bones));
  mesh.rotation.y = PI / 2;
  root.add(mesh);
  g.addEventListener('dispose', () => mesh.skeleton.dispose());
  let lastT = -1,
    cycle = 0;
  function update(t, speed = 0, effort = 0, phase = 0, attention = 0) {
    const a = clamp(speed / 7),
      f = clamp(speed / 20),
      power = clamp(effort);
    if (lastT < 0 || t < lastT) cycle = (t * (1.4 + min(22, speed) * 0.06)) % 1;
    else cycle = (cycle + (t - lastT) * (1.4 + min(22, speed) * 0.06)) % 1;
    lastT = t;
    let p = (cycle + phase + 1) % 1,
      u = p * TAU,
      walk = t + phase * 29;
    let idle = 1 - a,
      breath = sin(walk * 2.36),
      drop = pow(0.5 + 0.5 * sin(walk * 0.61 - 2.5), 8);
    const relax = sin(PI * min(1, attention / 1.75));
    drop = mix(drop, 1.9 + 0.3 * cos(attention * 12), relax);
    let bob = (-0.032 - 0.068 * cos(u - 0.85) - 0.039 * cos(2 * u - 1.8)) * a + 0.008 * idle * breath;
    let pitch = (0.076 * cos(u - 0.4) - 0.026 * sin(2 * u)) * a + 0.005 * idle * sin(walk * 2.12);
    let mb = move(0, bob, idle * 0.012 * sin(walk * 1.5)).multiply(pivot([0, 1.2, 0], rz(pitch)));
    set(body, mb);
    let mn = mb
      .clone()
      .multiply(
        pivot(
          [0.493, 1.452, 0],
          rz(
            a * (-0.24 - 0.15 * f - 0.045 * power + 0.12 * cos(u + 1.17)) +
              idle * (0.037 * sin(walk * 1.37) - 0.244 * drop),
          ),
        ),
      );
    set(neck, mn);
    let mh = mn
      .clone()
      .multiply(
        pivot(
          [1.056, 1.927, 0],
          rz(
            a * (0.432 + 0.099 * f - 0.065 * sin(u + 1.2)) +
              idle * (-0.033 * sin(walk * 1.4) + 0.048 * sin(walk * 0.93) + 0.087 * drop),
          ).multiply(
            new T.Matrix4().makeRotationY(
              idle * (0.162 * sin(walk * 0.81) + 0.07 * sin(walk * 1.67)) + 0.022 * a * sin(u),
            ),
          ),
        ),
      );
    set(head, mh);
    for (let i = 0; i < 2; i++) {
      let flick = pow(max(0, cos(walk * 1.4 + i * 2.4)), 36);
      set(
        ears[i],
        mh
          .clone()
          .multiply(
            pivot(
              [1.05, 2.044, 0],
              rz(0.48 * f + 0.12 * sin(walk * 2 + i * 2) + 0.62 * flick - 0.14 * idle),
            ),
          ),
      );
    }
    let blink = max(relax * 0.66, pow(max(0, sin(walk * 1.49 - 1.16)), 250));
    set(
      eyes,
      mh.clone().multiply(pivot([1.218, 1.89, 0], new T.Matrix4().makeScale(1, 1 - 0.97 * blink, 1))),
    );
    for (let i = 0; i < tail.length; i++) {
      let start = tailChain[i],
        t0 = i ? (i === 1 ? 0.19 : 0.1) : 0.56;
      let swing =
        idle *
        (0.12 * sin(walk * 2.72 - i * 0.62) +
          0.39 * pow(0.5 + 0.5 * sin(walk * 0.87), 4) * sin(walk * 4.3 - i * 0.55));
      let tr = rz(
        -a * (t0 + (0.08 + 0.04 * f) * sin(u - i * 0.77) + 0.064 * f) -
          idle * 0.061 * sin(walk * 2.38 - i * 0.7),
      );
      tr.multiply(new T.Matrix4().makeRotationX(swing * 0.41 + a * 0.092 * sin(walk * 6.7 - i * 0.67)));
      set(tail[i], (i ? tail[i - 1].matrix : mb).clone().multiply(pivot(start, tr)));
    }
    for (let leg of legs) {
      let { s, front, a: A, b, c, d, e, upper, middle, lower, pastern, foot } = leg;
      let q = (p + 1 - (front ? 0.31 : 0) - (s === 1 ? 0.115 : 0)) % 1;
      let [time, x, y, ang, ex, ey] = stride(front ? fore : hind, q);
      let B = offset([mix(b[0], ex, a), mix(b[1], ey, a), b[2]], mb);
      let E = [mix(e[0], x, a), mix(e[1], max(0.064, y), a), e[2] + s * 0.018 * a * sin(q * TAU)];
      let alpha = mix(atan2(e[0] - d[0], d[1] - e[1]), ang, a);
      let D = [E[0] - 0.145 * sin(alpha), E[1] + 0.145 * cos(alpha), E[2]];
      let C = ik(B, D, front ? 0.445 : 0.492, front ? 0.359 : 0.396, front ? 1 : -1);
      let h = offset(A, mb);
      if (front) h[0] += a * 0.47 * (ex - 0.5);
      else h[0] += a * 0.215 * (ex + 0.51);
      set(upper, segment(A, b, h, B));
      set(middle, segment(b, c, B, C));
      set(lower, segment(c, d, C, D));
      set(pastern, segment(d, e, D, E));
      let toe = min(1, (E[1] - 0.064) / 0.055) * min(0, alpha - 0.32) * 0.76;
      set(
        foot,
        move(...E)
          .multiply(rz(toe))
          .multiply(move(-e[0], -e[1], -e[2])),
      );
    }
    if (rider) {
      let mj = move(0.032 * a * cos(u), -0.69 * bob - 0.07 * f + 0.022 * a * sin(u), 0)
        .multiply(mb)
        .multiply(
          pivot(
            seat,
            rz(
              -0.17 * f -
                0.058 * power -
                0.74 * pitch +
                0.039 * a * sin(u + 0.3) +
                0.016 * idle * breath,
            ),
          ),
        );
      set(jockey, mj);
      set(helmet, mj.clone().multiply(pivot(skull, rz(0.13 * f + 0.045 * a * sin(u - 0.57)))));
      for (let link of links) {
        let { s, hip, knee, ankle, thigh, shin, sh, el, hand, bit, bend, arm, forearm, rein1, rein2 } =
          link;
        let H = offset(hip, mj),
          K = offset(knee, mb),
          A = offset(ankle, mb);
        set(thigh, segment(hip, knee, H, K));
        set(shin, segment(knee, ankle, K, A));
        let S = offset(sh, mj),
          D = offset(hand, mn),
          B = offset(bit, mh);
        D[0] += 0.041 * a + 0.024 * a * cos(u + 1.5);
        D[1] += 0.017 * a * sin(u);
        let E = ik(S, D, 0.27, 0.291, -1);
        E[2] = el[2];
        set(arm, segment(sh, el, S, E));
        set(forearm, segment(el, hand, E, D));
        let W = between(D, B, 0.49);
        W[1] -= 0.049 + 0.021 * sin(u) * a;
        W[2] = s * 0.203;
        set(rein1, segment(hand, bend, D, W));
        set(rein2, segment(bend, bit, W, B));
      }
    }
  }
  update(0);
  return { root, update };
}
