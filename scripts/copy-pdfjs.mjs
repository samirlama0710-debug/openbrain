import { cp, mkdir } from 'node:fs/promises';
import { resolve } from 'node:path';

const source = resolve('node_modules/pdfjs-dist/build');
const target = resolve('vendor/pdfjs');
await mkdir(target, { recursive: true });
await Promise.all([
  cp(resolve(source, 'pdf.mjs'), resolve(target, 'pdf.mjs')),
  cp(resolve(source, 'pdf.worker.mjs'), resolve(target, 'pdf.worker.mjs'))
]);
console.log('PDF.js browser modules copied to vendor/pdfjs.');
