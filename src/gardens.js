import * as T from 'three';
import { designs, silks } from './career.js';
import { estateBatch } from './estate-batch.js';

const { sin, cos, PI } = Math;

function canvas(w, h) {
  const el = document.createElement('canvas');
  el.width = w;
  el.height = h;
  return el.getContext('2d');
}
function surface(scene, ctx, width, height, x, y, z, cloth = false) {
  const map = new T.CanvasTexture(ctx.canvas);
  map.colorSpace = T.SRGBColorSpace;
  map.anisotropy = 8;
  const plane = new T.Mesh(
    new T.PlaneGeometry(width, height, cloth ? 10 : 1, cloth ? 28 : 1),
    new T.MeshLambertMaterial({ map, alphaTest: 0.45, side: cloth ? T.DoubleSide : T.FrontSide }),
  );
  plane.position.set(x, y, z);
  plane.castShadow = cloth;
  plane.receiveShadow = true;
  scene.add(plane);
  return plane;
}

function driveway(scene, s, maps) {
  const c = canvas(2048, 2048);
  c.translate(1024, 1024);
  c.scale(32, 32);
  c.lineJoin = 'round';
  c.lineCap = 'round';
  // Draw the paths as a single inlaid surface to avoid seams at junctions.
  for (const [color, extra] of [['#796143', 0.35], ['#ead6ac', 0.29], ['#ae9067', 0.06], ['#d5b88f', 0]]) {
    c.strokeStyle = c.fillStyle = color;
    c.beginPath();
    c.moveTo(0, 34);
    c.lineTo(0, -7);
    c.lineWidth = 3.6 + extra;
    c.stroke();
    c.beginPath();
    c.moveTo(-8.7, -5.68);
    c.lineTo(8.7, -5.68);
    c.lineWidth = 2.65 + extra;
    c.stroke();
    for (const side of [-1, 1]) {
      c.beginPath();
      c.moveTo(1.8 * side, -1.5);
      c.bezierCurveTo(4 * side, -5.2, 11 * side, -4.8, 12.3 * side, -0.1);
      if (s.upgrades[side < 0 ? 2 : 1]) {
        c.moveTo(11 * side, -2.45);
        c.quadraticCurveTo(14 * side, -2, 16 * side, side === 1 ? -4.5 : -6);
      }
      c.lineWidth = 1.78 + extra;
      c.stroke();
    }
    c.beginPath();
    c.arc(0, 1, 4 + extra / 2, 0, 2 * PI);
    c.fill();
  }
  for (let i = 0; i < 5; i++) {
    const r = 2.34 + i * 0.33;
    c.beginPath();
    c.arc(0, 1, r, 0, 2 * PI);
    c.lineWidth = 0.32;
    c.strokeStyle = i === 4 ? '#967864' : '#c0a78a';
    c.stroke();
    c.setLineDash([2 * PI * r / (38 + i * 4) - 0.024, 0.024]);
    c.lineWidth = 0.29;
    c.strokeStyle = i === 4 ? '#b19576' : '#e0caaa';
    c.stroke();
    c.setLineDash([]);
  }
  const path = surface(scene, c, 64, 64, 0, -0.014, 0);
  path.rotation.x = -PI / 2;
  path.material.onBeforeCompile = (shader) => {
    shader.uniforms.gravel = { value: maps.density };
    shader.fragmentShader = 'uniform sampler2D gravel;\n' + shader.fragmentShader.replace(
      '#include <map_fragment>', `
      #include <map_fragment>
      vec3 grit = texture2D(gravel, vMapUv * 29.).rgb;
      float dirt = texture2D(gravel, vMapUv * 3.3).r;
      diffuseColor.rgb *= .29 + .53 * dirt + dot(grit, vec3(.23,.33,.32));`,
    );
  };
}

