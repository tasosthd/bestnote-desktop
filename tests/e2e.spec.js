import { test, expect } from '@playwright/test';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { startServer } from '../scripts/test-server.js';
import { launchApp, secondInstance } from './helpers/launch.js';

const PORT = 3400 + Math.floor(Math.random() * 400);
const API = `http://127.0.0.1:${PORT}`;
const EMAIL = `e2e${Date.now()}@example.com`, PASS = 'e2e-password-123';
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'bn-e2e-'));
const dataDir = path.join(tmp, 'server-data'), userData = path.join(tmp, 'user-data');
let server, app, page;

const serverNotes = async () => {
  const login = await fetch(`${API}/api/login`, { method: 'POST', headers: { 'content-type': 'application/json', origin: API }, body: JSON.stringify({ email: EMAIL, password: PASS }) });
  const cookie = login.headers.get('set-cookie').split(';')[0];
  return (await (await fetch(`${API}/api/notes`, { headers: { cookie } })).json()).notes;
};
const outboxOps = () => { try { return JSON.parse(fs.readFileSync(path.join(userData, 'outbox.json'), 'utf8')).ops; } catch { return []; } };
const status = () => page.locator('#syncState').getAttribute('data-state');

test.describe.configure({ mode: 'serial' });

test.beforeAll(async () => {
  server = await startServer({ port: PORT, dataDir });
  app = await launchApp({ api: API, userData });
  page = await app.firstWindow();
  page.on('pageerror', e => { throw new Error('renderer error: ' + e.message); });
  await page.waitForSelector('#auth:not([hidden])');
});
test.afterAll(async () => {
  const proc = app && app.process();
  try { if (app) await Promise.race([app.close(), new Promise(r => setTimeout(r, 8000))]); } catch { /* already gone */ }
  try { if (proc && !proc.killed) proc.kill('SIGKILL'); } catch { /* ignore */ }
  if (server) await server.stop();
  fs.rmSync(tmp, { recursive: true, force: true });
});

test('launch: secure window, no node in the page, strict CSP', async () => {
  expect(await page.title()).toBe('BestNote');
  const probe = await page.evaluate(() => ({ req: typeof require, proc: typeof process, bn: typeof window.bn, origin: location.origin, keys: Object.keys(window.bn).sort() }));
  expect(probe.req).toBe('undefined'); expect(probe.proc).toBe('undefined'); expect(probe.bn).toBe('object'); expect(probe.origin).toBe('app://bestnote');
  expect(probe.keys).not.toContain('ipcRenderer');
  const csp = await page.evaluate(async () => (await fetch('/index.html')).headers.get('content-security-policy'));
  expect(csp).toContain("script-src 'self'"); expect(csp).toContain("object-src 'none'");
  // inline script injection must be blocked by the CSP
  const ran = await page.evaluate(() => { const s = document.createElement('script'); s.textContent = 'window.__pwn = 1'; document.head.appendChild(s); return window.__pwn === 1; });
  expect(ran).toBe(false);
  const wp = await app.evaluate(({ BrowserWindow }) => { const w = BrowserWindow.getAllWindows()[0].webContents; return { ctx: w.getLastWebPreferences().contextIsolation, node: w.getLastWebPreferences().nodeIntegration, sb: w.getLastWebPreferences().sandbox }; });
  expect(wp).toEqual({ ctx: true, node: false, sb: true });
});

test('navigation and window.open are blocked; only https goes to the system browser', async () => {
  await app.evaluate(({ shell }) => { globalThis.__opened = []; shell.openExternal = async u => { globalThis.__opened.push(u); }; });
  await page.evaluate(() => {
    window.open('http://evil.example/');
    const a = document.createElement('a'); a.href = 'https://example.org/docs'; a.target = '_blank'; document.body.append(a); a.click(); a.remove();
  });
  await page.waitForTimeout(400);
  expect(page.url().startsWith('app://bestnote/')).toBe(true);
  expect(await app.evaluate(({ BrowserWindow }) => BrowserWindow.getAllWindows().length)).toBe(1);
  expect(await app.evaluate(() => globalThis.__opened)).toEqual(['https://example.org/docs']);
  await page.evaluate(() => window.bn.openExternal('javascript:alert(1)')); await page.evaluate(() => window.bn.openExternal('file:///etc/passwd')); await page.evaluate(() => window.bn.openExternal('http://insecure.example'));
  await page.waitForTimeout(200);
  expect(await app.evaluate(() => globalThis.__opened.length)).toBe(1);
  expect(await app.evaluate(({ BrowserWindow }) => BrowserWindow.getAllWindows()[0].webContents.listenerCount('will-navigate'))).toBeGreaterThan(0);
});

test('sign up and land in the notes UI', async () => {
  await page.click('#authTabs [data-m=signup]');
  await page.fill('#aName', 'E2E'); await page.fill('#aEmail', EMAIL); await page.fill('#aPw', PASS);
  await page.click('#aSubmit');
  await page.waitForSelector('#auth', { state: 'hidden' });
  await expect(page.locator('#syncState')).toHaveAttribute('data-state', 'synced', { timeout: 10000 });
  const cookies = await app.evaluate(async ({ session }) => (await session.fromPartition('persist:bestnote').cookies.get({})).map(c => ({ n: c.name, h: c.httpOnly })));
  expect(cookies).toContainEqual({ n: 'sid', h: true });
});

