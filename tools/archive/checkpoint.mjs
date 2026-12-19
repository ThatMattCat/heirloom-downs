import { existsSync, mkdirSync, readdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { gzipSync, gunzipSync } from 'node:zlib';
import { key, protocol, sha256, tariff } from './matrix.mjs';

export const runtime = [process.platform, process.arch, process.version];
const root = new URL('../../', import.meta.url);

// Report-only changes can reanalyse verified trajectories. The simulation
// digest includes the unchanged policy and every imported game dependency.
export function fingerprint(read = readFileSync) {
  const names = [
    'src/career.js', 'src/family.js', 'src/archive.js', 'src/talents.js', 'src/race-record.js',
    'src/sim.js', 'src/verification.js', 'tools/economy/career.mjs', 'tools/economy/policies.mjs',
    'tools/economy/matrix.mjs', 'tools/archive/matrix.mjs', 'tools/archive/observer.mjs',
    'tools/archive/nonbreeder.mjs', 'tools/archive/career.mjs', 'tools/archive/worker.mjs',
  ];
  const sources = Object.fromEntries(names.map(n => [n, sha256(read(new URL(n, root)))]));
  return { sources, digest: sha256(JSON.stringify([protocol, tariff, runtime, sources])) };
}

export function prepare(out) {
  mkdirSync(out, { recursive: true });
  const marker = join(out, '.heirloom-archive');
  if (!readdirSync(out).length) writeFileSync(marker, protocol, { flag: 'wx' });
  if (!existsSync(marker) || readFileSync(marker, 'utf8') !== protocol)
    throw Error('Choose an empty or existing archive benchmark directory');
  mkdirSync(join(out, 'careers'), { recursive: true });
}

export function publish(file, data) {
  const tmp = file + '.' + process.pid + '.tmp';
  writeFileSync(tmp, data);
  renameSync(tmp, file);
}

export function verifyResult(job, result) {
  if (result.rows?.length !== 3 || result.rows.some((row, i) =>
    row.week !== [24, 120, 240][i] || key(job) !== key(row) || row.finalReplay !== 'Verified') ||
    result.trace?.decisions?.length !== 240 || !result.trace?.actions?.length)
    throw Error('Incomplete or misplaced career ' + key(job));
}

const path = (out, job) => join(out, 'careers', key(job) + '.json.gz');
const checksum = (digest, job, result) => sha256(JSON.stringify([digest, key(job), result]));

export function writeCareer(out, digest, job, result) {
  verifyResult(job, result);
  const data = JSON.stringify({ checksum: checksum(digest, job, result), result });
  publish(path(out, job), gzipSync(data, { level: 2 }));
}

export function readCareer(out, digest, job) {
  let bytes;
  try {
    bytes = readFileSync(path(out, job));
  } catch (err) {
    if (err.code === 'ENOENT') return null;
    throw err;
  }
  try {
    const stored = JSON.parse(gunzipSync(bytes, { maxOutputLength: 16 * 1024 * 1024 }));
    if (stored.checksum === checksum(digest, job, stored.result)) {
      verifyResult(job, stored.result);
      return stored.result;
    }
  } catch {
    // Partial or corrupted checkpoints never enter the sample.
  }
  return null;
}
