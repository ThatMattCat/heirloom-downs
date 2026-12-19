import * as T from 'three';
import { appearance, clamp, designs, facilities, metals, retired } from './career.js';
import { makeHorse } from './horse.js';
import { buildPaddock } from './paddock.js';
import { buildFacilities, gallopPose } from './facilities.js';
import { buildFountain } from './fountain.js';
import { plantGardens } from './gardens.js';

const { sin, cos, PI } = Math;
// Positions in the two paddocks and the court, in order of prominence.
const pasture = [
  [-6.3, 6.7, -2.02], [6.5, 6.1, 1.96], [12.8, 3, -1.1],
  [-13.1, 3.5, 1.24], [-15.4, 8.2, -2.2], [15.8, 8.4, 1.86],
];
const plinths = [[0, 0.58, 1], [-7.4, 0.54, -2.1], [7.4, 0.54, -2.1]];

export function estateTour(s) {
  const horses = s.horses.slice();
  const active = horses.findIndex((h) => h.id === s.active);
  if (active > 0) horses.unshift(...horses.splice(active, 1));
  const art = s.book.art.slice().reverse();
  // Each camera has an aim point, an eye point, and a minimum horizontal field for portrait screens.
  const grounds = {
    name: 'Grounds', icon: 'Castle', turn: 0.92,
    camera: [0, 2.8, 0, 0, 5.6, 22.4, 22],
    portrait: [0, 0.91, 1.7, 0, 12.6, 19.2, 21.8],
  };
  const paddocks = { name: 'Paddocks', icon: 'Fence', items: horses, slots: pasture };
  const court = art.length
    ? { name: 'Legends', icon: 'Award', items: art, slots: plinths }
    : { name: 'Fountain', icon: 'Waves', camera: [0, 1.07, 1, 2.6, 2.9, 8.1, 5.6] };
  const stops = [grounds, paddocks, court];
  const cameras = [
    [2, 1.3, -22, 14, 3.35, -17.5, 10],
    [16.9, 1, -7, 14, 3.4, 4, 8.6],
    [-17, 2, -10, -17, 4.6, 5.7, 12],
  ];
  for (const i of [2, 1, 0]) {
    if (!s.upgrades[i]) continue;
    stops.push({
      name: facilities[i][0], icon: facilities[i][2], camera: cameras[i],
      facility: i, turn: [0.11, 0.34, 0.31][i],
    });
  }
  const archive = s.book.archive?.length
    ? { type: 'archive', name: 'Archive', icon: 'BookOpen', turn: 0.29, items: s.book.archive.slice() }
    : null;
  if (archive) stops.push(archive);
  stops.push({ name: 'Aerial', icon: 'Mountain', camera: [0, 0, -2, 11, 33, 36, 47], turn: Infinity });
  return { stops, paddocks, court, archive };
}

// Only build the current group in each collection, even in a multi-generation career.
function collection(scene, stop, create, dispose) {
  let group, page, models;
  return (index) => {
    const size = stop.slots.length;
    const next = Math.floor(index / size);
    if (page !== next) {
      if (group) dispose(group);
      group = new T.Group();
      scene.add(group);
      page = next;
      const start = page * size;
      models = stop.items.slice(start, start + size).map((item, i) =>
        create(group, item, stop.slots[i], i),
      );
    }
    return models;
  };
}

