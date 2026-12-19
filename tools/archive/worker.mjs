import { parentPort } from 'node:worker_threads';
import { runArchiveCareer } from './career.mjs';

parentPort.on('message', job => parentPort.postMessage(runArchiveCareer(job)));
