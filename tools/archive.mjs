import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { closeSync, openSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { availableParallelism } from 'node:os';
import { join } from 'node:path';
import { parseArgs } from 'node:util';
import { Worker } from 'node:worker_threads';
import { key, matrix, protocol, seedDigest, sha256, tariff } from './archive/matrix.mjs';
import { fingerprint, prepare, publish, readCareer, runtime, writeCareer } from './archive/checkpoint.mjs';
import { formatSummary, summarize } from './archive/report.mjs';

const usage = `node tools/archive.mjs quick|bridge|primary|stress [options]
  --seeds LIST --pairs LIST --policies LIST --riding LIST --collecting LIST --arms LIST
  --workers N --out DIR --fresh --check snapshots.jsonl
  --reference .economy/full/snapshots.jsonl --primary .economy/archive-v1/primary
Use comma-separated lists. Quick always recomputes. Partial grids are exploratory.`;

const folder = batch => join('.economy', protocol, batch);
function configure() {
  const string = { type: 'string' };
  const { values, positionals } = parseArgs({
    allowPositionals: true,
    options: {
      pairs: string, seeds: string, policies: string, riding: string, collecting: string, arms: string,
      workers: string, fresh: { type: 'boolean' }, out: string, reference: string, primary: string, check: string,
    },
  });
  if (positionals.length !== 1) throw Error(usage);
  if (values.check === '') throw Error('Supply a snapshots file for --check');
  const [batch] = positionals;
  const options = {};
  for (const name of ['pairs', 'seeds', 'policies', 'riding', 'collecting', 'arms']) {
    if (values[name] == null) continue;
    options[name] = values[name].split(',').map(v => ['pairs', 'seeds'].includes(name) ? Number(v) : v);
  }
  const workers = Number(values.workers ?? Math.min(8, availableParallelism()));
  if (!Number.isSafeInteger(workers) || workers < 1 || workers > availableParallelism())
    throw Error('Choose 1 to ' + availableParallelism() + ' workers');
  const jobs = matrix(batch, options);
  const out = values.out ?? folder(batch);
  return { ...values, jobs, workers, batch, out, fresh: batch === 'quick' || !!values.fresh };
}

// Everything through the individual checkpoint is per job. Failure stops
// dispatch and records the exact key, leaving other verified files reusable.
async function simulate({ workers, out, jobs, fresh }, digest, progress) {
  const pending = [], pool = [];
  for (const job of jobs) {
    if (!fresh && readCareer(out, digest, job)) progress.add(job);
    else pending.push(job);
  }
  progress.save();
  console.error(jobs.length - pending.length + '/' + jobs.length + ' resumed · ' + out);
  let next = 0, stopped = false;
  function start() {
    const worker = new Worker(new URL('archive/worker.mjs', import.meta.url));
    pool.push(worker);
    return new Promise((resolve, reject) => {
      let job;
      function dispatch() {
        job = stopped ? null : pending[next++];
        if (!job) return resolve();
        worker.postMessage(job);
      }
      function fail(err) {
        stopped = true;
        reject(Object.assign(Error(err.stack || err), { job }));
      }
      worker.on('message', result => {
        try {
          writeCareer(out, digest, job, result);
          progress.add(job);
          dispatch();
        } catch (err) {
          fail(err);
        }
      });
      worker.on('error', fail);
      worker.on('exit', code => {
        if (!stopped && job) fail(Error('Unexpected worker exit ' + code));
      });
      dispatch();
    });
  }
  try {
    await Promise.all(Array.from({ length: Math.min(workers, pending.length) }, start));
  } finally {
    stopped = true;
    await Promise.all(pool.map(w => w.terminate()));
  }
}

function history(reference) {
  const bytes = readFileSync(reference ?? '.economy/full/snapshots.jsonl');
  assert.equal(sha256(bytes), '5c11ade849f8892921ae56f581027df7b5e5933f53d8a49e63f858ae614797c2',
    'Expected the full published Phase 1 snapshots');
  const original = new Map();
  for (const line of bytes.toString().trimEnd().split('\n')) {
    const row = JSON.parse(line);
    original.set(key({ ...row, batch: 'bridge', arm: 'never' }) + '-' + row.week, row);
  }
  assert.equal(original.size, 8640);
  return original;
}

function checked(out, digest, job) {
  const result = readCareer(out, digest, job);
  if (!result) throw Error('Missing or invalid verified checkpoint ' + key(job) + ' under ' + out);
  return result;
}

// Emit in protocol order, independent of completion order. Stream the
// traces and snapshots so the largest grid need not retain all action logs.
function report(config, manifest) {
  const { out, batch, jobs, primary, reference, check } = config;
  const { digest } = manifest;
  const rows = [], controls = [], pending = [];
  const originals = batch === 'bridge' &&
    jobs.some(j => j.arm === 'never' && j.policy !== 'nonbreeder') ? history(reference) : null;
  let matched = 0;
  function output(name) {
    const file = join(out, name), tmp = file + '.' + process.pid + '.tmp';
    const channel = { name, file, tmp, fd: openSync(tmp, 'w'), hash: createHash('sha256') };
    pending.push(channel);
    return value => {
      const data = JSON.stringify(value) + '\n';
      channel.hash.update(data);
      writeFileSync(channel.fd, data);
    };
  }
  try {
    const snapshot = output('snapshots.jsonl'), trace = output('traces.jsonl');
    const career = output('careers.jsonl'), summary = output('summary.json');
    for (const job of jobs) {
      const result = checked(out, digest, job);
      for (const row of result.rows) {
        if (originals && job.arm === 'never' && job.policy !== 'nonbreeder') {
          const { batch, arm, archive, ...projection } = row;
          assert.deepEqual(projection, originals.get(key(job) + '-' + row.week), 'Phase 1 mismatch ' + key(job));
          matched++;
        }
        snapshot(row);
        rows.push(row);
      }
      const last = result.rows[2];
      career({ ...job, starts: last.starts, cash: last.cash, finalReplay: last.finalReplay,
        dates: last.archive.dates, orders: last.archive.orders, decisionPath: last.archive.decisionPath });
      trace({ ...job, trace: result.trace });
      if (batch === 'stress') {
        for (const arm of ['never', 'guarded']) {
          const control = { ...job, batch: 'primary', arm };
          controls.push(...checked(primary ?? folder('primary'), digest, control).rows);
        }
      }
    }
    if (batch === 'bridge' && manifest.complete) assert.equal(matched, 8640);
    const result = summarize(batch, rows, controls, manifest.complete);
    result.referenceRows = matched;
    summary(result);
    const hashes = {};
    for (const channel of pending) {
      closeSync(channel.fd);
      channel.fd = null;
      hashes[channel.name] = channel.hash.digest('hex');
    }
    if (check && sha256(readFileSync(check)) !== hashes['snapshots.jsonl'])
      throw Error('Archive regression. Previous reports unchanged.');
    for (const { tmp, file } of pending) renameSync(tmp, file);
    console.log(formatSummary(result));
    return hashes;
  } finally {
    for (const { tmp, fd } of pending) {
      if (fd !== null) closeSync(fd);
      rmSync(tmp, { force: true });
    }
  }
}

async function main() {
  const start = Date.now();
  const config = configure();
  const { batch, out, jobs, workers } = config;
  prepare(out);
  const source = fingerprint();
  let revision = null;
  try {
    revision = execFileSync('git', ['rev-parse', 'HEAD'], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim();
  } catch { /* A source archive may omit Git metadata. */ }
  const expected = jobs.map(key), plan = matrix(batch).map(key), done = new Set();
  assert.equal(new Set(expected).size, jobs.length);
  const manifest = {
    protocol, batch, tariff, revision, runtime, workers, ...source, seedDigest,
    factors: jobs, expected, complete: jobs.length === plan.length, errors: [], accepted: false,
  };
  function save() {
    manifest.elapsedMs = Date.now() - start;
    manifest.completed = expected.filter(k => done.has(k));
    manifest.missing = expected.filter(k => !done.has(k));
    manifest.missingFromPlan = plan.filter(k => !done.has(k));
    publish(join(out, 'manifest.json'), JSON.stringify(manifest) + '\n');
  }
  function add(job) {
    const id = key(job);
    assert.ok(!done.has(id), 'Duplicate ' + id);
    done.add(id);
    if (done.size % 100 === 0 || done.size === jobs.length) {
      save();
      console.error(done.size + '/' + jobs.length + ' verified · ' + manifest.elapsedMs + ' ms');
    }
  }
  try {
    await simulate(config, source.digest, { save, add });
    assert.equal(done.size, jobs.length);
    assert.equal(fingerprint().digest, source.digest, 'Sources changed during simulation. Resume after review.');
    manifest.reports = report(config, manifest);
    manifest.accepted = true;
  } catch (err) {
    manifest.errors.push({ key: err.job ? key(err.job) : null, message: err.message });
    throw err;
  } finally {
    save();
  }
}

main().catch(err => {
  if (err.job) console.error(key(err.job));
  console.error(err.stack);
  process.exitCode = 1;
});
