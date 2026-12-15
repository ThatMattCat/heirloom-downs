import * as T from 'three';

const PI = Math.PI,
  TAU = 2 * PI;
function random(seed) {
  let n = (seed | 0) + 192801;
  return function () {
    n = (n + 0x6d2b79f5) >>> 0;
    let z = Math.imul(n ^ (n >>> 15), n | 1);
    z ^= z + Math.imul(z ^ (z >>> 7), z | 61);
    return ((z ^ (z >>> 14)) >>> 0) / 4294967296;
  };
}
const color = (c) => new T.Color(c);
const vec = (x, y, z) => new T.Vector3(x, y, z);
const clamp = (x) => Math.min(1, Math.max(0, x));

function textures() {
  const R = random(71644),
    N = 512,
    n = N * N;
  function canvas(size) {
    const c = document.createElement('canvas');
    c.width = size;
    c.height = size;
    return c.getContext('2d');
  }
  function tex(c, srgb = true) {
    const t = new T.CanvasTexture(c.canvas);
    if (srgb) t.colorSpace = T.SRGBColorSpace;
    return t;
  }
  function repeat(t) {
    t.wrapS = t.wrapT = T.RepeatWrapping;
    return t;
  }
  // A periodic density volume projected onto the cloud ceiling.
  const noise = new Float32Array(n);
  let amp = 0.47;
  for (let d = 6; d <= 384; d *= 2) {
    const lattice = Float32Array.from({ length: d * d }, R);
    for (let y = 0, k = 0; y < N; y++) {
      let fy = (y * d) / N,
        iy = fy | 0;
      fy -= iy;
      fy *= fy * (3 - 2 * fy);
      const a = iy * d,
        b = ((iy + 1) % d) * d;
      for (let x = 0; x < N; x++, k++) {
        let fx = (x * d) / N,
          ix = fx | 0,
          bx = (ix + 1) % d;
        fx -= ix;
        fx *= fx * (3 - 2 * fx);
        const v1 = lattice[a + ix],
          v2 = lattice[b + ix];
        noise[k] +=
          amp *
          ((v1 + (lattice[a + bx] - v1) * fx) * (1 - fy) + (v2 + (lattice[b + bx] - v2) * fx) * fy);
      }
    }
    amp *= 0.58;
  }
  const c = canvas(N),
    p = c.createImageData(N, N),
    g = canvas(N),
    q = g.createImageData(N, N);
  for (let i = 0; i < n; i++) {
    let v = noise[i];
    p.data[i * 4] = 255 * v;
    p.data[i * 4 + 1] = 255 * noise[(i + 93661) % n];
    p.data[i * 4 + 2] = 255 * noise[(3 * i + 1897) % n];
    p.data[i * 4 + 3] = 255;
    let f = 0.57 + 0.48 * v + 0.39 * (R() - 0.5) + 0.2 * noise[(i + 41872) % n];
    q.data[i * 4] = 149 * f;
    q.data[i * 4 + 1] = 166 * f;
    q.data[i * 4 + 2] = 78 * f;
    q.data[i * 4 + 3] = 255;
  }
  c.putImageData(p, 0, 0);
  g.putImageData(q, 0, 0);
  for (let i = 0; i < 60000; i++) {
    let x = R() * N,
      y = R() * N,
      w = R() * 2 - 1,
      h = R() * 6;
    g.fillStyle = R() > 0.53 ? 'rgba(47,70,20,.35)' : 'rgba(231,231,137,.33)';
    g.beginPath();
    g.moveTo(x, y);
    g.lineTo(x + w, y - h);
    g.lineTo(x + 0.85, y + 0.6);
    g.fill();
  }
  const ground = repeat(tex(g));
  ground.anisotropy = 4;
  const density = repeat(tex(c, false));

  // Four irregular, layered canopy silhouettes. Leaves catch the sun along the top of each clump.
  const a = canvas(512);
  for (let layer = 0; layer < 4; layer++) {
    a.save();
    a.translate(128 + (layer % 2) * 256, 128 + (layer >> 1) * 256);
    const clumps = [];
    for (let i = 0; i < 180; i++) {
      let angle = R() * TAU,
        radius = Math.sqrt(R()) * 94;
      let x = radius * Math.cos(angle),
        y = radius * Math.sin(angle);
      let l = R(),
        diam = 10 + R() * 19;
      clumps.push({ x, y, l, diam });
    }
    clumps.sort((a, b) => b.y - a.y);
    for (let i = 0; i < clumps.length; i++) {
      let { x, y, l, diam } = clumps[i];
      let value = Math.floor(115 - 0.53 * y + 65 * l);
      a.fillStyle = 'rgb(' + value + ',' + value + ',' + value + ')';
      a.beginPath();
      a.ellipse(x, y, diam * 0.64, diam * 0.55, 0, 0, TAU);
      a.fill();
      for (let j = 0; j < 70; j++) {
        let ang = TAU * R(),
          rad = Math.sqrt(R()) * diam;
        let xx = x + Math.cos(ang) * rad,
          yy = y + Math.sin(ang) * rad;
        let v = value + Math.floor((R() - 0.5) * 59 - (yy - y) * 1.8);
        a.fillStyle = 'rgb(' + v + ',' + v + ',' + v + ')';
        a.beginPath();
        a.ellipse(xx, yy, 1.2 + R() * 2, 1 + R() * 1.4, ang, 0, TAU);
        a.fill();
      }
    }
    a.restore();
  }
  const canopy = tex(a);
  const shadowCanvas = canvas(128),
    r = shadowCanvas.createRadialGradient(64, 64, 0, 64, 64, 64);
  r.addColorStop(0, 'rgba(24,31,13,.85)');
  r.addColorStop(0.6, 'rgba(42,46,11,.55)');
  r.addColorStop(1, 'rgba(28,41,20,0)');
  shadowCanvas.fillStyle = r;
  shadowCanvas.fillRect(0, 0, 128, 128);
  const shadow = tex(shadowCanvas);
  return { density, ground, canopy, shadow };
}

