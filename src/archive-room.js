import * as T from 'three';
import { clamp, designs, week, year } from './career.js';
import { estateBatch } from './estate-batch.js';

function canvas(w, h) {
  const el = document.createElement('canvas');
  el.width = w;
  el.height = h;
  return el.getContext('2d');
}
function print(group, c, w, h, x, y, z, Surface = T.MeshBasicMaterial) {
  const map = new T.CanvasTexture(c.canvas);
  map.colorSpace = T.SRGBColorSpace;
  map.anisotropy = 4;
  const mesh = new T.Mesh(new T.PlaneGeometry(w, h), new Surface({ map }));
  mesh.position.set(x, y, z);
  group.add(mesh);
  return mesh;
}

// Panelled walnut wall and two shaded sconces. All the millwork is instanced.
function wall(scene, trim, sky) {
  const grain = canvas(512, 512);
  grain.fillStyle = '#71402c';
  grain.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 512; i++) {
    grain.strokeStyle = i % 3 ? '#2a110b36' : '#f5b07038';
    grain.beginPath();
    for (let y = 0; y <= 512; y += 4)
      grain.lineTo(i + 5 * Math.sin(0.025 * y + Math.sin(i * 0.02)), y);
    grain.stroke();
  }
  const wood = print(scene, grain, 60, 30, 0, 0, -0.32, T.MeshLambertMaterial);
  wood.material.map.wrapS = wood.material.map.wrapT = T.RepeatWrapping;
  wood.material.map.repeat.set(42, 8);
  const key = new T.DirectionalLight(sky === 'noon' ? 0xfff2de : 0xffe2b8, 2.1);
  key.position.set(-2, 5, 4);
  scene.add(new T.HemisphereLight(0xfff6e5, 0xffd2ab, 1.65), key);

  const mill = estateBatch(scene);
  for (const sign of [-1, 1]) {
    for (const offset of [3, 4.7, 6.4, 8.1]) {
      const x = sign * offset;
      mill.box(0x391c14, x, 0, -0.24, 0.44, 28, 0.14);
      mill.box(0x864933, x, 0, -0.12, 0.36, 28, 0.14);
      for (let i = -3; i <= 3; i++)
        mill.cyl(i % 3 ? 0x683621 : 0xdda757, x + i * 0.05, 0, -0.05, 0.014, 28, 0.014);
    }
    const x = sign * 3;
    mill.globe(0xb08543, x, 0, -0.01, 0.13, 0.22, 0.09);
    mill.cyl(0xdeac5c, x, 0, 0.17, 0.03, 0.33, 0.03, Math.PI / 2);
    mill.cyl(0x9a592e, x, 0.08, 0.34, 0.037, 0.64, 0.037);
    mill.globe(0xf4ce73, x, -0.23, 0.34, 0.065, 0.09, 0.065);
    const lamp = new T.Mesh(
      new T.CylinderGeometry(0.155, 0.245, 0.45, 24),
      new T.MeshPhongMaterial({ color: 0xf6c480, emissive: 0xffad4b, emissiveIntensity: 0.62 }),
    );
    mill.cyl(0x9c672b, x, 0.236, 0.34, 0.26, 0.022, 0.26);
    mill.cyl(0x9c672b, x, 0.704, 0.34, 0.17, 0.019, 0.17);
    lamp.position.set(x, 0.47, 0.34);
    const light = new T.PointLight(0xffbd69, 2.9, 4);
    light.position.set(x, 0.45, 0.64);
    scene.add(lamp, light);
  }
  mill.flush('Fluted pilasters', false);
  const rails = new T.Group(), mould = estateBatch(rails);
  for (const sign of [-1, 1]) {
    const y = sign * 1.94;
    mould.box(0x381a12, 0, y, -0.16, 46, 0.36, 0.32);
    mould.box(trim, 0, y, -0.008, 46, 0.24, 0.05);
    for (const edge of [-1, 1])
      mould.box(0xd59f5b, 0, y + edge * 0.127, 0.02, 46, 0.025, 0.04);
    for (let i = -50; i <= 50; i++)
      mould.box(0xe9bc73, i * 0.2, y, 0.012, 0.04, 0.04, 0.05, 0, 0, Math.PI / 4);
  }
  mould.flush('Inlaid rails', false);
  scene.add(rails);
  return rails;
}

