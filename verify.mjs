import { readFileSync, statSync } from 'node:fs';
import { maxSaveBytes, verifyCareer } from './src/verification.js';

const file = process.argv[2];
if (!file || process.argv.length !== 3) {
  console.error('Usage: node verify.mjs <career.json>');
  process.exitCode = 2;
} else {
  try {
    const stat = statSync(file);
    if (!stat.isFile() || stat.size > maxSaveBytes) throw Error();
    const result = verifyCareer(JSON.parse(readFileSync(file, 'utf8')));
    if (result.status === 'Verified') {
      const { week, horses, totals, journal } = result.career;
      console.log('Verified · Weeks played', week, '· Horses', horses.length,
        '· Races', totals.starts, '· Actions', journal.actions.length);
    } else {
      console.error(result.status + ' · ' + result.reason);
      process.exitCode = 1;
    }
  } catch {
    console.error('Cannot read save. Supply a JSON file up to 16 MiB.');
    process.exitCode = 2;
  }
}
