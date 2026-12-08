import { app } from 'electron';
import pkg from 'electron-updater';
import { IS_MAS } from './config.js';

const { autoUpdater } = pkg;

/**
 * GitHub Releases feed (see electron-builder.yml publish). Disabled in dev, MAS, or with BN_NO_UPDATE=1.
 * All UI is in the renderer (an in-app card): this module only emits state objects through `emit`:
 *   { state: 'checking'|'none'|'downloading'|'ready'|'error'|'disabled', manual, version?, percent?, message? }
 * `manual` is true when the user asked for the check, so background checks stay quiet until an update is ready.
 */
export function initUpdater(log, emit) {
  const enabled = app.isPackaged && !IS_MAS && process.env.BN_NO_UPDATE !== '1';
  let manual = false, last = { state: 'idle' };
  const set = s => { last = { manual, ...s }; emit(last); };
  if (!enabled) return { check: async () => { manual = true; set({ state: 'disabled' }); manual = false; }, state: () => last, install: () => false };

  autoUpdater.autoDownload = true;
  autoUpdater.autoInstallOnAppQuit = true;   // "Later" still installs on the next quit
  autoUpdater.logger = { info: log, warn: log, error: log, debug: () => {} };
  autoUpdater.on('checking-for-update', () => set({ state: 'checking' }));
  autoUpdater.on('update-available', i => set({ state: 'downloading', version: i.version, percent: 0 }));
  autoUpdater.on('download-progress', p => set({ state: 'downloading', version: last.version, percent: Math.round(p.percent || 0) }));
  autoUpdater.on('update-not-available', () => { set({ state: 'none', version: app.getVersion() }); manual = false; });
  autoUpdater.on('update-downloaded', i => { manual = true; set({ state: 'ready', version: i.version }); manual = false; });
  autoUpdater.on('error', e => {
    const msg = String((e && e.message) || e); log('updater error', msg);
    // no published release yet (or feed unreadable) is not something the user can act on
    set({ state: /No published versions|Cannot find latest|404|Not Found/i.test(msg) ? 'none' : 'error', version: app.getVersion(), message: msg.slice(0, 200) });
    manual = false;
  });
  const check = () => autoUpdater.checkForUpdates().catch(e => log('check failed', e.message));
  setTimeout(check, 15000); setInterval(check, 6 * 3600 * 1000).unref();
  return {
    check: () => { manual = true; return check(); },
    state: () => last,
    install: () => { if (last.state !== 'ready') return false; app.removeAllListeners('window-all-closed'); autoUpdater.quitAndInstall(true, true); return true; }
  };
}
