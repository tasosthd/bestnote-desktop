import { app } from 'electron';

export const SCHEME = 'app';
export const HOST = 'bestnote';
export const ORIGIN = `${SCHEME}://${HOST}`;
export const PROTOCOL = 'bestnote';
export const ACCENT = '#ebb800';
export const APP_ID = 'com.tasosthd.bestnote';
export const PARTITION = 'persist:bestnote';
/** The ONE backend constant. Override with BESTNOTE_API (env) or Settings > Desktop > Server. */
export const DEFAULT_BACKEND = 'https://bestnote-production.up.railway.app';
/** Mac App Store builds must not show purchase UI (guideline 3.1.1). Set by `process.mas` or BN_MAS=1 for testing. */
export const IS_MAS = process.mas === true || process.env.BN_MAS === '1';
export const IS_MAC = process.platform === 'darwin';
export const IS_WIN = process.platform === 'win32';
export const IS_DEV = !app.isPackaged;

/** Matches web --bg for each theme so the first paint never flashes. */
export const THEME_BG = { light: '#f5f5f7', dark: '#0a0a0a' };
export const THEME_FG = { light: '#1c1c1e', dark: '#fbfbfb' };
export const TITLEBAR_H = 40;

export const DEFAULT_SHORTCUT = 'CommandOrControl+Shift+Space';

/** Accept https anywhere; plain http only for loopback (local dev / tests). */
export function normalizeBackend(input) {
  if (typeof input !== 'string' || !input.trim()) return null;
  try {
    const u = new URL(input.trim());
    const loop = ['localhost', '127.0.0.1', '[::1]'].includes(u.hostname);
    if (u.protocol !== 'https:' && !(u.protocol === 'http:' && loop)) return null;
    return u.origin;
  } catch { return null; }
}

export function resolveBackend(prefs) {
  return normalizeBackend(process.env.BESTNOTE_API) || normalizeBackend(prefs && prefs.backend) || DEFAULT_BACKEND;
}