// Inset a portrait from the normal offline renderer into a gilt oval mount.
function mount(frame, h, inscription, role, portrait, colors, gradeUnknown) {
  const c = canvas(720, 876);
  c.fillStyle = '#fbefd2';
  c.fillRect(0, 0, 720, 876);
  c.beginPath();
  c.ellipse(360, 344, 288, 260, 0, 0, 2 * Math.PI);
  c.strokeStyle = '#be8a42';
  c.lineWidth = 26;
  c.stroke();
  c.strokeStyle = '#67482f';
  c.lineWidth = 8;
  c.stroke();
  c.save();
  c.clip();
  const sky = c.createLinearGradient(0, 80, 0, 550);
  sky.addColorStop(0, '#749499');
  sky.addColorStop(0.6, '#ffdc98');
  sky.addColorStop(1, '#ad8e46');
  c.fillStyle = sky;
  c.fillRect(0, 0, 720, 670);
  for (const [i, green] of ['#918c60', '#58634c', '#324935'].entries()) {
    const y = 360 + 65 * i;
    c.fillStyle = green;
    c.beginPath();
    c.moveTo(0, y);
    c.bezierCurveTo(200, y + 160, 580, y - 180, 720, y + 130);
    c.lineTo(720, 650);
    c.lineTo(0, 650);
    c.fill();
  }
  // The inscription and selectable captions remain readable if portrait rendering fails.
  try {
    if (role === 'Founder') {
      c.translate(720, 0);
      c.scale(-1, 1);
    }
    c.drawImage(portrait(h), 82, 66, 556, 556);
  } catch {
    c.resetTransform();
    c.fillStyle = '#ffebc2';
    c.font = '700 180px CG,Georgia,serif';
    c.textAlign = 'center';
    c.fillText('HD', 360, 390);
  }
  c.restore();
  c.textAlign = 'center';
  c.fillStyle = colors[2];
  c.font = '700 30px DM,sans-serif';
  c.fillText(role.toUpperCase().split('').join(' '), 360, 55);
  c.font = '700 80px CG,Georgia,serif';
  c.fillText(inscription.name, 360, 718, 655);
  c.fillStyle = '#b98b46';
  c.fillRect(165, 750, 390, 3);
  c.font = '700 34px DM,sans-serif';
  c.fillStyle = '#62482c';
  const { wins, starts, graded, podiums } = inscription;
  const grade = gradeUnknown && graded === 1 ? '1+' : (graded ?? '?');
  const stats = role === 'Racing'
    ? podiums + ' PODIUMS   ·   ' + grade + ' GRADED'
    : wins + (wins === 1 ? ' WIN' : ' WINS') + '   ·   ' + starts + (starts === 1 ? ' START' : ' STARTS');
  c.fillText(stats, 360, 816, 655);
  print(frame, c, 1.8, 2.19, 0, 0, 0.05);
}

function rosette(rim, x, ribbon, centre) {
  for (const side of [-1, 1])
    rim.box(ribbon, x + side * 0.095, 0.24, 0.092, 0.145, 0.55, 0.024, 0, 0, side * 0.3);
  for (let i = 0; i < 20; i++) {
    const a = i * Math.PI / 10;
    rim.box(ribbon, x + 0.14 * Math.cos(a), 0.53 + 0.14 * Math.sin(a), 0.119,
      0.2, 0.061, 0.034, 0.3, 0, a);
  }
  rim.cyl(0xfac96a, x, 0.53, 0.144, 0.143, 0.04, 0.143, Math.PI / 2);
  rim.cyl(centre, x, 0.53, 0.174, 0.117, 0.023, 0.117, Math.PI / 2);
  rim.box(0xffd57a, x, 0.53, 0.19, 0.11, 0.11, 0.032, 0, 0, Math.PI / 4);
}

function frameFor(s, inscription, role, portrait, facts) {
  const frame = new T.Group(), colors = designs[s.book.style].colors;
  const h = s.horses.find((horse) => horse.id === inscription.id) || inscription;
  const shade = canvas(160, 180);
  shade.shadowColor = 'rgba(23, 8, 6, .94)';
  shade.shadowBlur = 10;
  shade.fillStyle = '#24100b';
  shade.fillRect(17, 17, 126, 146);
  const shadow = print(frame, shade, 2.84, 3.21, 0.032, -0.06, -0.312);
  shadow.material.transparent = true;
  shadow.material.opacity = 0.72;
  shadow.material.depthWrite = false;
  mount(frame, h, inscription, role, portrait, colors, facts?.gradeUnknown);
  const rim = estateBatch(frame);
  for (const [size, z, color] of [
    [2.21, -0.14, 0x2a110b], [2.17, -0.068, 0xd5963b], [2.13, -0.05, 0xffdc81],
    [2.08, -0.045, 0x874b24], [2.02, -0.024, colors[2]], [1.88, 0, 0xab7631], [1.83, 0.01, 0xffdc91],
  ]) rim.box(color, 0, 0, z, size, size + 0.39, 0.07);
  for (const x of [-0.97, 0.97])
    for (const y of [-1.165, 1.165])
      rim.box(0xffda7a, x, y, 0.036, 0.09, 0.09, 0.036, 0, 0, Math.PI / 4);
  if (role === 'Racing') rosette(rim, 1.08, colors[1], colors[2]);
  if (facts?.champion) rosette(rim, role === 'Heir' ? 1.08 : -1.08, 0xeeb03f, 0x7b3c18);
  rim.flush('Gilt frame', false);
  return frame;
}

