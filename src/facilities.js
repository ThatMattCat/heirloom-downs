import * as T from 'three';
import { designs, silks } from './career.js';
import { estateBatch } from './estate-batch.js';

const { sin, cos, PI } = Math;
const tint = (color, k) => new T.Color(color).multiplyScalar(k);
function random(seed) {
  return () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
}

export function buildFacilities(scene, s, maps) {
  const [gallop, orchard, barn] = s.upgrades;
  if (!gallop && !orchard && !barn) return;
  const design = designs[s.book.style];
  const patch = new T.PlaneGeometry(1, 1);
  const batch = estateBatch(scene, patch, new T.MeshBasicMaterial({
    map: maps.shadow, transparent: true, depthWrite: false, opacity: 0.81,
  }));
  batch.shade = (x, z, w, d) => batch.push(patch, 0xffffff, x, 0.002, z, w, d, 1, -PI / 2);
  if (barn) recoveryBarn(batch, design.colors);
  if (orchard) appleTrees(scene, batch, maps.canopy);
  if (gallop) trainingGallop(scene, batch, design.kit || silks[s.silk]);
}

function recoveryBarn({ set, box, cyl, globe, bush, shade, flush }, [wall, roof, door, brass, trim]) {
  set(-17, 0, -10, 0.26);
  const seam = tint(roof, 0.53), glass = 0x30505b, stone = 0xb2a892;
  shade(0, 0.25, 17, 11);
  shade(0, 3.96, 5.3, 2.8);
  box(stone, 0, 0.2, 0, 10.18, 0.53, 5.98);
  box(wall, 0, 1.67, 0, 10, 2.5, 5.8);
  box(trim, 0, 0.52, 0, 10.18, 0.13, 5.97);
  box(trim, 0, 2.87, 0, 10.25, 0.22, 6.05);

  // Arched windows with a radial fanlight above each bay.
  function fanlight(x, y, z, r) {
    cyl(0x678b94, x, y, z, r, 0.072, r, PI / 2);
    for (let i = 0; i < 12; i++) {
      const a = (i + 0.5) * PI / 12;
      box(trim, x + r * cos(a), y + r * sin(a), z + 0.04, 0.08, r * 0.275, 0.13, 0, 0, a);
      if (i % 2) {
        const b = i * PI / 12;
        box(brass, x + r * 0.5 * cos(b), y + r * 0.5 * sin(b), z + 0.05, r, 0.034, 0.04, 0, 0, b);
      }
    }
    box(trim, x, y, z + 0.065, 2 * r + 0.1, 0.09, 0.1);
  }
  for (const side of [-1, 1]) {
    const pitch = side * 0.43;
    box(roof, 0, 3.61, side * 1.58, 10.55, 0.12, 3.48, pitch);
    for (let i = -9; i <= 9; i++)
      box(seam, i * 0.58, 3.68, side * 1.58, 0.045, 0.06, 3.48, pitch);
    box(seam, 0, 2.86, side * 3.17, 10.56, 0.14, 0.13);
    for (let j = 0; j < 14; j++)
      box(wall, side * 4.98, 2.94 + 0.096 * j, 0, 0.08, 0.1, 5.8 * (1 - j / 14));
    for (const end of [-1, 1]) {
      box(trim, end * 5.27, 3.56, side * 1.58, 0.115, 0.21, 3.48, pitch);
      box(trim, end * 4.97, 1.7, side * 2.87, 0.16, 2.54, 0.16);
    }
    for (let i = -1; i <= 1; i++) {
      box(trim, side * 5.04, 1.66, i * 1.63, 0.12, 1.96, 1.3);
      box(glass, side * 5.11, 1.66, i * 1.63, 0.05, 1.76, 1.1);
      box(trim, side * 5.15, 1.66, i * 1.63, 0.05, 0.062, 1.15);
      box(trim, side * 5.15, 1.66, i * 1.63, 0.05, 1.8, 0.048);
    }
    for (const x of [side * 2.55, side * 4.12]) {
      fanlight(x, 2.04, 2.94, 0.6);
      box(glass, x, 1.34, 2.99, 1.2, 1.4, 0.05);
      box(0x49656f, x, 1.71, 3.012, 1.2, 0.65, 0.03);
      for (const k of [-1, 1]) {
        box(trim, x + k * 0.6, 1.34, 3, 0.08, 1.4, 0.13);
        box(trim, x + k * 0.2, 1.34, 3.03, 0.033, 1.4, 0.036);
      }
      box(trim, x, 1.39, 3.03, 1.2, 0.05, 0.04);
      box(trim, x, 0.66, 3, 1.45, 0.13, 0.24);
      box(door, x, 0.52, 3.19, 1.31, 0.3, 0.36);
      box(brass, x, 0.64, 3.19, 1.36, 0.052, 0.41);
      for (let i = -7; i <= 7; i++) {
        const dx = x + 0.087 * i, h = 0.74 + 0.071 * sin(8 * i + x);
        bush(i % 2 ? 0x718e31 : 0x375928, dx, h, 3.24, 0.156, 0.156, 0.21, 0, i, i);
        bush(i % 3 ? 0xe94b55 : 0xffddd4, dx, h + 0.066, 3.357, 0.083, 0.074, 0.092, 0, i);
      }
    }
  }
  box(seam, 0, 4.36, 0, 10.64, 0.12, 0.18);

  // Taller entrance gable, brass veterinary badge and paneled double doors.
  box(wall, 0, 1.86, 0.48, 3.42, 3.76, 5.72);
  for (let i = 0; i < 15; i++)
    box(wall, 0, 3.78 + i * 0.09, 0.48, 3.42 * (1 - i / 15), 0.093, 5.72);
  box(stone, 0, 0.04, 3.84, 3.54, 0.16, 1.36);
  box(trim, 0, 0.16, 3.7, 3.4, 0.12, 1.04);
  fanlight(0, 2.51, 3.38, 1.01);
  for (const side of [-1, 1]) {
    const x = side * 0.51, pitch = -side * 0.66;
    box(roof, side * 0.99, 4.36, 0.45, 2.52, 0.13, 6.55, 0, 0, pitch);
    for (let j = -6; j <= 6; j++)
      box(seam, side * 0.99, 4.44, 0.45 + j * 0.536, 2.52, 0.06, 0.044, 0, 0, pitch);
    box(trim, side * 0.99, 4.29, 3.73, 2.52, 0.2, 0.14, 0, 0, pitch);
    box(trim, side * 1.58, 1.96, 3.38, 0.21, 3.62, 0.22);
    box(trim, side * 1.04, 1.34, 3.4, 0.12, 2.28, 0.18);
    box(door, x, 1.34, 3.44, 1, 2.24, 0.085);
    for (const y of [0.82, 1.86]) {
      box(tint(door, 0.58), x, y, 3.49, 0.78, 0.91, 0.03);
      box(door, x, y, 3.51, 0.68, 0.81, 0.04);
    }
    globe(brass, side * 0.11, 1.26, 3.58, 0.055, 0.055, 0.065);
    cyl(door, side * 1.41, 0.44, 3.86, 0.26, 0.46, 0.26);
    cyl(brass, side * 1.41, 0.64, 3.86, 0.28, 0.068, 0.28);
    globe(0x46662b, side * 1.41, 1, 3.86, 0.33, 0.53, 0.33);
  }
  box(seam, 0, 5.15, 0.45, 0.2, 0.12, 6.66);
  box(trim, 0, 3.68, 3.38, 3.52, 0.14, 0.27);
  cyl(brass, 0, 4.18, 3.4, 0.401, 0.105, 0.401, PI / 2);
  cyl(door, 0, 4.18, 3.47, 0.35, 0.05, 0.35, PI / 2);
  box(0xfff7df, 0, 4.18, 3.5, 0.51, 0.16, 0.05);
  box(0xfff7df, 0, 4.18, 3.51, 0.16, 0.51, 0.05);
  flush('Recovery barn');
}

