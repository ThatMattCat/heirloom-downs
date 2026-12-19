import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as G from './src/career.js';
import { familyRecords } from './src/family.js';
import { archiveIndex, archiveView } from './src/archive-ui.js';

function render(s, kind, page = 0, subject, founder) {
  const before = structuredClone(s);
  const index = archiveIndex(s, familyRecords(s));
  const selected = index.select(kind, subject, founder);
  const ids = [];
  const html = archiveView(s, { ...index, selected, availablePage: page, ownedPage: 0 }, {
    btn: (key, label, icon, cls, disabled) => `<button data-go="${key}"${disabled ? ' disabled' : ''}>${label}</button>`,
    svg: () => '',
    portrait(h) {
      assert.equal(h, s.horses.find((x) => x.id === h.id));
      ids.push(h.id);
      return '';
    },
  });
  assert.deepEqual(s, before);
  return { html, ids };
}

const load = (name) => G.validated(JSON.parse(readFileSync(
  new URL('./tools/fixtures/family/' + name + '.json', import.meta.url),
)));

test('Archive samples and underfunded candidates show the next price with no commission', () => {
  for (const kind of ['family', 'racing']) {
    const { html } = render(load('founders'), kind);
    assert.match(html, /Sample only/);
    assert.match(html, /15,000 coins/);
    assert.match(html, /data-go="archive.review" disabled/);
  }
  const s = load('breeder');
  const first = render(s, 'family').html;
  assert.match(first, /Earned display/);
  assert.match(first, /Short by 4,754/);
  assert.match(first, /data-go="archive.review" disabled/);
  assert.equal(first.match(/data-go="archive.pick.family/g).length, 20);
  const second = render(s, 'family', 1).html;
  assert.equal(second.match(/data-go="archive.pick.family/g).length, 19);
});

test('Archive portraits use live horse IDs, keeping the original plaque and separate current-name link', () => {
  const s = load('graded');
  const ready = render(s, 'family', 0, 31, 1);
  assert.deepEqual(ready.ids, [1, 31]);
  assert.match(ready.html, /data-go="archive.review">/);
  assert.ok(G.archive(s, 0, 'family', 31, 1));
  assert.ok(G.rename(s, s.horses.find((h) => h.id === 31), "Morning's Bell"));
  const owned = render(s, 'family', 0, 31, 1);
  assert.deepEqual(owned.ids, [1, 31]);
  assert.match(owned.html, /Heir 31/);
  assert.match(owned.html, /Now Morning&#39;s Bell/);
  assert.match(owned.html, /data-go="archive.horse.31"/);
  assert.match(owned.html, /data-go="archive.visit.0"/);
  assert.doesNotMatch(owned.html, /data-go="archive.review"/);
  const next = render(s, 'racing', 0, 31);
  assert.deepEqual(next.ids, [31]);
  assert.match(next.html, /Additional bay · 5,000/);
});
