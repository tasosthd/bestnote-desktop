import { app, dialog, Notification } from 'electron';
import pkg from 'electron-updater';
import { IS_MAS } from './config.js';

const { autoUpdater } = pkg;
let manual = false, ready = false;

/** GitHub Releases feed (see electron-builder.yml publish). Disabled in dev, MAS, or with BN_NO_UPDATE=1. */
export function initUpdater(getWindow, log) {
  ready = app.isPackaged && !IS_MAS && process.env.BN_NO_UPDATE !== '1';
  if (!ready) return { check: () => dialog.showMessageBox({ message: 'Updates are managed by the store or disabled in this build.' }) };
  autoUpdater.autoDownload = true;
  autoUpdater.autoInstallOnAppQuit = true;
  autoUpdater.logger = { info: log, warn: log, error: log, debug: () => {} };
  autoUpdater.on('update-available', i => { if (manual) Notification.isSupported() && new Notification({ title: 'BestNote', body: `Downloading version ${i.version}…` }).show(); });
  autoUpdater.on('update-not-available', () => { if (manual) dialog.showMessageBox(getWindow() || undefined, { message: 'You are up to date.', detail: `BestNote ${app.getVersion()}` }); manual = false; });
  autoUpdater.on('error', e => { log('updater error', e && e.message); if (manual) dialog.showErrorBox('Update check failed', String((e && e.message) || e).slice(0, 300)); manual = false; });
  autoUpdater.on('update-downloaded', async info => {
    manual = false;
    const r = await dialog.showMessageBox(getWindow() || undefined, { type: 'info', buttons: ['Restart now', 'Later'], defaultId: 0, cancelId: 1, message: `BestNote ${info.version} is ready`, detail: 'Restart to finish updating. Your notes are safe on disk and in the sync queue.' });
    if (r.response === 0) { app.removeAllListeners('window-all-closed'); autoUpdater.quitAndInstall(); }
  });
  const check = () => autoUpdater.checkForUpdates().catch(e => log('check failed', e.message));
  setTimeout(check, 15000); setInterval(check, 6 * 3600 * 1000).unref();
  return { check: () => { manual = true; return check(); } };
}