function banners(scene, s, batch) {
  const scheme = designs[s.book.style], [silk, accent] = scheme.kit || silks[s.silk];
  const [, , wood, brass] = scheme.colors;
  const { box, cyl, globe, set } = batch;
  const sign = canvas(1024, 220);
  sign.fillStyle = wood;
  sign.fillRect(0, 0, 1024, 220);
  sign.strokeStyle = sign.fillStyle = '#ffe5a0';
  sign.lineWidth = 7;
  sign.strokeRect(10, 10, 1004, 200);
  sign.font = '700 129px CG, Georgia, serif';
  sign.textAlign = 'center';
  sign.fillText(s.stable.toUpperCase(), 512, 155, 936);
  box(brass, 0, 3.77, -5.51, 2.96, 0.66, 0.16);
  surface(scene, sign, 2.93, 0.63, 0, 3.77, -5.42);

  const c = canvas(256, 512);
  c.beginPath();
  c.moveTo(0, 0);
  c.lineTo(256, 0);
  c.lineTo(256, 430);
  c.lineTo(128, 512);
  c.lineTo(0, 430);
  c.closePath();
  c.fillStyle = silk;
  c.fill();
  c.strokeStyle = c.fillStyle = accent;
  c.lineWidth = 25;
  c.stroke();
  c.lineWidth = 4;
  c.strokeRect(24, 30, 208, 380);
  c.font = '60px serif';
  c.textAlign = 'center';
  c.fillText('✦', 128, 136);
  // An open horseshoe, with nail holes and turned heels.
  c.lineWidth = 31;
  c.beginPath();
  c.arc(128, 233, 64, -0.93, PI + 0.93);
  c.stroke();
  c.fillRect(68, 159, 40, 19);
  c.fillRect(148, 159, 40, 19);
  c.fillText('✦', 128, 383);
  c.fillStyle = silk;
  for (let i = 0; i < 7; i++) {
    const a = -0.42 + i * 0.66;
    c.beginPath();
    c.arc(128 + 64 * cos(a), 233 + 64 * sin(a), 5, 0, PI * 2);
    c.fill();
  }
  const flags = [];
  for (const side of [-1, 1]) {
    const x = side * 4.25, z = -1.4;
    set(x, 0, z);
    cyl(wood, 0, 2.4, 0, 0.054, 4.8, 0.054);
    for (const y of [0.1, 0.72, 4.26, 4.68]) cyl(brass, 0, y, 0, 0.082, 0.11, 0.082);
    globe(brass, 0, 4.86, 0, 0.12, 0.17, 0.12);
    cyl(brass, 0, 4.46, 0, 0.043, 1.61, 0.043, 0, 0, PI / 2);
    for (const k of [-1, 1]) globe(brass, k * 0.81, 4.46, 0, 0.07, 0.07, 0.07);
    flags.push(surface(scene, c, 1.26, 2.52, x, 3.2, z + 0.1, true).geometry);
  }
  set(0, 0, 0);
  return (t) => {
    flags.forEach((g, j) => {
      const { position: p, uv } = g.attributes;
      for (let i = 0; i < p.count; i++) {
        const v = 1 - uv.getY(i), phase = v * 5 - t * 2 + j;
        p.setX(i, 1.26 * (uv.getX(i) - 0.5) + v * (0.19 + 0.12 * sin(phase)));
        p.setZ(i, v * (0.21 + 0.11 * cos(phase) + 0.085 * sin(uv.getX(i) * 10 + phase)));
      }
      p.needsUpdate = true;
      g.computeVertexNormals();
    });
  };
}

// A soft halo around each glazed lantern. Share the falloff map with drifting pollen.
function eveningLight(scene, rand, sunset) {
  const ctx = canvas(96, 96);
  const g = ctx.createRadialGradient(48, 48, 0, 48, 48, 48);
  g.addColorStop(0, '#fff');
  g.addColorStop(0.17, '#ffffff99');
  g.addColorStop(0.46, '#ffffff33');
  g.addColorStop(1, '#ffffff00');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 96, 96);
  const map = new T.CanvasTexture(ctx.canvas);
  const glow = new T.SpriteMaterial({
    map, color: 0xffba5b, transparent: true, opacity: sunset ? 0.88 : 0.53,
    blending: T.AdditiveBlending, depthWrite: false,
  });
  function light(x, y, z, size) {
    const lamp = new T.Sprite(glow);
    lamp.position.set(x, y, z);
    lamp.scale.setScalar(size);
    scene.add(lamp);
  }
  for (const side of [-1, 1]) {
    for (const z of [9.1, 18.5, 25.6]) light(2.92 * side, 3.32, z + 0.18, 1.63);
    light(2.487 * side, 2.355, -5.3, 1.06);
    for (const x of [4.825, 7.109]) light(x * side, 2.077, -6.63, 0.97);
  }
  const motes = Array.from({ length: 380 }, () => [rand() * 34 - 17, rand() * 4, rand() * 17 - 7, rand() * 9]);
  const dust = new T.BufferGeometry();
  const p = new T.BufferAttribute(new Float32Array(motes.length * 3), 3);
  dust.setAttribute('position', p);
  const shimmer = new T.Points(dust, new T.PointsMaterial({
    map, color: 0xffdb86, size: 0.071, transparent: true, opacity: 0.79,
    blending: T.AdditiveBlending, depthWrite: false,
  }));
  scene.add(shimmer);
  return (t) => {
    motes.forEach(([x, y, z, a], i) => {
      p.setXYZ(i, x + sin(t * 0.53 + a), y + 0.48 * cos(t * 0.79 + a), z + sin(a + 0.35 * t));
    });
    p.needsUpdate = true;
  };
}

