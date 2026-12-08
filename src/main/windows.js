import { BrowserWindow, screen, nativeTheme, shell } from 'electron';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { ORIGIN, PARTITION, IS_MAC, IS_WIN, THEME_BG, THEME_FG, TITLEBAR_H } from './config.js';

const HERE = path.dirname(fileURLToPath(import.meta.url));
export const PRELOAD = path.join(HERE, '..', 'preload', 'preload.cjs');
export const ICON = path.join(HERE, '..', '..', 'build', 'icon.png');

export const winBuild = () => (IS_WIN ? Number(os.release().split('.')[2]) || 0 : 0);
export const hasMica = () => IS_WIN && winBuild() >= 22621;
export const material = () => (IS_MAC ? 'vibrancy' : hasMica() ? 'mica' : 'none');

export const effectiveTheme = prefs => {
  const t = prefs.data.theme;
  return t === 'dark' || t === 'light' ? t : nativeTheme.shouldUseDarkColors ? 'dark' : 'light';
};

export function webPreferences(extra = {}) {
  return {
    preload: PRELOAD, partition: PARTITION,
    contextIsolation: true, nodeIntegration: false, sandbox: true, webSecurity: true,
    allowRunningInsecureContent: false, experimentalFeatures: false, spellcheck: true,
    enableWebSQL: false, safeDialogs: true, ...extra
  };
}

function visible(b) {
  return screen.getAllDisplays().some(d => {
    const a = d.workArea; return b.x < a.x + a.width - 80 && b.x + b.width > a.x + 80 && b.y >= a.y - 20 && b.y < a.y + a.height - 60;
  });
}

export function createMainWindow({ prefs, onClosed }) {
  const st = prefs.data.window || {};
  const theme = effectiveTheme(prefs), mica = hasMica();
  const opts = {
    width: st.width || 1180, height: st.height || 760, minWidth: 760, minHeight: 480,
    show: false, title: 'BestNote', icon: IS_MAC ? undefined : ICON,
    backgroundColor: IS_MAC ? '#00000000' : mica ? '#00000000' : THEME_BG[theme],
    webPreferences: webPreferences()
  };
  if (st.x != null && st.y != null && visible({ x: st.x, y: st.y, width: opts.width, height: opts.height })) { opts.x = st.x; opts.y = st.y; }
  if (IS_MAC) {
    Object.assign(opts, { titleBarStyle: 'hiddenInset', trafficLightPosition: { x: 18, y: 18 }, vibrancy: 'sidebar', visualEffectState: 'followWindow' });
  } else if (IS_WIN) {
    Object.assign(opts, { titleBarStyle: 'hidden', titleBarOverlay: { color: THEME_BG[theme], symbolColor: THEME_FG[theme], height: TITLEBAR_H } });
    if (mica) opts.backgroundMaterial = 'mica';
  }
  const win = new BrowserWindow(opts);
  if (st.maximized) win.maximize();

  let t = null;
  const remember = () => {
    clearTimeout(t);
    t = setTimeout(() => {
      if (win.isDestroyed()) return;
      const w = prefs.data.window = { ...(prefs.data.window || {}), maximized: win.isMaximized(), fullScreen: win.isFullScreen() };
      if (!win.isMaximized() && !win.isFullScreen() && !win.isMinimized()) Object.assign(w, win.getBounds());
      prefs.saveSoon(150);
    }, 300);
  };
  ['resize', 'move', 'maximize', 'unmaximize', 'enter-full-screen', 'leave-full-screen'].forEach(e => win.on(e, remember));
  win.on('close', () => { clearTimeout(t); const w = prefs.data.window = { ...(prefs.data.window || {}), maximized: win.isMaximized() }; if (!win.isMaximized() && !win.isFullScreen()) Object.assign(w, win.getBounds()); prefs.save(); });
  win.on('closed', onClosed);
  win.once('ready-to-show', () => { win.show(); if (st.fullScreen) win.setFullScreen(true); });
  win.loadURL(`${ORIGIN}/index.html`);
  return win;
}

/** Keep native chrome in step with the web theme. */
export function applyChrome(win, prefs) {
  if (!win || win.isDestroyed()) return;
  const th = effectiveTheme(prefs);
  if (IS_WIN) {
    try { win.setTitleBarOverlay({ color: THEME_BG[th], symbolColor: THEME_FG[th], height: TITLEBAR_H }); } catch { /* older Electron */ }
    if (!hasMica()) win.setBackgroundColor(THEME_BG[th]);
  } else if (!IS_MAC) win.setBackgroundColor(THEME_BG[th]);
}

export function createQuickWindow({ prefs, onClosed }) {
  const th = effectiveTheme(prefs);
  const win = new BrowserWindow({
    width: 460, height: 250, show: false, frame: false, resizable: false, minimizable: false, maximizable: false, fullscreenable: false,
    alwaysOnTop: true, skipTaskbar: true, title: 'Quick note', backgroundColor: THEME_BG[th], icon: IS_MAC ? undefined : ICON,
    roundedCorners: true, webPreferences: webPreferences()
  });
  win.setAlwaysOnTop(true, 'floating');
  win.once('ready-to-show', () => { win.show(); win.focus(); });
  win.on('closed', onClosed);
  win.loadURL(`${ORIGIN}/quick.html`);
  return win;
}

export const externalOk = url => { try { return new URL(url).protocol === 'https:'; } catch { return false; } };
export function openExternalSafe(url) { if (externalOk(url)) return shell.openExternal(url); return Promise.resolve(); }
