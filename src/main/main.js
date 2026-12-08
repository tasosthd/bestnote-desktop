import {
  app, BrowserWindow, ipcMain, protocol, session, net, nativeTheme, shell, dialog, Menu, globalShortcut,
  systemPreferences, Notification, ShareMenu, clipboard, nativeImage, safeStorage
} from 'electron';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath, pathToFileURL } from 'node:url';
import {
  SCHEME, HOST, ORIGIN, PROTOCOL, PARTITION, APP_ID, IS_MAC, IS_WIN, IS_MAS, DEFAULT_SHORTCUT, resolveBackend, normalizeBackend
} from './config.js';
import { JsonStore, SecretStore } from './store.js';
import { Gateway } from './gateway.js';
import { createMainWindow, createQuickWindow, applyChrome, effectiveTheme, material, ICON, openExternalSafe, externalOk } from './windows.js';
import { buildMenu } from './menu.js';
import { setTray } from './tray.js';
import { initUpdater } from './updater.js';
import { biometricAvailable, biometricVerify, biometricLabel } from './biometric.js';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', '..', 'app', 'renderer');
const CSP = "default-src 'self'; img-src 'self' data: blob:; style-src 'self' 'unsafe-inline'; script-src 'self'; connect-src 'self'; font-src 'self'; object-src 'none'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'; frame-src 'none'; worker-src 'none'; media-src 'none'";
const PRINT_CSP = "default-src 'none'; img-src 'self' data:; style-src 'unsafe-inline'";

protocol.registerSchemesAsPrivileged([{ scheme: SCHEME, privileges: { standard: true, secure: true, supportFetchAPI: true, stream: true } }]);

app.setName('BestNote');
if (process.env.BESTNOTE_USER_DATA) app.setPath('userData', process.env.BESTNOTE_USER_DATA);
if (IS_WIN) app.setAppUserModelId(APP_ID);

const log = (...a) => { if (!app.isPackaged || process.env.BN_DEBUG) console.log('[bn]', ...a); };
const lock = app.requestSingleInstanceLock();
if (!lock) { app.quit(); } else boot();