function skyDome(scene, maps, params, sunPosition, seed) {
  const u = {
    horizon: { value: params.fog.clone() },
    zenith: { value: color(params.zenith) },
    sun: { value: sunPosition },
    cloud: { value: maps.density },
    cloudTop: { value: color(params.cloudTop) },
    cloudBase: { value: color(params.cloudBase) },
    sunlight: { value: color(params.sun) },
    warmth: { value: params.warmth },
    wind: { value: (seed * 0.2683) % 1 },
  };
  const sky = new T.Mesh(
    new T.SphereGeometry(900, 32, 20),
    new T.ShaderMaterial({
      uniforms: u,
      side: T.BackSide,
      depthWrite: false,
      vertexShader: `
        varying vec3 vRay;
        void main(){
          vRay=position;
          gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
        }
      `,
      fragmentShader: `
        uniform vec3 horizon, zenith, sun, cloudTop, cloudBase, sunlight;
        uniform float wind, warmth;
        uniform sampler2D cloud;
        varying vec3 vRay;
        void main(){
          vec3 d=normalize(vRay);
          float h=max(0.,d.y);
          float ds=max(dot(sun,d),0.);
          float forward=pow(ds,6.);
          float y=pow(h,0.63);
          vec3 air=mix(horizon,zenith,1.-exp(-y*3.95));
          air+=sunlight*(.085+.26*warmth)*forward;
          air+=sunlight*(.25+.21*warmth)*pow(ds,27.);
          vec2 uv=.134*d.xz/(h+.227)+vec2(wind,.22);
          vec3 ripple=texture2D(cloud,uv*4.72).rgb;
          vec2 p=uv+.047*(ripple.rg-.5);
          vec3 n=texture2D(cloud,p).rgb;
          float density=n.r+.26*(ripple.g-.5)+.095*(ripple.b-.5);
          float thickness=smoothstep(.54,.71,density);
          float alpha=smoothstep(.487,.581,density);
          float lightness=texture2D(cloud,p+.045*sun.xz-.022*d.xz).r;
          float shadow=smoothstep(.52,.82,.65*lightness+.35*density);
          float brightness=clamp(1.07-shadow*1.04 + .1*(n.b-.5)-.21*thickness,0.,1.);
          vec3 vapour=mix(cloudBase,cloudTop,brightness);
          float rim=pow(1.-thickness,3.);
          vapour+=sunlight*rim*(.21+forward*.45);
          float lowerHaze=smoothstep(.008,.15,h);
          vec3 col=mix(air,vapour,alpha*lowerHaze*.94);
          col+=sunlight*(.65*pow(ds,128.)+1.05*pow(ds,710.)+2.*smoothstep(.99960,.99967,ds));
          col+=sunlight*(.004+.017*warmth)*pow(max(0.,1.-h),5.);
          gl_FragColor=vec4(col,1.);
          #include <colorspace_fragment>
        }
      `,
    }),
  );
  sky.name = 'Moving cloudscape';
  sky.renderOrder = 88;
  sky.frustumCulled = false;
  scene.add(sky);
  return (t, cam) => {
    sky.position.copy(cam.position);
    u.wind.value = ((seed * 0.2683) % 1) + t * 0.00042;
  };
}

function batch(scene, position, colors, indices, material, uv = null, normals = false) {
  let geom = new T.BufferGeometry();
  geom.setAttribute('position', new T.Float32BufferAttribute(position, 3));
  if (colors) geom.setAttribute('color', new T.Float32BufferAttribute(colors, 3));
  if (uv) geom.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
  if (indices) geom.setIndex(indices);
  if (normals) geom.computeVertexNormals();
  const mesh = new T.Mesh(geom, material);
  scene.add(mesh);
  return mesh;
}