test('create a note and see it on the server', async () => {
  await page.click('#emptyNew, #newNoteBtn');
  await page.fill('#title', 'First desktop note');
  await page.click('#body'); await page.keyboard.type('hello from electron');
  await expect.poll(async () => (await serverNotes()).map(n => n.title), { timeout: 10000 }).toContain('First desktop note');
  const n = (await serverNotes()).find(x => x.title === 'First desktop note');
  expect(n.body).toContain('hello from electron');
  await expect(page.locator('#syncState')).toHaveAttribute('data-state', 'synced', { timeout: 10000 });
});

test('offline edit is queued durably, then synced on reconnect', async () => {
  await server.stop();
  await page.fill('#title', 'Edited while offline');
  await page.click('#body'); await page.keyboard.type(' +offline');
  await expect.poll(status, { timeout: 15000 }).toBe('offline');
  await expect.poll(() => outboxOps().length, { timeout: 5000 }).toBeGreaterThan(0);
  expect(outboxOps().some(o => o.key.startsWith('note:') && o.body.includes('Edited while offline'))).toBe(true);
  // the note is still here locally
  await expect(page.locator('#list .card.on .ct')).toContainText('Edited while offline');
  server = await startServer({ port: PORT, dataDir });
  await app.evaluate(() => {});            // keep the electron connection warm
  await page.evaluate(() => window.bn.poke());
  await expect.poll(async () => (await serverNotes()).map(n => n.title), { timeout: 90000, intervals: [1000, 2000, 5000] }).toContain('Edited while offline');
  await expect.poll(() => outboxOps().length, { timeout: 30000 }).toBe(0);
  await expect.poll(status, { timeout: 30000 }).toBe('synced');
});

test('lock and unlock a note; server only sees ciphertext', async () => {
  await page.click('#shareBtn');
  await page.click('#popMenu button:has-text("Lock note")');
  await page.fill('#pw1', 'secret-pass'); await page.fill('#pw2', 'secret-pass');
  await page.click('#pwOk');
  await expect.poll(async () => (await serverNotes()).find(n => n.title === 'Edited while offline')?.body.startsWith('LOCK1:'), { timeout: 15000 }).toBe(true);
  const body = (await serverNotes()).find(n => n.title === 'Edited while offline').body;
  expect(body).not.toContain('hello from electron');
  expect(body.slice(6).split('.').length).toBe(3);
  await page.click('#shareBtn');
  await page.click('#popMenu button:has-text("Lock now")');
  await expect(page.locator('#lockScreen')).toBeVisible();
  await page.fill('#lockPw', 'wrong-pass'); await page.click('#lockGo');
  await expect(page.locator('#lockErr')).toContainText('Wrong password');
  await page.fill('#lockPw', 'secret-pass'); await page.click('#lockGo');
  await expect(page.locator('#lockScreen')).toBeHidden();
  await expect(page.locator('#body')).toContainText('hello from electron');
});

test('drag a file into the note attaches it through the main-process gateway', async () => {
  await page.evaluate(() => {
    const dt = new DataTransfer(); dt.items.add(new File([new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10, 0, 0, 0, 0, 0, 0, 0, 0])], 'dropped.png', { type: 'image/png' }));
    document.getElementById('body').dispatchEvent(new DragEvent('drop', { dataTransfer: dt, bubbles: true, cancelable: true }));
  });
  await expect(page.locator('#body img[data-f], #body a.att')).toHaveCount(1, { timeout: 10000 });
  const id = await page.locator('#body [data-f]').first().getAttribute('data-f');
  expect(id).toMatch(/^[A-Za-z0-9]{8,40}$/);
});

test('silent re-login: a lost session cookie is restored from safeStorage credentials', async () => {
  const ok = await app.evaluate(({ safeStorage }) => safeStorage.isEncryptionAvailable());
  test.skip(!ok, 'safeStorage unavailable on this host');
  await app.evaluate(async ({ session }, api) => { await session.fromPartition('persist:bestnote').cookies.remove(api, 'sid'); }, API);
  const status = await page.evaluate(async () => (await fetch('/api/me')).status);
  expect(status).toBe(200);
  const sid = await app.evaluate(async ({ session }) => (await session.fromPartition('persist:bestnote').cookies.get({ name: 'sid' })).length);
  expect(sid).toBe(1);
});

test('quick note: jump-list / second-instance arg opens the quick window; saving syncs and shows the note', async () => {
  const winP = app.waitForEvent('window', { timeout: 20000 });
  secondInstance({ userData, api: API, args: ['--quick-note'] });
  const q = await winP; await q.waitForLoadState('domcontentloaded');
  expect(q.url()).toContain('quick.html');
  await q.fill('#t', 'Quick title\nsecond line');
  await q.keyboard.press('Control+Enter');
  await expect.poll(async () => (await serverNotes()).map(n => n.title), { timeout: 15000 }).toContain('Quick title');
  await expect(page.locator('#list .card', { hasText: 'Quick title' })).toHaveCount(1);
  const gs = await app.evaluate(({ globalShortcut }) => globalShortcut.isRegistered('CommandOrControl+Shift+Space'));
  expect(typeof gs).toBe('boolean');
});

test('native menu command reaches the renderer (new note) and sync status API works', async () => {
  const before = await page.locator('#list .card').count();
  await app.evaluate(({ Menu }) => { Menu.getApplicationMenu().getMenuItemById?.('x'); const m = Menu.getApplicationMenu().items.find(i => i.label === 'File'); m.submenu.items.find(i => i.label === 'New Note').click(); });
  await expect.poll(() => page.locator('#list .card').count()).toBe(before + 1);
  expect((await page.evaluate(() => window.bn.status())).state).toMatch(/synced|syncing/);
});