function boot() {
  let prefs, mirror, outbox, secrets, gateway, ses, main = null, quick = null, updater = null;
  const pendingCommands = []; let rendererReady = false; const printJobs = new Map();
  let billingWatch = 0, syncTimer = null, progressTimer = null;
  const arg = name => process.argv.includes(name);

  /* ---------- deep links ---------- */
  const queueCmd = (cmd, a) => { if (rendererReady && main && !main.isDestroyed()) main.webContents.send('bn:command', cmd, a); else pendingCommands.push([cmd, a]); };
  function send(cmd, a) { const w = showMain(); if (w) queueCmd(cmd, a); }
  function handleUrl(raw) {
    let u; try { u = new URL(raw); } catch { return; }
    if (u.protocol !== `${PROTOCOL}:`) return;
    const where = (u.host + u.pathname).replace(/\/+$/, '');
    if (where === 'new') send('new-note');
    else if (where === 'quick') openQuick();
    else if (where === 'search') send('search', (u.searchParams.get('q') || '').slice(0, 200));
    else if (where === 'settings') send('open-settings');
    else if (where === 'billing/return') refreshPlan(6);
    else if (/^note\/[A-Za-z0-9_-]{1,40}$/.test(where)) send('open-note', where.slice(5));
  }
  function handleArgs(argv) {
    for (const a of argv) if (a.startsWith(`${PROTOCOL}://`)) handleUrl(a);
    if (argv.includes('--new-note')) send('new-note');
    if (argv.includes('--quick-note')) openQuick();
  }
  if (IS_MAC) app.on('open-url', (e, url) => { e.preventDefault(); if (app.isReady()) handleUrl(url); else app.once('ready', () => handleUrl(url)); });
  app.on('second-instance', (e, argv) => { showMain(); handleArgs(argv); });
  if (process.defaultApp) { if (process.argv.length >= 2) app.setAsDefaultProtocolClient(PROTOCOL, process.execPath, [path.resolve(process.argv[1])]); }
  else app.setAsDefaultProtocolClient(PROTOCOL);

  /* ---------- windows ---------- */
  function showMain() {
    if (!app.isReady()) return null;
    if (!main || main.isDestroyed()) {
      rendererReady = false;
      main = createMainWindow({ prefs, onClosed: () => { main = null; rendererReady = false; } });
      main.on('focus', () => { onFocus(); });
      return main;
    }
    if (main.isMinimized()) main.restore();
    main.show(); main.focus();
    return main;
  }
  function openQuick() {
    if (quick && !quick.isDestroyed()) { quick.show(); quick.focus(); return; }
    quick = createQuickWindow({ prefs, onClosed: () => { quick = null; } });
  }
  const broadcast = (ch, ...a) => { for (const w of BrowserWindow.getAllWindows()) if (!w.isDestroyed()) w.webContents.send(ch, ...a); };

  /* ---------- sync scheduling: launch, focus, every 60 s ---------- */
  function poke() {
    gateway.setOnline(net.isOnline() || gateway.online);
    gateway.kick();
    if (main && !main.isDestroyed() && rendererReady) main.webContents.send('bn:command', 'sync-now');
  }
  function onFocus() { poke(); if (billingWatch > Date.now()) refreshPlan(3); }
  async function refreshPlan(tries = 1) {
    for (let i = 0; i < tries; i++) {
      const user = await gateway.me();
      if (user && user.plan === 'pro') {
        billingWatch = 0; gateway.unblockPaywall();
        broadcast('bn:plan', user, true);
        if (Notification.isSupported()) new Notification({ title: 'BestNote Pro', body: 'Payment received. Pro is active.' }).show();
        return;
      }
      if (user) broadcast('bn:plan', user, false);
      if (i < tries - 1) await new Promise(r => setTimeout(r, 2000));
    }
  }

  /* ---------- notes created outside the main window ---------- */
  function newId() { return Date.now().toString(36) + crypto.randomBytes(4).toString('hex').slice(0, 5); }
  const escHtml = s => s.replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  async function quickSave(text) {
    if (!mirror.data.user) return { ok: false, error: 'signin' };
    const lines = String(text).replace(/\r/g, '').split('\n'), i = lines.findIndex(l => l.trim());
    if (i < 0) return { ok: false, error: 'empty' };
    const title = lines[i].trim().slice(0, 200), rest = lines.slice(i + 1);
    while (rest.length && !rest[0].trim()) rest.shift();
    const body = rest.length ? '<!--h-->' + rest.map(l => `<p>${escHtml(l) || '<br>'}</p>`).join('') : '';
    const now = Date.now(), note = { id: newId(), title, body: body.slice(0, 300000), color: 0, pinned: false, folder: '', deleted: 0, created: now, updated: now };
    await gateway.enqueueNote(note);
    if (main && !main.isDestroyed()) main.webContents.send('bn:note-added', note);
    return { ok: true };
  }

  /* ---------- registering the global shortcut ---------- */
  function applyShortcut() {
    globalShortcut.unregisterAll();
    const acc = prefs.data.globalShortcut || DEFAULT_SHORTCUT;
    try { if (!globalShortcut.register(acc, openQuick)) log('shortcut taken', acc); } catch (e) { log('bad shortcut', acc, e.message); }
  }
  function applyLogin() {
    try { app.setLoginItemSettings({ openAtLogin: !!prefs.data.launchAtLogin, args: IS_WIN ? ['--hidden'] : [], ...(IS_MAC ? { openAsHidden: true } : {}) }); } catch (e) { log('login item', e.message); }
  }
  function applyTray() {
    setTray(!!prefs.data.tray, { newNote: () => send('new-note'), showMain, quit: () => app.quit() });
  }

  /* ---------- exports ---------- */
  const safeName = s => (String(s || 'Untitled').replace(/[\\/:*?"<>|\u0000-\u001f]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 80) || 'Untitled');
  const PAGE_CSS = 'body{font:15px/1.55 -apple-system,"Segoe UI",system-ui,sans-serif;color:#1c1c1e;margin:0;padding:32px 40px}h1.t{font-size:26px;margin:0 0 14px}img{max-width:100%}table{border-collapse:collapse;width:100%}td,th{border:1px solid #ccc;padding:6px 9px}pre{background:#f1f1f3;padding:8px 10px;border-radius:6px;white-space:pre-wrap}ul[data-check]{list-style:none;padding-left:0}ul[data-check] li::before{content:"\\25CB  "}ul[data-check] li[data-done="1"]::before{content:"\\25CF  "}';
  const page = (title, html) => `<!doctype html><html><head><meta charset="utf-8"><title>${escHtml(title)}</title><style>${PAGE_CSS}</style></head><body><h1 class="t">${escHtml(title)}</h1>${html}</body></html>`;
  async function renderPdf(title, html) {
    const id = crypto.randomUUID();
    printJobs.set(id, page(title, html));
    const w = new BrowserWindow({ show: false, webPreferences: { partition: PARTITION, sandbox: true, contextIsolation: true, javascript: false } });
    try {
      await w.loadURL(`${ORIGIN}/__print/${id}`);
      return await w.webContents.printToPDF({ printBackground: true, pageSize: 'A4', margins: { marginType: 'default' } });
    } finally { printJobs.delete(id); w.destroy(); }
  }
  async function inlineImages(html) {
    const ids = [...new Set([...html.matchAll(/\/api\/files\/([A-Za-z0-9]{8,40})/g)].map(m => m[1]))];
    for (const id of ids) {
      try {
        const f = await gateway.fetchFile(id), t = f.buf[0] === 0x89 ? 'image/png' : f.buf[0] === 0xff ? 'image/jpeg' : f.buf[0] === 0x47 ? 'image/gif' : 'image/webp';
        html = html.split(`/api/files/${id}`).join(`data:${t};base64,${f.buf.toString('base64')}`);
      } catch { /* leave the link */ }
    }
    return html;
  }
  async function exportNote(win, { kind, title, html, text }) {
    const ext = { pdf: 'pdf', text: 'txt', html: 'html' }[kind]; if (!ext) return false;
    const r = await dialog.showSaveDialog(win, { defaultPath: path.join(app.getPath('documents'), `${safeName(title)}.${ext}`), filters: [{ name: ext.toUpperCase(), extensions: [ext] }] });
    if (r.canceled || !r.filePath) return false;
    if (kind === 'pdf') fs.writeFileSync(r.filePath, await renderPdf(title || 'Untitled', String(html || '')));
    else if (kind === 'html') fs.writeFileSync(r.filePath, page(title || 'Untitled', await inlineImages(String(html || ''))));
    else fs.writeFileSync(r.filePath, String(text || ''), 'utf8');
    shell.showItemInFolder(r.filePath);
    return true;
  }
  async function saveAttachment(win, id) {
    try {
      const f = await gateway.fetchFile(id);
      const m = /filename\*=UTF-8''([^;]+)/i.exec(f.disposition); let name = 'file'; try { if (m) name = decodeURIComponent(m[1]); } catch { /* keep */ }
      const r = await dialog.showSaveDialog(win, { defaultPath: path.join(app.getPath('downloads'), safeName(name)) });
      if (!r.canceled && r.filePath) { fs.writeFileSync(r.filePath, f.buf); shell.showItemInFolder(r.filePath); }
    } catch { dialog.showErrorBox('Attachment unavailable', 'This file could not be downloaded. Check your connection and try again.'); }
  }

  /* ---------- IPC ---------- */
  const trusted = e => !!e.senderFrame && e.senderFrame.url.startsWith(ORIGIN + '/');
  const handle = (ch, fn) => ipcMain.handle(ch, (e, ...a) => { if (!trusted(e)) throw new Error('untrusted sender'); return fn(e, ...a); });
  const on = (ch, fn) => ipcMain.on(ch, (e, ...a) => { if (trusted(e)) fn(e, ...a); });
  const winOf = e => BrowserWindow.fromWebContents(e.sender) || main;
  const sysAccent = () => { try { const a = systemPreferences.getAccentColor(); return a && /^[0-9a-f]{6,8}$/i.test(a) ? '#' + a.slice(0, 6) : null; } catch { return null; } };
  const bioAvailable = async () => secrets.available && await biometricAvailable();
  const PREF_KEYS = { launchAtLogin: 'boolean', tray: 'boolean', closeToTray: 'boolean', systemAccent: 'boolean', globalShortcut: 'string', backend: 'string' };

  let bioCached = false;
  ipcMain.on('bn:info', e => {
    if (!trusted(e)) { e.returnValue = null; return; }
    e.returnValue = {
      platform: (!app.isPackaged && process.env.BN_FAKE_PLATFORM) || process.platform, isMAS: IS_MAS, version: app.getVersion(), material: material(), theme: effectiveTheme(prefs),
      accent: prefs.data.systemAccent ? sysAccent() : null, bio: bioCached, prefs: { ...prefs.data, window: undefined }, backend: gateway.getBackend().origin, packaged: app.isPackaged
    };
  });
  on('bn:ready', () => { rendererReady = true; while (pendingCommands.length) main.webContents.send('bn:command', ...pendingCommands.shift()); poke(); });
  on('bn:poke', () => poke());
  on('bn:theme', (e, t) => {
    if (!['light', 'dark', 'system'].includes(t)) return;
    prefs.data.theme = t; prefs.saveSoon(); nativeTheme.themeSource = t; applyChrome(main, prefs);
  });
  handle('bn:status', () => gateway.status());
  handle('bn:mirror', () => ({ user: mirror.data.user, notes: gateway.overlayNotes() }));
  handle('bn:prefs:get', () => ({ ...prefs.data, window: undefined, backendEffective: gateway.getBackend().origin, version: app.getVersion(), mas: IS_MAS, packaged: app.isPackaged }));
  handle('bn:prefs:set', (e, patch) => {
    const out = {};
    for (const [k, t] of Object.entries(PREF_KEYS)) if (patch && typeof patch[k] === t) out[k] = patch[k];
    if ('backend' in out) { const b = out.backend ? normalizeBackend(out.backend) : ''; if (out.backend && !b) return { ok: false, error: 'invalid_backend' }; out.backend = b || ''; }
    if ('globalShortcut' in out && !out.globalShortcut.trim()) out.globalShortcut = DEFAULT_SHORTCUT;
    const backendChanged = 'backend' in out && out.backend !== prefs.data.backend;
    Object.assign(prefs.data, out); prefs.save();
    if ('launchAtLogin' in out) applyLogin();
    if ('tray' in out) applyTray();
    if ('globalShortcut' in out) applyShortcut();
    if ('systemAccent' in out) broadcast('bn:accent', prefs.data.systemAccent ? sysAccent() : null);
    if (backendChanged) { if (gateway.getBackend().origin !== mirror.data.backend) { /* different account space: renderer must sign in again */ } win_reload(); }
    return { ok: true };
  });
  const win_reload = () => { if (main && !main.isDestroyed()) main.webContents.reloadIgnoringCache(); };
  on('bn:openExternal', (e, url) => { if (typeof url === 'string' && externalOk(url)) shell.openExternal(url); });
  on('bn:billing:await', () => { billingWatch = Date.now() + 15 * 60 * 1000; });
  on('bn:notify', (e, { title, body }) => { if (Notification.isSupported()) new Notification({ title: String(title).slice(0, 80), body: String(body).slice(0, 200), silent: true }).show(); });
  on('bn:menu-state', () => {});

  handle('bn:bio:available', async () => { bioCached = await bioAvailable(); return bioCached ? biometricLabel() : null; });
  handle('bn:bio:has', (e, id) => !!(secrets.get('bio') || {})[String(id)]);
  handle('bn:bio:save', async (e, id, pw) => { if (!(await bioAvailable()) || typeof pw !== 'string') return false; return secrets.set('bio', { ...(secrets.get('bio') || {}), [String(id)]: pw }); });
  handle('bn:bio:forget', (e, id) => { const b = { ...(secrets.get('bio') || {}) }; delete b[String(id)]; return secrets.set('bio', b); });
  handle('bn:bio:unlock', async (e, id) => {
    if (!(await bioAvailable())) return null;
    const pw = (secrets.get('bio') || {})[String(id)]; if (!pw) return null;
    return (await biometricVerify()) ? pw : null;
  });

  handle('bn:export', (e, p) => exportNote(winOf(e), p));
  handle('bn:file:save', (e, id) => saveAttachment(winOf(e), String(id)));
  on('bn:drag', (e, { title, text }) => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'bestnote-')), file = path.join(dir, `${safeName(title)}.txt`);
    fs.writeFileSync(file, String(text || ''), 'utf8');
    e.sender.startDrag({ file, icon: nativeImage.createFromPath(ICON).resize({ width: 32, height: 32 }) });
  });
  on('bn:share', (e, { title, text }) => {
    const win = winOf(e), t = String(text || ''), nm = String(title || 'Note');
    if (IS_MAC) { new ShareMenu({ texts: [t] }).popup({ window: win }); return; }
    // Windows has no Electron share-sheet API: offer the closest native actions.
    Menu.buildFromTemplate([
      { label: 'Copy Text', click: () => clipboard.writeText(t) },
      { label: 'Send by Email…', click: () => shell.openExternal(`mailto:?subject=${encodeURIComponent(nm)}&body=${encodeURIComponent(t.slice(0, 1800))}`) },
      { label: 'Save as Text…', click: () => exportNote(win, { kind: 'text', title: nm, text: t }) }
    ]).popup({ window: win });
  });
  handle('bn:quick:save', (e, text) => quickSave(text));
  on('bn:quick:close', e => { const w = BrowserWindow.fromWebContents(e.sender); if (w) w.close(); });
  handle('bn:update:check', () => updater && updater.check());
  handle('bn:update:state', () => (updater ? updater.state() : { state: 'idle' }));
  handle('bn:update:install', () => !!(updater && updater.install()));

  /* ---------- app lifecycle ---------- */
  app.on('web-contents-created', (e, c) => {
    c.on('will-navigate', (ev, url) => { if (!url.startsWith(ORIGIN + '/')) { ev.preventDefault(); openExternalSafe(url); } });
    c.on('will-attach-webview', ev => ev.preventDefault());
    c.setWindowOpenHandler(({ url }) => {
      const m = url.startsWith(ORIGIN + '/api/files/') && /^\/api\/files\/([A-Za-z0-9]{8,40})$/.exec(new URL(url).pathname);
      if (m) saveAttachment(BrowserWindow.fromWebContents(c) || main, m[1]); else openExternalSafe(url);
      return { action: 'deny' };
    });
    c.on('context-menu', (ev, p) => {
      if (!p.isEditable && !p.selectionText) return;
      const items = [];
      if (p.isEditable && p.misspelledWord) {
        for (const s of p.dictionarySuggestions.slice(0, 5)) items.push({ label: s, click: () => c.replaceMisspelling(s) });
        if (!p.dictionarySuggestions.length) items.push({ label: 'No Guesses Found', enabled: false });
        items.push({ label: 'Add to Dictionary', click: () => c.session.addWordToSpellCheckerDictionary(p.misspelledWord) }, { type: 'separator' });
      }
      if (p.isEditable) items.push({ role: 'undo' }, { role: 'redo' }, { type: 'separator' }, { role: 'cut' });
      items.push({ role: 'copy' });
      if (p.isEditable) items.push({ role: 'paste' }, { role: 'pasteAndMatchStyle' }, { role: 'selectAll' });
      if (IS_MAC && p.selectionText) items.push({ type: 'separator' }, { label: 'Look Up', click: () => c.showDefinitionForSelection() });
      Menu.buildFromTemplate(items).popup();
    });
  });

  app.whenReady().then(() => {
    const ud = app.getPath('userData');
    // test hook, source runs only: lets safeStorage work on a keyring-less Linux CI box
    if (process.env.BN_TEST === '1' && !app.isPackaged && process.platform === 'linux') safeStorage.setUsePlainTextEncryption?.(true);
    prefs = new JsonStore(path.join(ud, 'prefs.json'), { theme: 'system', backend: '', launchAtLogin: false, tray: true, closeToTray: false, globalShortcut: DEFAULT_SHORTCUT, systemAccent: false, window: {} });
    mirror = new JsonStore(path.join(ud, 'mirror.json'), { user: null, notes: [], backend: '' });
    outbox = new JsonStore(path.join(ud, 'outbox.json'), { ops: [] });
    secrets = new SecretStore(path.join(ud, 'secrets.bin'));
    nativeTheme.themeSource = prefs.data.theme;

    ses = session.fromPartition(PARTITION);
    gateway = new Gateway({ ses, mirror, outbox, secrets, cacheDir: path.join(ud, 'cache', 'files'), getBackend: () => ({ origin: resolveBackend(prefs.data) }), log });

    // hardening
    ses.setPermissionRequestHandler((wc, perm, cb) => cb(perm === 'clipboard-sanitized-write'));
    ses.setPermissionCheckHandler((wc, perm) => perm === 'clipboard-sanitized-write');
    ses.setDevicePermissionHandler(() => false);
    ses.on('will-download', (ev, item) => { if (!/^(blob:|app:)/.test(item.getURL())) ev.preventDefault(); });
    try {
      const want = [...new Set([app.getLocale(), 'en-US', 'el'])].filter(l => ses.availableSpellCheckerLanguages.includes(l));
      if (want.length) ses.setSpellCheckerLanguages(want);
    } catch { /* mac uses the system checker */ }

    ses.protocol.handle(SCHEME, async request => {
      const u = new URL(request.url);
      if (u.host !== HOST) return new Response('Not found', { status: 404 });
      const p = decodeURIComponent(u.pathname);
      let res;
      if (p.startsWith('/api/')) res = await gateway.handle(request);
      else if (p.startsWith('/__print/')) {
        const html = printJobs.get(p.slice(9));
        return html ? new Response(html, { headers: { 'content-type': 'text/html; charset=utf-8', 'content-security-policy': PRINT_CSP } }) : new Response('Not found', { status: 404 });
      } else {
        let file = path.normalize(path.join(ROOT, p === '/' ? 'index.html' : p));
        if (file !== ROOT && !file.startsWith(ROOT + path.sep)) return new Response('Forbidden', { status: 403 });
        if (!fs.existsSync(file) || fs.statSync(file).isDirectory()) { if (path.extname(p)) return new Response('Not found', { status: 404 }); file = path.join(ROOT, 'index.html'); }
        res = await net.fetch(pathToFileURL(file).toString());
      }
      if (res.type === 'error') return res;
      const h = new Headers(res.headers);
      h.set('content-security-policy', CSP); h.set('x-content-type-options', 'nosniff'); h.set('referrer-policy', 'no-referrer');
      if (p.startsWith('/api/')) h.set('cache-control', h.get('cache-control') || 'no-store');
      return new Response(res.body, { status: res.status, headers: h });
    });

    gateway.on('status', s => {
      broadcast('bn:status', s);
      if (IS_WIN && main && !main.isDestroyed()) {
        clearTimeout(progressTimer);
        if (s.state === 'syncing') progressTimer = setTimeout(() => main && !main.isDestroyed() && main.setProgressBar(2, { mode: 'indeterminate' }), 500);
        else main.setProgressBar(-1);
      }
    });
    gateway.on('paywall', why => { broadcast('bn:paywall', why); });
    gateway.on('rejected', r => log('server rejected', r));
    gateway.on('auth-lost', () => broadcast('bn:auth-lost'));

    const doUpdate = () => updater && updater.check();
    buildMenu({ send, checkForUpdates: IS_MAS ? null : doUpdate, showMain, quickNote: openQuick });
    updater = initUpdater(log, st => broadcast('bn:update', st));
    applyTray(); applyShortcut(); applyLogin();
    if (IS_MAC) app.dock.setMenu(Menu.buildFromTemplate([{ label: 'New Note', click: () => send('new-note') }, { label: 'Quick Note', click: openQuick }]));
    if (IS_WIN && app.isPackaged) {
      app.setJumpList([{ type: 'tasks', items: [
        { type: 'task', title: 'New Note', description: 'Create a new note', program: process.execPath, args: '--new-note', iconPath: process.execPath, iconIndex: 0 },
        { type: 'task', title: 'Quick Note', description: 'Capture a thought', program: process.execPath, args: '--quick-note', iconPath: process.execPath, iconIndex: 0 }
      ] }]);
    }
    systemPreferences.on?.('accent-color-changed', () => { if (prefs.data.systemAccent) broadcast('bn:accent', sysAccent()); });
    nativeTheme.on('updated', () => applyChrome(main, prefs));

    const hidden = arg('--hidden') && prefs.data.tray;
    if (!hidden) showMain(); else { showMain(); main.hide(); }
    handleArgs(process.argv);
    gateway.kick();
    syncTimer = setInterval(poke, 60000);

    app.on('activate', () => showMain());
  });

  app.on('window-all-closed', () => {
    if (IS_MAC) return;
    if (prefs.data.tray && prefs.data.closeToTray) return;
    app.quit();
  });
  app.on('before-quit', () => { clearInterval(syncTimer); try { prefs.flush(); prefs.save(); mirror.save(); outbox.save(); } catch { /* shutting down */ } });
  app.on('will-quit', () => globalShortcut.unregisterAll());
}