function field(scene, stable, maps) {
  const surface = new T.PlaneGeometry(2000, 2000).rotateX(-PI / 2);
  maps.ground.repeat.set(480, 480);
  const material = new T.MeshLambertMaterial({ map: maps.ground, color: stable ? 0xf3f5f6 : 0xd8ebd6 });
  material.onBeforeCompile = (shader) => {
    shader.uniforms.paintField = { value: maps.density };
    shader.fragmentShader =
      'uniform sampler2D paintField;\n' +
      shader.fragmentShader.replace(
        '#include <map_fragment>',
        `
    #include <map_fragment>
    vec3 fieldNoise = texture2D(paintField,vMapUv*.092).rgb;
    float turfDetail=texture2D(paintField,vMapUv*.86).g;
    float tint=smoothstep(.38,.75,fieldNoise.g);
    diffuseColor.rgb*=mix(vec3(.57,.81,.8),vec3(1.19,1.,.93),tint);
    diffuseColor.rgb*=.65+.36*fieldNoise.r+.35*turfDetail;`,
      );
  };
  const m = new T.Mesh(surface, material);
  m.position.y = -0.035;
  m.receiveShadow = true;
  m.name = 'Grazing meadow';
  scene.add(m);
}

function hills(scene, stable, R, light, maps, venue) {
  const p = [],
    cols = [],
    idx = [],
    uv = [];
  const palette = [0x788947, 0x557337, 0x486647, 0x859047, 0x92a555, 0x779449, 0x578144, 0x9f9e57];
  for (let l = 0; l < 3; l++) {
    let radius = stable ? [127, 198, 319][l] : [270, 359, 511][l];
    let height = stable ? [11.5, 23, 48][l] : [26, 43, 79][l];
    if (venue === 82) height *= 1.38;
    if (venue === 789) height *= 0.88;
    const offset = R() * TAU;
    let samples = 314,
      rows = l === 0 ? 9 : 5;
    const shape = (x) => (stable ? x : Math.sign(x) * Math.pow(Math.abs(x), 0.73));
    for (let k = 0; k <= samples; k++) {
      let a = (TAU * k) / samples;
      let xx = shape(Math.cos(a)),
        zz = shape(Math.sin(a));
      let v =
        0.21 * Math.cos(a * 5 + offset) +
        0.151 * Math.sin(a * 11 + offset * 6) +
        0.043 * Math.cos(26 * a) +
        0.018 * Math.sin(a * 55) +
        0.01 * Math.sin(a * 97);
      const fieldIndex = (Math.floor(k / 5) + l * 2) % 8;
      for (let row = 0; row <= rows; row++) {
        let b = row / rows;
        let rad = radius * (0.84 + b * 0.39);
        let slope = 0.43 * Math.sin(a * 5 + b * 5) + 0.51 * Math.sin(a * 11 + b * 6) + 0.5;
        let h =
          height * (-0.15 + Math.sin(b * PI * 0.59) * (0.88 + v + 0.093 * Math.sin(a * 9 + b * 5)));
        let baseIndex = p.length / 3;
        p.push(xx * rad, h, zz * (rad + (stable ? 0 : 141)));
        uv.push((23 * k) / samples, 1.6 * b + 0.16 * Math.sin(a * 11));
        let pigment = color(palette[(fieldIndex + Math.floor(row / 3)) % 8]).lerp(
          color(0x637c4d),
          0.45 + l * 0.21,
        );
        pigment.multiplyScalar(0.75 + slope * 0.32 + (R() - 0.5) * 0.12);
        pigment.lerp(color(light === 'sunset' ? 0x7c6873 : 0x496c78), l * 0.37);
        if (venue === 82) pigment.lerp(color(l === 0 ? 0x92633c : 0xa76449), 0.54);
        pigment.toArray(cols, cols.length);
        let j = baseIndex;
        if (k > 0 && row > 0) idx.push(j, j - 1, j - rows - 1, j - 1, j - rows - 2, j - rows - 1);
      }
    }
  }
  const mat = new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide, map: maps.density });
  mat.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <map_fragment>',
      `
      vec3 patches=texture2D(map,vMapUv).rgb;
      float meadow=smoothstep(.4,.5,patches.r);
      float copse=smoothstep(.5,.63,patches.g);
      vec3 harvest=mix(vec3(.87,.94,.85),vec3(1.26,1.13,.95),meadow);
      diffuseColor.rgb*=harvest*(1.-.23*copse+.18*(patches.b-.5));
    `,
    );
  };
  batch(scene, p, cols, idx, mat, uv).name = 'Layered downs';
}

