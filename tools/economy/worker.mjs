import { parentPort } from 'node:worker_threads';
import { runCareer } from './career.mjs';

parentPort.on('message', job => parentPort.postMessage(runCareer(job)));