export function buildEstate(scene, s, maps, { contact, monument, dispose, createArchive }) {
  const design = s.book.style, scheme = designs[design];
  const { stops, paddocks, court, archive } = estateTour(s);
  buildPaddock(scene, design ? scheme.colors : null, true);
  buildFacilities(scene, s, maps);
  const breeze = plantGardens(scene, s, maps);
  const fountain = new T.Group();
  fountain.position.z = 1;
  scene.add(fountain);
  const water = buildFountain(fountain, scheme, !!court.items);
  const herd = collection(scene, paddocks, (parent, h, [x, z, angle]) => {
    const horse = makeHorse(appearance({ ...h, design }, s.silk));
    horse.root.name = h.name;
    horse.root.position.set(x, -0.035, z);
    horse.root.rotation.y = angle;
    if (s.week < h.available) horse.root.scale.setScalar(0.72);
    horse.root.add(contact());
    parent.add(horse.root);
    return horse;
  }, dispose);
  let horses = herd(0);
  const gallery = collection(scene, court, (parent, a, [x, y, z], i) => {
    const h = s.horses.find((h) => h.id === a.horse);
    const statue = monument(parent, h, a.metal, a);
    statue.position.set(x, y, z);
    statue.rotation.y = i === 1 ? -PI / 2 : PI / 2;
    if (i) {
      const stone = new T.Mesh(
        new T.CylinderGeometry(1, 1.12, y + 0.08, 8, 1, false, PI / 8),
        new T.MeshLambertMaterial({ color: 0xd4c29e }),
      );
      stone.scale.set(0.72, 1, 1.77);
      stone.position.y = -y / 2 - 0.04;
      stone.castShadow = stone.receiveShadow = true;
      statue.add(stone);
    }
  }, dispose);
  if (court.items) gallery(0);

  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const eye = new T.Vector3(), target = new T.Vector3(), startEye = new T.Vector3(),
    startAim = new T.Vector3(), aim = new T.Vector3();
  let shot, time, startFov = 38, arc = 0, stop, index;
  const runner = paddocks.items.find((h) => h.available <= s.week && !retired(s, h));
  let exercise, elapsed, room;
  function visit(id, item = 0) {
    const indoors = stop === archive;
    stop = stops[id];
    if (indoors && stop !== archive) room.show(null);
    index = item;
    shot = stop.camera;
    if (stop === archive) {
      room ??= createArchive();
      room.show(archive.items[item]);
    } else if (stop === paddocks) {
      horses = herd(item);
      const [x, z] = pasture[item % pasture.length];
      const scale = horses[item % pasture.length].root.scale.x;
      const offset = Math.abs(x) < 8 ? Math.sign(x) * 2.06 : -x * 0.06;
      shot = [x, 0.94 * scale, z, x + offset * scale, 1.72 * scale, z + 5.9 * scale, 3.72 * scale];
    } else if (stop === court && court.items) {
      gallery(item);
      const [x, y, z] = plinths[item % plinths.length];
      shot = [x, y + 1, z, x, y + (x ? 2.88 : 2.02), z + 6.35, 4.35];
    } else if (stop.facility === 0 && runner && !exercise) {
      exercise = makeHorse({ ...appearance({ ...runner, design }, s.silk, 1, true), lite: true });
      exercise.root.add(contact());
      scene.add(exercise.root);
    }
    elapsed = 0;
    // Cut from the interior instead of flying the camera through the estate.
    time = still || indoors ? 1 : 0;
  }
  visit(0);
  time = 1;
  return {
    stops,
    visit,
    get interior() {
      return stop === archive ? room : null;
    },
    dispose() {
      if (room) dispose(room.scene);
    },
    get current() {
      const item = stop.items?.[index];
      return {
        stop, index, item,
        metal: stop === court && item ? metals[item.metal][0] : '',
      };
    },
    turn(a) {
      const limit = stop.turn ?? 0.53;
      return clamp(a, -limit, limit);
    },
    update(t, dt, cam, angle, zoom) {
      water(t);
      breeze(t);
      horses.forEach((h, i) => h.update(t, 0, 0, i * 0.231));
      if (exercise) {
        exercise.root.visible = stop.facility === 0;
        if (exercise.root.visible) {
          // Enter on the bend and pass the marker as the camera settles.
          elapsed += dt;
          const { x, z, angle } = gallopPose((elapsed * 13 + 50) % 98 - 76);
          exercise.root.position.set(x, 0.017, z);
          exercise.root.rotation.y = angle - PI / 2;
          exercise.update(t, 13, 0.55);
        }
      }
      const [x, y, z, cx, cy, cz, span] = stop.portrait && cam.aspect < 1 ? stop.portrait : shot;
      const a = angle + (still ? 0 : 0.033 * sin(t * 0.19));
      target.set(x, y, z);
      eye.set(x + (cx - x) * cos(a) + (cz - z) * sin(a), cy, z + (cz - z) * cos(a) - (cx - x) * sin(a));
      const d = eye.distanceTo(target);
      const frame = 0.335 * Math.max(1, Math.min(1.35, (stop.items ? 650 : 520) / innerHeight));
      const fov = Math.min(104, 360 / PI * Math.atan(zoom * Math.max(frame, span / (2 * d * cam.aspect))));
      if (time === 0) {
        startEye.copy(cam.position);
        startAim.copy(aim);
        startFov = cam.fov;
        arc = Math.min(10, startEye.distanceTo(eye) * 0.3);
      }
      time = Math.min(1, time + dt / 1.25);
      const k = time * time * (3 - 2 * time);
      cam.position.lerpVectors(startEye, eye, k);
      cam.position.y += arc * 4 * k * (1 - k);
      aim.lerpVectors(startAim, target, k);
      cam.lookAt(aim);
      cam.fov = startFov + (fov - startFov) * k;
      cam.updateProjectionMatrix();
      return cam.position.distanceTo(aim);
    },
  };
}