function woodland(scene, stable, R, maps, params, sun) {
  const wood = [],
    wc = [],
    wi = [],
    barkUV = [],
    leaf = [],
    lc = [],
    lu = [],
    li = [],
    sizeOffset = [];
  const soil = [],
    au = [],
    ai = [];
  const hues =
    params.venue === 82
      ? [
          0xcb6d26, 0xc79b44, 0xdd992e, 0x779030, 0xbd5841, 0xc58335, 0xac4337, 0xad7238, 0x6d7043,
          0x8d903b, 0x7d8538,
        ]
      : params.venue === 789
        ? [
            0x90a84a, 0x73a94a, 0xc1b05b, 0xffb3b2, 0x529439, 0x78a255, 0xf9dfd0, 0x6ca248, 0x569046,
            0x949342, 0x8ea056,
          ]
        : [
            0x89a43f, 0x78953d, 0x718d3b, 0x839943, 0x67933d, 0x4f7f34, 0x47834b, 0x82a94f, 0x678838,
            0x628740, 0x597c3e,
          ];
  function log(x0, y0, z0, r0, x1, y1, z1, r1, scale) {
    const segments = 5;
    let pigment = color(0x534029).multiplyScalar(scale),
      j = wood.length / 3;
    for (let i = 0; i < segments; i++) {
      let a = (i / segments) * TAU,
        dx = Math.sin(a),
        dz = Math.cos(a);
      let c = pigment.clone().multiplyScalar(1 + (dx * sun.x + dz * sun.z) * 0.62 + R() * 0.18);
      barkUV.push((2 * i) / segments, y0 * 0.184, (2 * i) / segments, y1 * 0.184);
      wood.push(x0 + r0 * dx, y0, z0 + r0 * dz, x1 + r1 * dx, y1, z1 + r1 * dz);
      c.toArray(wc, wc.length);
      c.multiplyScalar(0.82).toArray(wc, wc.length);
      let k = j + i * 2,
        n = j + 2 * ((i + 1) % segments);
      wi.push(k, n, k + 1, n, n + 1, k + 1);
    }
  }
  function tuft(x, y, z, w, h, c) {
    const u = R() > 0.5 ? 0.5 : 0,
      v = R() > 0.5 ? 0.5 : 0;
    const l = R() > 0.5 ? u : u + 0.5,
      r = 2 * u + 0.5 - l;
    const j = leaf.length / 3;
    leaf.push(x, y, z, x, y, z, x, y, z, x, y, z);
    sizeOffset.push(-w, -h, w, -h, w, h, -w, h);
    lu.push(l, v, r, v, r, v + 0.5, l, v + 0.5);
    li.push(j, j + 1, j + 2, j + 2, j + 3, j);
    c.multiplyScalar(0.58).toArray(lc, lc.length);
    c.toArray(lc, lc.length);
    c.multiplyScalar(2.15).toArray(lc, lc.length);
    c.toArray(lc, lc.length);
  }
  function tree(x, z, H, poplar = false, hero = false, pigment) {
    if (params.estate && z > -65 && z < -17) {
      // Keep trunks off the training straight and both of its bends.
      const radius = Math.hypot(Math.max(0, Math.abs(x) - 45), Math.max(0, z + 41));
      if (Math.abs(radius - 19) < 4.7) return;
    }
    if (stable && !hero && x > 0) {
      const angle = Math.atan2(z + 1.8, x + 4.3);
      const open = clamp((Math.abs(angle - 0.108) - 0.084) * 7);
      H *= 0.31 + 0.69 * open;
    }
    const spread = H * (poplar ? 0.098 + R() * 0.03 : 0.27 + R() * 0.12);
    const x0 = x + (R() - 0.5) * H * 0.054,
      z0 = z + (R() - 0.5) * H * 0.054;
    const y0 = H * (poplar ? 0.39 : 0.24 + R() * 0.08),
      rootRadius = H * (poplar ? 0.012 : 0.021);
    const c = color(pigment ?? hues[Math.floor(R() * hues.length)]).multiplyScalar(0.91 + R() * 0.41);
    c.multiply(params.vegetation);
    const size = Math.max(spread, H * 0.31) * 1.77;
    const j = soil.length / 3,
      X = x - H * sun.x * 0.37,
      Z = z - H * sun.z * 0.37;
    soil.push(
      X - size,
      -0.025,
      Z - size,
      X - size,
      -0.025,
      Z + size,
      X + size,
      -0.025,
      Z + size,
      X + size,
      -0.025,
      Z - size,
    );
    au.push(0, 0, 0, 1, 1, 1, 1, 0);
    ai.push(j, j + 1, j + 2, j + 2, j + 3, j);
    const trunk = 0.89 + R() * 0.29;
    if (hero) {
      const xh = x + (x0 - x) * 0.8,
        zh = z + (z0 - z) * 0.39;
      log(x, -0.1, z, rootRadius * 1.68, xh, y0 * 0.41, zh, rootRadius * 1.03, trunk);
      log(xh, y0 * 0.41, zh, rootRadius * 1.07, x0, y0, z0, rootRadius * 0.77, trunk * 0.84);
      for (let i = 0; i < 4; i++) {
        const a = (PI / 2) * i + R() * 0.82,
          dx = Math.sin(a) * rootRadius,
          dz = Math.cos(a) * rootRadius;
        log(
          x + dx * 1.7,
          -0.13,
          z + dz * 1.7,
          rootRadius * 0.75,
          x + dx * 0.8,
          y0 * 0.33,
          z + dz * 0.8,
          rootRadius * 0.39,
          0.97,
        );
      }
    } else log(x, -0.1, z, rootRadius * 1.32, x0, y0, z0, rootRadius * 0.76, trunk);
    const count = hero ? 30 : poplar ? 9 : 10 + Math.floor(R() * 4);
    let start = R() * TAU;
    const bendX = x0 + (R() - 0.5) * 0.089 * H,
      bendZ = z0 + (R() - 0.5) * 0.076 * H;
    log(x0, y0, z0, rootRadius * 0.81, bendX, H * 0.63, bendZ, rootRadius * 0.43, 0.87);
    for (let k = 0; k < count; k++) {
      const b = k / (count - 1),
        a = start + 2.39996 * k;
      const rx = Math.cos(a),
        rz = Math.sin(a);
      const s = poplar ? 1 - b * 0.63 : Math.sqrt(1 - b * b);
      const d = spread * s * (poplar ? 0.52 : 0.715) * (0.67 + R() * 0.46);
      const u = x0 + rx * d,
        w = z0 + rz * d;
      const v = H * ((poplar ? 0.34 + b * 0.63 : 0.48 + 0.389 * b) + (R() - 0.5) * 0.152);
      if (!poplar && k < (hero ? 7 : 4)) {
        const anchor = 0.04 + 0.18 * R();
        const ax = x0 + (bendX - x0) * anchor,
          az = z0 + (bendZ - z0) * anchor,
          ay = y0 + (H * 0.63 - y0) * anchor;
        const bx = ax + rx * d * (0.31 + 0.31 * R()),
          bz = az + rz * d * (0.31 + 0.31 * R());
        const by = ay + (v - ay) * (0.42 + 0.25 * R());
        if (hero) {
          log(ax, ay, az, rootRadius * 0.53, bx, by, bz, rootRadius * 0.36, 0.8);
          log(bx, by, bz, rootRadius * 0.36, u, v, w, 0.018, 0.96);
          log(bx, by, bz, rootRadius * 0.22, bx - 0.12 * H * rz, v, bz + 0.12 * H * rx, 0.009, 0.91);
        } else log(ax, ay, az, rootRadius * 0.48, u, v, w, 0.04, 0.87);
      }
      const scale = hero ? 0.71 + R() * 0.35 : 0.88 + R() * 0.23;
      const rad = spread * scale * (poplar ? 0.73 * s + 0.29 : 0.61 + R() * 0.16);
      let h = poplar ? H * (0.18 - 0.081 * b) : rad * 0.78;
      const facing = rx * sun.x + rz * sun.z;
      const tint = c.clone().multiplyScalar((0.77 + 0.5 * b + 0.4 * facing + 0.24 * R()) * 1.16);
      tuft(u, v, w, rad, h, tint);
    }
  }
  if (stable) {
    if (params.estate) {
      const crown = [0xffafbd, 0x749632, 0xe87a29, 0xb2c6bd][params.season];
      for (const s of [-1, 1]) {
        tree(s * 10.7, -5.5, 6.6, false, true, crown);
        tree(s * 13.2, -16, 10, false, true);
        for (let i = 0; i < 4; i++) {
          tree(s * (7.7 + 1.52 * i), -15.9, 9 + R() * 3.4, true, true);
          tree(s * 23.7, -1 + 5.2 * i, 7 + R() * 4.5, false, true);
          tree(s * 18, 22 + 5 * i, 6 + R() * 2, false, true, i % 2 ? crown : undefined);
        }
        for (let i = 0; i < 8; i++)
          tree(s * (1 + 5.6 * i), -30 - R() * 4, 6 + R() * 7, false, true);
      }
    } else {
      tree(12.5, -5.3, 9, false, true);
      tree(10.1, -8.65, 6.75, false, true);
      tree(22, 9, 11, false, true);
    }
    for (let i = 0; i < 83; i++) {
      let a = R() * TAU,
        r = 33 + R() * 66;
      if (a < 1.1 || a > 5.77) r = 60 + R() * 36;
      tree(r * Math.cos(a), r * Math.sin(a), 5 + R() * 7.5);
    }
    for (let i = 0; i < 4; i++) {
      let a = TAU * R(),
        d = 61 + R() * 21;
      for (let b = 0; b < 5; b++)
        tree(d * Math.cos(a + b * 0.085), d * Math.sin(a + b * 0.085), 12 + R() * 4, true);
    }
  } else {
    for (let i = 0; i < 330; i++) {
      let a = TAU * R(),
        r = 123 + R() * 83;
      let x = Math.cos(a) * r,
        z = Math.sin(a) * r;
      if (Math.abs(x) > r * 0.63 && R() > 0.18) z = R() * 300 - 150;
      else z += Math.sign(z) * 150;
      if (x > 0 && z >= -187 && z <= 169) x = Math.max(x, 171 + R() * 43);
      if (Math.hypot(x, Math.max(0, Math.abs(z) - 150)) > 121) tree(x, z, 7 + R() * 14);
    }
    for (let i = 0; i < 43; i++) {
      tree(-129 - R() * 1.55, -147 + i * 7, 12 + R() * 5, true);
    }
    for (let i = 0; i < 5; i++) {
      let a = R() * TAU,
        r = 142 + R() * 20;
      for (let k = 0; k < 7; k++) {
        let b = a + 0.036 * k,
          z = Math.sin(b) * r + Math.sign(Math.sin(b)) * 150;
        if (Math.abs(z) > 187) tree(r * Math.cos(b), z, 14 + R() * 7, true);
      }
    }
  }
  // Distant coppices and hedgerow undergrowth, in broken arcs rather than a wall.
  const dense = stable ? 41 : 87;
  for (let k = 0; k < dense; k++) {
    const a = ((k + R() * 0.89) / dense) * TAU,
      small = R() < 0.29;
    let x, z, d;
    if (stable) {
      d = 44 + R() * 57;
      x = Math.cos(a) * d;
      z = Math.sin(a) * d;
    } else {
      d = 141 + R() * 66;
      if (a < 1.14) {
        x = 182 + R() * 27;
        z = R() * 305 - 150;
      } else if (a < 2.35) {
        x = -d;
        z = R() * 306 - 153;
      } else {
        const th = ((a - 2.35) / (TAU - 2.35)) * TAU;
        x = d * Math.cos(th);
        z = d * Math.sin(th) + Math.sign(Math.sin(th)) * 150;
        if (x > 90 && Math.abs(z) < 214) x = Math.max(185, x);
      }
    }
    let n = 4 + Math.floor(R() * 6),
      height = (stable ? 6 : 8) + R() * (stable ? 6 : 12);
    if (small) height *= 0.53;
    for (let i = 0; i < n; i++) {
      let xx = x + (R() - 0.5) * 21,
        zz = z + (R() - 0.5) * 21;
      if (!stable && xx > 95 && xx < 167 && zz >= -187 && zz <= 170) continue;
      tree(xx, zz, height * (0.69 + R() * 0.52));
      if (R() > 0.37) {
        const h = height * (0.11 + R() * 0.19);
        tuft(
          xx,
          h * 0.55,
          zz,
          h * 1.39,
          h,
          color(hues[Math.floor(hues.length * R())]).multiplyScalar(0.71 + R() * 0.23),
        );
      }
    }
  }
  batch(
    scene,
    soil,
    null,
    ai,
    new T.MeshBasicMaterial({ map: maps.shadow, transparent: true, depthWrite: false }),
    au,
  ).name = 'Canopy shade';
  const bark = new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide, map: maps.density });
  bark.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <map_fragment>',
      `
      vec2 trunkUV=vMapUv;
      trunkUV.x+=.086*texture2D(map,trunkUV.yx*.4).b;
      vec3 ridges=texture2D(map,trunkUV).rgb;
      float value=clamp(.14+.71*ridges.r+.55*ridges.g+.39*ridges.b,.46,1.39);
      diffuseColor.rgb*=value;
    `,
    );
  };
  batch(scene, wood, wc, wi, bark, barkUV).name = 'Timber';

  const m = new T.MeshBasicMaterial({ map: maps.canopy, vertexColors: true, alphaTest: 0.41 });
  const wind = { value: 0 };
  m.onBeforeCompile = (shader) => {
    shader.uniforms.leafWind = wind;
    shader.vertexShader =
      'attribute vec2 leafSize; uniform float leafWind;\n' +
      shader.vertexShader.replace(
        '#include <project_vertex>',
        `
        vec4 mvPosition = modelViewMatrix * vec4( transformed, 1.0 );
        mvPosition.xy+=leafSize;
        mvPosition.x+=.026*leafSize.y*sin(leafWind+position.x*1.02+position.y*.73+position.z);
        gl_Position=projectionMatrix * mvPosition;
      `,
      );
  };
  const foliage = batch(scene, leaf, lc, li, m, lu);
  foliage.name = 'Oak and poplar crowns';
  foliage.geometry.setAttribute('leafSize', new T.Float32BufferAttribute(sizeOffset, 2));
  return (t) => {
    wind.value = t * 1.5;
  };
}

