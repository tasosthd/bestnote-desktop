// Starts the real BestNote server (tasosthd/bestnote) for tests. Clones it into vendor/ when missing.
import { spawn, execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
export const SERVER_DIR = process.env.BESTNOTE_SERVER_DIR || path.join(ROOT, 'vendor', 'bestnote');

export function ensureServer() {
  if (fs.existsSync(path.join(SERVER_DIR, 'server.js'))) return;
  fs.mkdirSync(path.dirname(SERVER_DIR), { recursive: true });
  execFileSync('git', ['clone', '--depth', '1', 'https://github.com/tasosthd/bestnote.git', SERVER_DIR], { stdio: 'inherit' });
}

export async function startServer({ port, dataDir, env = {} }) {
  ensureServer();
  const child = spawn(process.execPath, ['server.js'], { cwd: SERVER_DIR, env: { ...process.env, PORT: String(port), DATA_DIR: dataDir, ...env }, stdio: ['ignore', 'pipe', 'inherit'] });
  await new Promise((resolve, reject) => {
    const t = setTimeout(() => reject(new Error('server did not start')), 15000);
    child.stdout.on('data', d => { if (String(d).includes('running on port')) { clearTimeout(t); resolve(); } });
    child.on('exit', c => reject(new Error('server exited ' + c)));
  });
  return { stop: () => new Promise(r => { child.removeAllListeners('exit'); child.once('exit', r); child.kill('SIGKILL'); }) };
}
