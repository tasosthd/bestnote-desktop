import { test, expect } from '@playwright/test';
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path';
import { startServer } from '../scripts/test-server.js';
import { launchApp } from './helpers/launch.js';

test('in-app update card: ready -> Later, progress, up to date, and the disabled build message', async () => {
  const PORT = 3960 + Math.floor(Math.random() * 30), API = `http://127.0.0.1:${PORT}`;
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'bn-up-'));
  const server = await startServer({ port: PORT, dataDir: path.join(tmp, 's') });
  const app = await launchApp({ api: API, userData: path.join(tmp, 'u') });
  try {
    const page = await app.firstWindow();
    await page.waitForSelector('#auth:not([hidden])');
    await page.click('#authTabs [data-m=signup]');
    await page.fill('#aName', 'U'); await page.fill('#aEmail', `u${Date.now()}@x.com`); await page.fill('#aPw', 'pass-12345-x');
    await page.click('#aSubmit'); await page.waitForSelector('#auth', { state: 'hidden' });
    const send = st => app.evaluate(({ BrowserWindow }, s) => BrowserWindow.getAllWindows().forEach(w => w.webContents.send('bn:update', s)), st);
    const card = page.locator('#bnUpd');

    await send({ state: 'downloading', manual: false, version: '9.9.9', percent: 10 });
    await expect(card).toBeHidden();                       // background download stays silent
    await send({ state: 'downloading', manual: true, version: '9.9.9', percent: 42 });
    await expect(card).toContainText('42%');
    await send({ state: 'ready', manual: false, version: '9.9.9' });   // ready always shows, even from a background check
    await expect(card).toContainText('BestNote 9.9.9');
    await expect(card.getByRole('button', { name: 'Restart now' })).toBeVisible();
    await card.getByRole('button', { name: 'Later' }).click();
    await expect(card).toContainText('install when you quit');
    await send({ state: 'ready', manual: false, version: '9.9.9' });   // dismissed version does not nag again
    await expect(card).toBeHidden();
    await send({ state: 'none', manual: true, version: '1.0.0' });
    await expect(card).toContainText('up to date');
    await send({ state: 'error', manual: true, message: 'boom' });
    await expect(card).toContainText('Could not check');

    // dev builds have the updater off: the settings button must say so instead of a native dialog
    await page.click('#goSettings');
    await page.getByRole('button', { name: 'Check for updates' }).click();
    await expect(card).toContainText('disabled in this build');
  } finally { await app.close().catch(() => {}); await server.stop(); }
});