function appleTrees(scene, { set, box, cyl, bush, globe, shade, flush }, canopy) {
  const rand = random(1852);
  const wood = 0x67432a, oak = 0xc5874a;
  const apple = (x, y, z, r) => {
    globe(rand() < 0.3 ? 0xf55022 : 0xd62316, x, y, z, r, 0.98 * r, r);
    bush(0x93ad2d, x + r * 0.35, y + r, z, r * 0.69, r * 0.22, r * 0.42, 0, rand() * 3, 0.38);
  };
  // Layered sprays from the woodland atlas, with brighter upper leaves.
  const spray = new T.PlaneGeometry(1, 1);
  const colors = [1.4, 1.4, 1.4, 1.4, 1.4, 1.4, 0.53, 0.53, 0.53, 0.53, 0.53, 0.53];
  spray.setAttribute('color', new T.Float32BufferAttribute(colors, 3));
  const uv = spray.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) / 2, uv.getY(i) / 2);
  const leaves = new T.InstancedMesh(
    spray,
    new T.MeshBasicMaterial({ map: canopy, alphaTest: 0.44, vertexColors: true, side: T.DoubleSide }),
    9 * 10 * 4,
  );
  // Face the camera like the distant woodland, keeping the crossed planes for shadows.
  leaves.material.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader.replace(
      '#include <project_vertex>',
      `vec4 mvPosition = modelViewMatrix * instanceMatrix[3];
       mvPosition.xy += transformed.xy * vec2(length(instanceMatrix[0].xyz), length(instanceMatrix[1].xyz));
       gl_Position = projectionMatrix * mvPosition;`,
    );
  };
  leaves.name = 'Apple tree canopy';
  leaves.castShadow = true;
  scene.add(leaves);
  const leaf = new T.Object3D();
  let index = 0;
  for (let row = 0; row < 3; row++) {
    for (let col = 0; col < 3; col++) {
      const x = 13.6 + col * 3.8, z = -5.2 - row * 3.68;
      const fork = 0.79 + rand() * 0.52;
      set(x, 0, z);
      shade(0, 0, 4.85, 4.51);
      shade(0, 0, 1.21, 1.17);
      cyl(wood, 0, fork * 0.48, 0, 0.118, fork * 1.15, 0.118);
      cyl(wood, 0, fork + 0.85, 0, 0.074, 1.85, 0.074);
      for (let j = 0; j < 6; j++) {
        const a = j * 1.05, r = 0.25 + 0.1 * sin(x + a);
        cyl(wood, r * sin(a) / 2, 0.035, r * cos(a) / 2, 0.061, r + 0.24, 0.061, -0.82, a);
      }
      for (let i = 0; i < 10; i++) {
        const a = i * 2.4 + 0.42 * rand(), d = 1.18 - i * 0.09;
        const rise = 0.85 + i * 0.14 + rand() * 0.31;
        const u = d * sin(a), v = d * cos(a), h = fork + rise;
        cyl(wood, u / 2, fork + rise / 2, v / 2, 0.051, Math.hypot(d, rise), 0.051, Math.atan2(d, rise), a);
        for (let j = 0; j < 4; j++) {
          const b = a + j * PI / 2;
          leaf.position.set(x + u + 0.28 * sin(b), h + 0.18 * sin(b), z + v + 0.28 * cos(b));
          leaf.rotation.set(0.64 * rand() - 0.32, b, rand() - 0.5, 'YXZ');
          leaf.scale.set(1.34 + rand() * 0.48, 1.35, 1);
          leaf.updateMatrix();
          leaves.setMatrixAt(index, leaf.matrix);
          leaves.setColorAt(index++, tint(0x7eac3e, 0.75 + i * 0.087 + 0.46 * rand()));
        }
        for (const sign of [-1, 1]) {
          const b = a + sign * (0.19 + rand() * 0.75);
          apple(u + sin(b) * 0.41, h - 0.33 - 0.21 * rand(), v + cos(b) * 0.41, 0.098);
        }
      }
    }
  }
  set(17.4, 0, -4.21, -0.32);
  for (const side of [-1, 1]) box(oak, side * 0.33, 1.33, 0, 0.067, 2.94, 0.085, -0.32);
  for (let i = 1; i < 9; i++) box(oak, 0, i * 0.29, (1.33 - i * 0.29) * 0.33, 0.66, 0.054, 0.076);
  for (const [x, z, a] of [[14.3, -3.82, 0.26], [15.39, -3.96, -0.14]]) {
    set(x, 0, z, a);
    shade(0, 0, 1.9, 1.32);
    const fallen = 0.6 * rand() - 0.3;
    shade(fallen, 0.51, 0.31, 0.25);
    for (const side of [-1, 1]) {
      for (const end of [-1, 1]) box(wood, side * 0.406, 0.2, end * 0.238, 0.065, 0.44, 0.065);
      for (let i = 0; i < 3; i++) {
        box(oak, 0, 0.061 + i * 0.142, side * 0.28, 0.88, 0.118, 0.034);
        box(oak, side * 0.451, 0.061 + i * 0.142, 0, 0.034, 0.118, 0.596);
      }
    }
    box(wood, 0, 0.22, 0, 0.78, 0.27, 0.48);
    for (let i = -2; i <= 2; i++)
      for (let j = -1; j <= 1; j++) apple(i * 0.153, 0.4 + 0.068 * rand(), j * 0.15, 0.085);
    apple(fallen, 0.067, 0.51, 0.084);
  }
  flush('Apple orchard');
}