function datePlate(group, { week: w, sample }) {
  const c = canvas(800, 112), g = c.createLinearGradient(0, 0, 800, 112);
  g.addColorStop(0, '#af7939');
  g.addColorStop(0.33, '#ffe29b');
  g.addColorStop(1, '#c79145');
  c.fillStyle = g;
  c.fillRect(0, 0, 800, 112);
  c.strokeStyle = c.fillStyle = '#43271c';
  c.lineWidth = 4;
  c.strokeRect(8, 8, 784, 96);
  c.font = '700 50px DM,sans-serif';
  c.textAlign = 'center';
  c.fillText(sample ? 'SAMPLE' : 'YEAR ' + year(w) + '    ·    WEEK ' + week(w), 400, 74, 710);
  return print(group, c, 1.7, 0.238, 0, 0, 0.03);
}

// Keep pairs stacked on a portrait phone, even if long inscriptions and
// wrapped navigation leave a short gap. Allow for floating zoom controls.
export function frameArchive(cam, a, zoom, w, h, top, bottom, pair, side = 0) {
  // Wrapped names can leave less than a quarter of a compact screen.
  const free = Math.max(1, bottom - top);
  const stack = pair && (free > w || (w <= 540 && h > w));
  const width = pair && !stack ? 5.65 : 2.97, height = stack ? 6.36 : 3.2;
  const usable = Math.max(w / 2, w - 2 * side);
  const d = 6, span = Math.max(height * h / free, width * h / usable) * zoom;
  a = clamp(a, -0.29, 0.29);
  cam.position.set(d * Math.sin(a), 0, d * Math.cos(a));
  cam.lookAt(0, -0.155, 0);
  cam.fov = 360 / Math.PI * Math.atan(span / (2 * d));
  cam.setViewOffset(w, h, 0, (h - top - bottom) / 2, w, h);
  return { stack, distance: d };
}

// Use the same wall for every bay. Only the current commission owns portrait textures.
export function archiveRoom(s, portrait, facts, dispose) {
  const scene = new T.Scene(), scheme = designs[s.book.style];
  const rails = wall(scene, scheme.colors[2], scheme.sky);
  let bay, subject, founder, link, plate;
  return {
    scene,
    show(entry) {
      if (bay) dispose(bay);
      bay = founder = subject = link = plate = null;
      if (!entry) return;
      bay = new T.Group();
      bay.name = 'Archive bay';
      scene.add(bay);
      const history = entry.sample ? null : facts;
      if (entry.founder) {
        founder = frameFor(s, entry.founder, 'Founder', portrait, history?.get(entry.founder.id));
        link = new T.Group();
        const chain = estateBatch(link);
        chain.box(0xffd072, 0, 0, -0.08, 0.74, 0.029, 0.06);
        chain.box(0xdeac55, 0, 0, -0.05, 0.205, 0.205, 0.075, 0, 0, Math.PI / 4);
        chain.box(scheme.colors[2], 0, 0, 0, 0.131, 0.131, 0.035, 0, 0, Math.PI / 4);
        chain.flush('Pedigree link', false);
        bay.add(founder, link);
      }
      subject = frameFor(s, entry.subject, founder ? 'Heir' : 'Racing',
        portrait, history?.get(entry.subject.id));
      plate = datePlate(bay, entry);
      bay.add(subject);
    },
    update(cam, a, zoom, w, h, top, bottom, side) {
      const { stack, distance } = frameArchive(cam, a, zoom, w, h, top, bottom, !!founder, side);
      if (founder) {
        const x = stack ? 0 : 1.36, y = stack ? 1.54 : 0;
        founder.position.set(-x, y, 0);
        subject.position.set(x, -y, 0);
        link.rotation.z = stack ? Math.PI / 2 : 0;
      }
      plate.position.y = stack ? -3.04 : -1.5;
      rails.scale.y = stack ? 1.9 : 1;
      return distance;
    },
  };
}
