import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { matrix, key, seeds, seedDigest } from './tools/archive/matrix.mjs';
import { fingerprint, readCareer } from './tools/archive/checkpoint.mjs';

test('The archive grids use the registered seeds, fixed census and complete disjoint keys', () => {
  const protocol = readFileSync('ARCHIVE_EXPERIMENT.md', 'utf8');
  const list = protocol.split('```text\n')[1].split('```')[0].trim().split(/[,\s]+/).map(Number);
  assert.deepEqual(seeds, list);
  assert.equal(seedDigest, '93eedcd0a93aa485efd72debd0206b217b466af4100eb6670ab881b8e4025af9');
  const plans = ['quick', 'bridge', 'primary', 'stress'].map(b => matrix(b));
  assert.deepEqual(plans.map(j => j.length), [12, 6480, 13824, 864]);
  assert.equal(new Set(plans.slice(1).flat().map(key)).size, 21168);
  const controls = new Set(plans[2].map(key));
  for (const job of plans[3])
    for (const arm of ['never', 'guarded']) assert.ok(controls.has(key({ ...job, batch: 'primary', arm })));
  const choices = { seeds: seeds.slice(0, 2).reverse(), pairs: [2, 1], policies: ['casual'],
    riding: ['paced'], arms: ['guarded'], collecting: ['off'] };
  assert.deepEqual(matrix('primary', choices).map(j => [j.seed, j.pair]),
    [[seeds[0], 1], [seeds[0], 2], [seeds[1], 1], [seeds[1], 2]]);
  for (const invalid of [{ seeds: [1] }, { arms: ['eager'] }, { policies: ['farmer'] },
    { pairs: [1, 1] }, { riding: [] }, { collecting: ['on'] }])
    assert.throws(() => matrix('primary', invalid));
  const base = fingerprint();
  for (const name of Object.keys(base.sources)) {
    const modified = fingerprint(url => url.pathname.endsWith('/' + name) ? 'changed' : readFileSync(url));
    assert.notEqual(base.digest, modified.digest);
  }
});

test('Reordered workers, interrupted subsets and damaged archive files preserve checks and exact output', t => {
  const out = mkdtempSync(join(tmpdir(), 'hd-archive-'));
  t.after(() => rmSync(out, { force: true, recursive: true }));
  const selected = ['--seeds', String(seeds[0]), '--pairs', '1', '--riding', 'paced',
    '--policies', 'breeder', '--out', out];
  const run = (...args) => spawnSync(process.execPath,
    ['tools/archive.mjs', 'primary', ...selected, ...args], { encoding: 'utf8' });
  const ok = (expected, ...args) => {
    const result = run(...args);
    assert.equal(result.status, 0, result.stderr);
    assert.ok(result.stderr.includes(expected + ' resumed'), result.stderr);
  };
  const manifest = () => JSON.parse(readFileSync(join(out, 'manifest.json')));
  const files = ['snapshots.jsonl', 'traces.jsonl', 'summary.json', 'careers.jsonl'];
  const reports = () => files.map(file => readFileSync(join(out, file), 'utf8'));
  ok('0/2', '--fresh', '--workers', '1');
  assert.equal(manifest().missingFromPlan.length, 13822);
  assert.deepEqual(manifest().missing, []);
  assert.equal(manifest().accepted, true);
  const job = manifest().factors[0];
  assert.equal(readCareer(out, 'changed', job), null);
  const before = reports();
  ok('2/2', '--workers', '2');
  assert.deepEqual(reports(), before);
  const dir = join(out, 'careers');
  const paths = readdirSync(dir).map(file => join(dir, file));
  assert.equal(paths.length, 2);
  writeFileSync(paths[0], readFileSync(paths[1]));
  ok('1/2');
  assert.deepEqual(reports(), before);
  writeFileSync(paths[1], 'partial');
  ok('1/2');
  assert.deepEqual(reports(), before);
  const check = join(out, files[0]);
  assert.equal(run('--arms', 'never', '--check', '').status, 1);
  assert.deepEqual(reports(), before);
  // join() normalizes the destination. Report keys must not depend on its spelling.
  ok('2/2', '--out', out + '/./', '--check', check);
  assert.deepEqual(Object.keys(manifest().reports).sort(), [...files].sort());
  assert.deepEqual(reports(), before);
  for (let i = 0; i < 2; i++) {
    const failure = run('--arms', 'never', '--check', check);
    assert.equal(failure.status, 1);
    assert.match(failure.stderr, /Previous reports unchanged/);
    assert.deepEqual(reports(), before);
    assert.equal(manifest().accepted, false);
  }
  ok('2/2', '--check', check);
});
