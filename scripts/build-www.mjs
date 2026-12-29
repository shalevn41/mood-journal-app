// Copies the app's own files into www/, the folder Capacitor packs into the iOS and Android apps.
// The files are copied as they are, so the native app is byte-for-byte the same page as the web app.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const OUT = path.join(ROOT, 'www');
const FILES = ['index.html', 'storage.js', 'save-file.js', 'moon.js', 'sw.js', 'manifest.webmanifest'];
const DIRS = ['fonts', 'icons'];

fs.rmSync(OUT, { recursive: true, force: true });
fs.mkdirSync(OUT);
for (const f of FILES) fs.copyFileSync(path.join(ROOT, f), path.join(OUT, f));
for (const d of DIRS) fs.cpSync(path.join(ROOT, d), path.join(OUT, d), { recursive: true });
console.log('www/ ready: ' + FILES.length + ' files, ' + DIRS.join(', '));
