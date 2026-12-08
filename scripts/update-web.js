// Refreshes web/ (the bundled UI) and vendor/bestnote (server used by tests) from github.com/tasosthd/bestnote.
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const REPO = process.env.BESTNOTE_REPO || 'https://github.com/tasosthd/bestnote.git';
const VENDOR = path.join(ROOT, 'vendor', 'bestnote');
fs.rmSync(VENDOR, { recursive: true, force: true });
fs.mkdirSync(path.dirname(VENDOR), { recursive: true });
execFileSync('git', ['clone', '--depth', '1', REPO, VENDOR], { stdio: 'inherit' });
fs.rmSync(path.join(VENDOR, '.git'), { recursive: true, force: true });
fs.rmSync(path.join(ROOT, 'web'), { recursive: true, force: true });
fs.cpSync(path.join(VENDOR, 'public'), path.join(ROOT, 'web'), { recursive: true });
console.log('web/ updated. Run `npm run prepare:web` (done automatically by npm start).');
