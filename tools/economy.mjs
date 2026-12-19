import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, readdirSync, renameSync, writeFileSync } from 'node:fs';
import { availableParallelism } from 'node:os';
import { join } from 'node:path';
import { parseArgs } from 'node:util';
import { Worker } from 'node:worker_threads';
import { matrix } from './economy/matrix.mjs';

const usage = `Usage: node tools/economy.mjs quick|full [options]
  --pairs 1,2,...  --seeds 1,6,...  --policies farmer,purse,...  --collecting off,on
  --riding paced|casual  --workers N  --out DIR  --fresh  --check FILE
Quick recomputes every career. Full resumes verified checkpoints unless --fresh is set.`;

function options() {
  const string = { type: 'string' };
  const { positionals, values } = parseArgs({
    allowPositionals: true,
    options: {
      out: string, check: string, workers: string, riding: string, pairs: string, seeds: string,
      policies: string, collecting: string, fresh: { type: 'boolean' }
    }
  });
  const [mode] = positionals;
  if (positionals.length !== 1 || !['quick', 'full'].includes(mode)) throw Error(usage);
  const quick = mode === 'quick';
  const workers = Number(values.workers ?? Math.min(8, availableParallelism()));
  if (!Number.isSafeInteger(workers) || workers < 1 || workers > availableParallelism())
    throw Error('Supply a worker count between 1 and ' + availableParallelism());
  const jobs = matrix({
    quick, riding: values.riding, pairs: values.pairs?.split(',').map(Number),
    seeds: values.seeds?.split(',').map(Number), policies: values.policies?.split(','),
    collecting: values.collecting?.split(',')
  });
  if (!jobs.length) throw Error('No matching careers');
  const expected = values.check && readFileSync(values.check, 'utf8').replaceAll('\r\n', '\n');
  return { jobs, workers, out: values.out ?? join('.economy', mode), fresh: quick || values.fresh, expected };
}

const sha256 = text => createHash('sha256').update(text).digest('hex');

// A report-only edit can reuse the verified careers. Changes to the engine,
// scripts that generate them, or Node itself invalidate the cache.
function fingerprint() {
  const sources = [
    '../src/career.js', '../src/race-record.js', '../src/sim.js', '../src/talents.js',
    '../src/verification.js', '../src/family.js', '../src/archive.js',
    'economy/matrix.mjs', 'economy/policies.mjs',
    'economy/career.mjs', 'economy/worker.mjs'
  ];
  return sha256(JSON.stringify([process.version, process.platform, process.arch,
    sources.map(path => [path, sha256(readFileSync(new URL(path, import.meta.url)))])]));
}

function prepare(out) {
  mkdirSync(out, { recursive: true });
  const marker = join(out, '.heirloom-economy');
  if (!readdirSync(out).length) writeFileSync(marker, '1\n', { flag: 'wx' });
  if (!existsSync(marker) || readFileSync(marker, 'utf8') !== '1\n')
    throw Error('Choose an empty or existing benchmark directory for --out');
  mkdirSync(join(out, 'careers'), { recursive: true });
}

function publish(path, text) {
  const temp = path + '.' + process.pid + '.tmp';
  writeFileSync(temp, text);
  renameSync(temp, path);
}

function checkpoint(path, key) {
  try {
    const stored = JSON.parse(readFileSync(path, 'utf8'));
    if (stored?.checksum === sha256(JSON.stringify([key, stored?.rows]))) return stored.rows;
  } catch (error) {
    if (error.code !== 'ENOENT' && !(error instanceof SyntaxError)) throw error;
  }
}

async function simulate({ jobs, workers, out, fresh }, simulator) {
  const results = new Array(jobs.length);
  const pending = [];
  for (const [index, job] of jobs.entries()) {
    const name = [job.riding, job.pair, job.seed, job.policy, job.collecting].join('-');
    const path = join(out, 'careers', name + '.json');
    const key = sha256(JSON.stringify([simulator, job]));
    const rows = fresh ? null : checkpoint(path, key);
    if (rows) results[index] = rows;
    else pending.push({ index, job, path, key });
  }
  let completed = jobs.length - pending.length;
  console.error(`${completed}/${jobs.length} resumed · ${out}`);
  const pool = [];
  let next = 0;
  function start() {
    const worker = new Worker(new URL('economy/worker.mjs', import.meta.url));
    pool.push(worker);
    return new Promise((resolve, reject) => {
      let task;
      function dispatch() {
        task = pending[next++];
        if (task) worker.postMessage(task.job);
        else resolve();
      }
      worker.on('error', error => reject(Error(JSON.stringify(task.job) + '\n' + error.stack)));
      worker.on('exit', code => {
        if (task) reject(Error('Worker stopped with exit code ' + code));
      });
      worker.on('message', rows => {
        try {
          const { index, key, path } = task;
          const checksum = sha256(JSON.stringify([key, rows]));
          publish(path, JSON.stringify({ checksum, rows }) + '\n');
          results[index] = rows;
          completed++;
          if (completed % 10 === 0 || completed === jobs.length)
            console.error(`${completed}/${jobs.length} verified`);
          dispatch();
        } catch (error) {
          reject(error);
        }
      });
      dispatch();
    });
  }
  try {
    await Promise.all(Array.from({ length: Math.min(workers, pending.length) }, start));
  } finally {
    await Promise.all(pool.map(worker => worker.terminate()));
  }
  return results.flat();
}

async function main() {
  const config = options();
  prepare(config.out);
  const simulatorSha256 = fingerprint();
  const rows = await simulate(config, simulatorSha256);
  const { summarize, formatSummary, metricsCsv } = await import('./economy/report.mjs');
  const report = summarize(rows);
  const snapshots = rows.map(row => JSON.stringify(row)).join('\n') + '\n';
  const metrics = metricsCsv(rows);
  const provenance = { node: process.version, simulatorSha256, snapshotsSha256: sha256(snapshots) };
  // The reference may be this directory's previous metrics.csv. Never replace
  // it on a mismatch, or the next check would accept the regression.
  if (config.expected !== undefined && metrics !== config.expected) {
    const expected = config.expected.split('\n'), actual = metrics.split('\n');
    const i = actual.findIndex((line, index) => line !== expected[index]);
    const line = i < 0 ? actual.length : i;
    throw Error('Economy regression on CSV line ' + (line + 1) +
      '\nExpected ' + expected[line] + '\nReceived ' + actual[line] +
      '\nReports unchanged. Use a separate --out without --check to inspect the new results.');
  }
  publish(join(config.out, 'snapshots.jsonl'), snapshots);
  publish(join(config.out, 'metrics.csv'), metrics);
  publish(join(config.out, 'summary.json'), JSON.stringify({ ...report, provenance }, null, 2) + '\n');
  console.log(formatSummary(report));
  if (config.expected !== undefined)
    console.log('All ' + rows.length + ' snapshots match the regression fixture.');
}

main().catch(error => {
  console.error(error.message);
  process.exitCode = 1;
});