function pasture(scene, R, estate) {
  const p = [],
    cols = [];
  const tint = [0x7d9b41, 0x829d36, 0x779039, 0xb8c456, 0xb6b444, 0x9fac4a];
  const flowerColors = [0xfdf6c8, 0xffbc35, 0xffd356, 0xfff7e0, 0xdbbfed, 0xf9fcde];
  for (let a = 0; a < 2180; a++) {
    const theta = R() * TAU,
      d = 2.8 + R() * R() * 18.1;
    const cx = d * Math.cos(theta),
      cz = d * Math.sin(theta);
    if (estate && (cz < 0 || Math.abs(cx) < 3.5 || Math.hypot(cx, cz - 1) < 5)) continue;
    const flower = R() < 0.084,
      patchHeight = 0.041 + Math.pow(R(), 1.65) * 0.087;
    const c = color(tint[Math.floor(R() * tint.length)]);
    const petal = color(flowerColors[Math.floor(R() * flowerColors.length)]);
    const tips = c.clone().multiplyScalar(1.37);
    c.multiplyScalar(0.37);
    for (let i = 0; i < 14; i++) {
      const x = cx + (R() - 0.5) * 0.49,
        z = cz + (R() - 0.5) * 0.49;
      const y0 = -0.038,
        h = patchHeight * (R() * 0.93 + 0.52);
      let angle = R() * TAU,
        xx = Math.cos(angle),
        zz = Math.sin(angle);
      let w = 0.003 + R() * 0.01,
        lean = R() * h * 0.81;
      let X = x - zz * lean,
        Y = y0 + h,
        Z = z + xx * lean;
      p.push(x - xx * w, y0, z - zz * w, x + xx * w, y0, z + zz * w, X, Y, Z);
      c.toArray(cols, cols.length);
      c.toArray(cols, cols.length);
      tips.toArray(cols, cols.length);
      if (flower && R() < 0.27 && h > 0.08) {
        let f = 0.016 + 0.014 * R();
        p.push(X + f, Y, Z + f, X - f, Y + 0.01, Z + f, X, Y + 0.019, Z - f);
        p.push(X - f, Y, Z, X + f, Y + 0.01, Z, X, Y + 0.014, Z + f);
        for (let j = 0; j < 6; j++) petal.toArray(cols, cols.length);
      }
    }
  }
  const mat = new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide });
  const u = { value: 0 };
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.grassWind = u;
    shader.vertexShader =
      'uniform float grassWind;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        `
      #include <begin_vertex>
      transformed.x+=max(0.,position.y+.03)*.20*sin(2.49*position.x+grassWind+1.47*position.z);
    `,
      );
  };
  batch(scene, p, cols, null, mat).name = 'Pasture and wildflowers';
  return (t) => {
    u.value = t * 1.56;
  };
}

function birds(scene, R) {
  const group = new T.Group(),
    p = [],
    birds = [];
  for (let i = 0; i < 11; i++) {
    const shift = R() * 3.2;
    const a = ((i % 2) - 0.5) * i * 1.82 + (R() - 0.5) * 2;
    let y = R() * 5 - 1,
      z = i * 0.8;
    birds.push({ a, y, z, shift, s: 0.63 + 0.43 * R() });
    for (let k = 0; k < 24; k++) p.push(0, 0, 0);
  }
  const geom = new T.BufferGeometry();
  const pos = new T.Float32BufferAttribute(p, 3);
  geom.setAttribute('position', pos);
  let m = new T.Mesh(geom, new T.MeshBasicMaterial({ color: 0x42433b, side: T.DoubleSide }));
  m.frustumCulled = false;
  group.add(m);
  scene.add(group);
  return (t, focus) => {
    let theta = t * 0.058 + 0.228;
    group.position.set(
      focus.x + Math.cos(theta) * 98,
      19 + 4 * Math.sin(t * 0.3),
      focus.z + Math.sin(theta) * 98,
    );
    group.rotation.y = -theta + PI * 0.45;
    let j = 0;
    for (const b of birds) {
      let x = b.a + Math.sin(t * 0.77 + b.shift) * 0.31,
        y = b.y + Math.sin(t * 0.36 + b.shift),
        z = b.z;
      let h = b.s * (0.24 + Math.cos(t * 7 + b.shift) * 0.32);
      for (let s of [-1, 1]) {
        const w = s * b.s,
          elbow = y + 0.145 * b.s + h * 0.55;
        pos.setXYZ(j++, x, y - 0.052, z - 0.29);
        pos.setXYZ(j++, x, y + 0.09, z + 0.18);
        pos.setXYZ(j++, x + w * 0.45, elbow + 0.084, z - 0.08);
        pos.setXYZ(j++, x, y - 0.052, z - 0.29);
        pos.setXYZ(j++, x + w * 0.45, elbow - 0.041, z + 0.15);
        pos.setXYZ(j++, x + w * 0.45, elbow + 0.084, z - 0.08);
        pos.setXYZ(j++, x + w * 0.45, elbow + 0.084, z - 0.08);
        pos.setXYZ(j++, x + w * 0.45, elbow - 0.041, z + 0.15);
        pos.setXYZ(j++, x + w, y + h - 0.04, z + 0.21);
        pos.setXYZ(j++, x, y - 0.043, z + 0.06);
        pos.setXYZ(j++, x + w * 0.108, y + 0.062, z + 0.28);
        pos.setXYZ(j++, x, y - 0.051, z + 0.49);
      }
    }
    pos.needsUpdate = true;
  };
}

const LIGHT = {
  golden: {
    fog: 0xfce7c9,
    zenith: 0x318fd2,
    sun: 0xffe2af,
    cloudTop: 0xfffaf0,
    cloudBase: 0xb4c9dc,
    warmth: 0.6,
    vegetation: 0xfff8e9,
    ambient: 0xe1efff,
    bounce: 0xffd3a5,
    key: 0xffe1af,
    ray: [-0.46, 0.67, -0.88],
    intensity: 2.79,
  },
  noon: {
    fog: 0xd4eeff,
    zenith: 0x338ac9,
    sun: 0xfff4dc,
    cloudTop: 0xffffff,
    cloudBase: 0xb4c1cf,
    warmth: 0,
    vegetation: 0xf2fff8,
    ambient: 0xc9e1ff,
    bounce: 0xffdcaa,
    key: 0xfff1d8,
    ray: [0.44, 0.94, -0.36],
    intensity: 2.44,
  },
  sunset: {
    fog: 0xffc69e,
    zenith: 0x6267ae,
    sun: 0xffae56,
    cloudTop: 0xffcf98,
    cloudBase: 0xb48098,
    warmth: 1,
    vegetation: 0xe4b2a6,
    ambient: 0xe4d5ff,
    bounce: 0xf8b578,
    key: 0xffbf82,
    ray: [-0.39, 0.34, 0.86],
    intensity: 2.68,
  },
};
export function createLand(scene, { mode = 'stable', seed = 4, light = 'golden', season = 0 } = {}) {
  const estate = mode === 'estate',
    stable = estate || mode === 'stable',
    R = random(seed);
  const params = { ...(LIGHT[light] || LIGHT.golden), estate, season };
  if (estate) {
    params.ray = light === 'noon' ? [0.62, 1, 0.33] : [-0.95, light === 'sunset' ? 0.44 : 0.74, 0.44];
  }
  params.fog = color(params.fog);
  params.vegetation = color(params.vegetation);
  params.venue = estate && season === 2 ? 82 : stable ? 0 : Number(seed);
  const maps = textures();
  const sunlight = vec(...params.ray).normalize();
  scene.fog = new T.FogExp2(params.fog, estate ? 0.007 : stable ? 0.0057 : 0.00269);
  scene.background = params.fog.clone();
  const sky = skyDome(scene, maps, params, sunlight, Number(seed) || 0);
  const hemi = new T.HemisphereLight(params.ambient, params.bounce, estate ? 1.24 : 1.38);
  const main = new T.DirectionalLight(params.key, params.intensity);
  const edge = new T.DirectionalLight(light === 'sunset' ? 0xffcfbe : 0xffe2a5, estate ? 1.12 : stable ? 2.29 : 1.36);
  edge.position.set(0.87, 0.27, estate ? -0.68 : 0.41);
  const fill = new T.DirectionalLight(0xd4edff, 0.38);
  fill.position.set(-0.76, 0.21, 0.62);
  main.castShadow = true;
  const width = estate ? 28 : stable ? 8.8 : 16;
  Object.assign(main.shadow.camera, {
    left: -width,
    right: width,
    top: width,
    bottom: -width,
    near: 1,
    far: 100,
  });
  main.shadow.camera.updateProjectionMatrix();
  const res = estate ? 2048 : 1536;
  main.shadow.mapSize.set(res, res);
  main.shadow.normalBias = estate ? 0.034 : stable ? 0.017 : 0.024;
  main.shadow.bias = -0.00016;
  main.shadow.radius = 2;
  main.position.copy(sunlight).multiplyScalar(48);
  scene.add(hemi, main, main.target, edge, fill);
  field(scene, stable, maps);
  hills(scene, stable, R, light, maps, params.venue);
  const sway = woodland(scene, stable, R, maps, params, sunlight);
  const grasses = stable ? pasture(scene, R, estate) : null;
  const flock = birds(scene, R);
  const right = vec(0, 1, 0).cross(sunlight).normalize(),
    up = sunlight.clone().cross(right);
  const step = (width * 2) / res;
  const snap = (n) => Math.round(n / step) * step;
  const origin = vec(0, 0, 0);
  return {
    update(t, camera, focus = origin) {
      if (camera.far < 1200) {
        camera.far = 1200;
        camera.updateProjectionMatrix();
      }
      sky(t, camera);
      let b = main.target.position;
      b.copy(focus);
      if (!stable) {
        const x = focus.dot(right),
          y = focus.dot(up);
        b.addScaledVector(right, snap(x) - x).addScaledVector(up, snap(y) - y);
      }
      main.position.copy(b).addScaledVector(sunlight, 48);
      sway(t);
      if (grasses) grasses(t);
      flock(t, focus);
    },
    sun: main,
    maps,
  };
}