// A brushed sand surface with grooves and hoof impressions down the straight.
function sand() {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 512;
  const ctx = canvas.getContext('2d');
  const rand = random(471);
  ctx.fillStyle = '#c89663';
  ctx.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 24000; i++) {
    ctx.fillStyle = i % 2 ? '#482d1855' : '#ffe1a95f';
    ctx.fillRect(rand() * 512, rand() * 512, i < 85 ? 512 : 2, rand() * 2);
  }
  ctx.strokeStyle = '#633a244f';
  ctx.lineWidth = 2;
  for (let i = 0; i < 64; i++) {
    ctx.beginPath();
    ctx.ellipse(rand() * 512, rand() * 460 + 26, 6, 5, rand() - 0.5, -2.2, 2.2);
    ctx.stroke();
  }
  const map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace;
  map.wrapS = T.RepeatWrapping;
  map.anisotropy = 4;
  return map;
}

// Metres from the finish line along the centre of the training track.
export function gallopPose(distance) {
  const turn = Math.max(0, Math.abs(distance) - 45);
  const angle = Math.sign(distance) * Math.min(turn / 19, PI / 2);
  return {
    x: Math.max(-45, Math.min(45, distance)) + 19 * sin(angle),
    z: -41 + 19 * cos(angle) - Math.max(0, turn - 19 * PI / 2),
    angle,
  };
}

