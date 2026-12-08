import { _electron as electron } from '@playwright/test';
import path from 'node:path';
import { spawn } from 'node:child_process';
import electronPath from 'electron';
import { fileURLToPath } from 'node:url';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const root = process.getuid && process.getuid() === 0;

/** Launch from source, or a packaged build when BN_APP_BINARY points at it (used to smoke-test `npm run dist` output). */
export function launchApp({ api, userData, extraEnv = {} }) {
  const env = { ...process.env, NODE_OPTIONS: '', NO_PROXY: '127.0.0.1,localhost', no_proxy: '127.0.0.1,localhost', BESTNOTE_API: api, BESTNOTE_USER_DATA: userData, BN_NO_UPDATE: '1', BN_TEST: '1', ...extraEnv };
  const flags = [...(root ? ['--no-sandbox'] : []), '--disable-gpu'];
  if (process.env.BN_APP_BINARY) return electron.launch({ executablePath: path.resolve(process.env.BN_APP_BINARY), args: flags, env });
  return electron.launch({ args: [...flags, ROOT], env });
}

/** Starts a second process the way the OS does for a jump-list task or a bestnote:// link; the running instance receives its argv. */
export function secondInstance({ userData, api, args = [] }) {
  const env = { ...process.env, NODE_OPTIONS: '', BESTNOTE_API: api, BESTNOTE_USER_DATA: userData, BN_NO_UPDATE: '1' };
  const flags = [...(root ? ['--no-sandbox'] : []), '--disable-gpu'];
  const bin = process.env.BN_APP_BINARY ? path.resolve(process.env.BN_APP_BINARY) : electronPath;
  const full = process.env.BN_APP_BINARY ? [...flags, ...args] : [...flags, ROOT, ...args];
  return spawn(bin, full, { env, stdio: 'ignore' });
}
