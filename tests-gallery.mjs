import { test } from 'node:test';
import assert from 'node:assert/strict';
import { PerspectiveCamera, Vector3 } from 'three';
import { estateTour } from './src/estate.js';
import { frameArchive } from './src/archive-room.js';
import { newSave } from './src/career.js';

test('Only a furnished Archive precedes Aerial, preserving the court, facilities and bay order', () => {
  const s = newSave();
  const [founder, subject] = s.horses;
  const bays = [
    { kind: 'racing', week: 4, subject, founder: null },
    { kind: 'family', week: 5, subject, founder },
  ];
  for (const art of [[], [{ horse: founder.id, metal: 0 }]]) {
    for (let mask = 0; mask < 8; mask++) {
      s.book.art = art;
      s.upgrades = s.upgrades.map((_, i) => (mask >> i) & 1);
      delete s.book.archive;
      const old = estateTour(s);
      assert.equal(old.court.name, art.length ? 'Legends' : 'Fountain');
      assert.equal(old.archive, null);
      s.book.archive = bays;
      const before = structuredClone(s);
      const { stops, archive } = estateTour(s);
      assert.equal(stops.at(-2), archive);
      assert.equal(archive.type, 'archive');
      assert.equal(stops.at(-1).name, 'Aerial');
      assert.deepEqual(stops.filter(stop => stop !== archive), old.stops);
      assert.deepEqual(archive.items, bays);
      assert.notEqual(archive.items, bays);
      assert.deepEqual(s, before);
    }
  }
});

test('Archive camera keeps frames and date plate between controls when screen shape changes', () => {
  const cam = new PerspectiveCamera();
  for (const [w, h, top, bottom] of [
    [1440, 900, 116, 673], [360, 800, 94, 592], [800, 360, 76, 218], [768, 1024, 104, 849],
  ]) {
    for (const pair of [true, false]) {
      const { stack } = frameArchive(cam, 0, 1, w, h, top, bottom, pair);
      assert.equal(stack, pair && w === 360);
      cam.updateMatrixWorld();
      const x = pair && !stack ? 2.67 : 1.31;
      const y = stack ? 2.84 : 1.3;
      for (const [a, b] of [[x, y], [-x, -y], [0, stack ? -3.16 : -1.62]]) {
        const point = new Vector3(a, b, 0.05).project(cam);
        const py = (1 - point.y) * h / 2;
        assert.ok(Math.abs(point.x) < 1 && py > top && py < bottom);
      }
    }
  }
});