function trainingGallop(scene, { set, box, cyl, globe, flush }, [silk, accent]) {
  const cream = 0xfff4dd, red = 0xb63328, positions = [], uvs = [], indices = [];
  // Both rails and the sand strip follow the same two quarter bends.
  for (let i = -38; i <= 38; i++) {
    const { x, z, angle: a } = gallopPose(i * 2.5);
    for (const edge of [-1, 1]) {
      const u = x + 2.5 * edge * sin(a), v = z + 2.5 * edge * cos(a);
      const n = positions.length / 3;
      if (i > -38) {
        const dx = u - positions[3 * (n - 2)], dz = v - positions[3 * (n - 2) + 2];
        set(u - dx / 2, 0, v - dz / 2, Math.atan2(-dz, dx));
        box(cream, 0, 1.13, 0, Math.hypot(dx, dz) + 0.04, 0.138, 0.14);
        box(cream, 0, 0.62, 0, Math.hypot(dx, dz) + 0.04, 0.084, 0.079);
        if (edge === 1) indices.push(n - 3, n - 2, n, n - 3, n, n - 1);
      }
      set(u, 0, v, a);
      box(cream, 0, 0.54, 0, 0.13, 1.16, 0.13);
      box(silk, 0, 1, 0, 0.143, 0.11, 0.143);
      positions.push(u, 0.009, v);
      uvs.push(i / 2, (1 + edge) / 2);
    }
  }
  const strip = new T.BufferGeometry();
  strip.setAttribute('position', new T.Float32BufferAttribute(positions, 3));
  strip.setAttribute('uv', new T.Float32BufferAttribute(uvs, 2));
  strip.setIndex(indices);
  strip.computeVertexNormals();
  const track = new T.Mesh(strip, new T.MeshLambertMaterial({ map: sand() }));
  track.name = 'Sand gallop';
  track.receiveShadow = true;
  scene.add(track);
  for (const x of [-25, 0, 25]) {
    for (const side of [-1, 1]) {
      set(x, 0, -22 + side * 2.88, 0.95);
      for (let j = 0; j < 9; j++)
        cyl(j % 2 ? cream : x ? red : silk, 0, j * 0.35 + 0.15, 0, 0.115, 0.35, 0.115);
      globe(accent, 0, 3.18, 0, 0.146, 0.146, 0.146);
      if (x === 0) {
        cyl(accent, 0, 2.55, 0, 0.42, 0.24, 0.42, PI / 2);
        cyl(silk, 0, 2.55, 0, 0.35, 0.269, 0.35, PI / 2);
        box(accent, 0, 2.55, 0, 0.29, 0.29, 0.29, 0, 0, PI / 4);
      }
    }
  }
  set(0, 0, -22);
  for (let i = 0; i < 20; i++)
    for (let j = 0; j < 2; j++)
      box((i + j) % 2 ? silk : cream, 0.25 * j - 0.125, 0.018, 0.25 * i - 2.375, 0.25, 0.016, 0.25);
  flush('Training gallop');
}