export function plantGardens(scene, s, maps) {
  driveway(scene, s, maps);
  const batch = estateBatch(scene), { box, bush, cyl, globe, push, flush } = batch;
  const breeze = banners(scene, s, batch);
  const [, , wood, brass] = designs[s.book.style].colors;
  let seed = 734;
  const rand = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  const petals = new T.OctahedronGeometry(1);
  const palette = [
    [0xce2048, 0xff657f, 0xffeed4],
    [0x7083e4, 0xa3d8ff, 0xfffcdf],
    [0xf55638, 0xffac35, 0xffebbc],
    [0xb06dd9, 0xeea4db, 0xffeff8],
    [0xf4a02e, 0xffdc82, 0xfff8d3],
  ][s.book.style];
  const tint = (color) => new T.Color(color).multiplyScalar(0.63 + 0.62 * rand());
  function flowers(x, z, r, color) {
    bush(tint(0x335326), x, 0.22, z, r, 0.39, r);
    for (let i = 0; i < 20; i++) {
      const a = i * 2.4, f = Math.sqrt(i / 20), h = 0.58 - f * f * 0.28 + rand() * 0.15;
      const px = x + r * cos(a) * f, pz = z + r * sin(a) * f;
      bush(tint(0x54802e), px, h - 0.18, pz, 0.12, 0.24, 0.14, f * sin(a), 0, -f * cos(a));
      if (rand() < 0.6) {
        const size = 0.046 + rand() * 0.066;
        push(petals, tint(color), px, h, pz, size, size, size, a, f, a);
        push(petals, tint(color), px + 0.03, h + 0.035, pz, size, size, size, f, a, f);
      }
    }
  }
  for (const side of [-1, 1]) {
    // Box hedges, rose borders and a row of lamp standards on either side of the approach.
    for (let i = 0; i < 30; i++) {
      const z = 5 + i * 0.54;
      const x = side * (2.94 + Math.max(0, 6.4 - z) * 0.47);
      box(tint(0x335223), x, 0.22, z, 0.61, 0.51, 0.6);
      bush(tint(0x486932), x, 0.45, z, 0.47, 0.28, 0.52, 0, i);
      flowers(x - side * 0.53, z, 0.39, palette[Math.floor(i / 3) % 3]);
    }
    for (let i = 0; i < 9; i++) {
      const a = -0.48 + i * 0.176;
      flowers(4.47 * cos(a) * side, 1 + 4.47 * sin(a), 0.43, palette[i % 3]);
    }
    for (let i = 0; i < 15; i++)
      flowers(side * (5.3 + i * 0.46), -0.56, 0.44, palette[Math.floor(i / 3) % 3]);
    for (const x of [3.45, 9.7]) {
      cyl(wood, x * side, 0.55, -4.96, 0.075, 1.1, 0.075);
      for (let j = 0; j < 4; j++) {
        const r = 0.64 - j * 0.12;
        bush(tint(0x456c2c), x * side, 0.86 + j * 0.52, -4.96, r, 0.74, r, 0, j);
      }
      flowers(x * side, -4.96, 0.6, palette[2]);
    }
    for (const z of [9.1, 18.5, 25.6]) {
      const x = 2.92 * side;
      cyl(wood, x, 1.58, z, 0.062, 3.16, 0.062);
      for (const y of [0.8, 2.85, 3.07, 3.61]) cyl(brass, x, y, z, 0.091, 0.097, 0.091);
      box(wood, x, 3.1, z, 0.39, 0.08, 0.39);
      box(0xffe4a3, x, 3.31, z, 0.302, 0.4, 0.302);
      for (const u of [-0.16, 0.16])
        for (const v of [-0.16, 0.16]) box(wood, x + u, 3.31, z + v, 0.035, 0.4, 0.035);
      box(wood, x, 3.54, z, 0.47, 0.09, 0.47);
      globe(brass, x, 3.68, z, 0.07, 0.1, 0.07);
    }
  }
  flush('Silks, topiary and rose gardens');
  const shimmer = eveningLight(scene, rand, designs[s.book.style].sky === 'sunset');
  return (t) => {
    breeze(t);
    shimmer(t);
  };
}
