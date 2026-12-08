import { test, expect } from '@playwright/test';
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path';
import { startServer } from '../scripts/test-server.js';
import { launchApp } from './helpers/launch.js';

// The Windows/macOS unified toolbar, exercised on the Linux test host by faking the platform (source runs only).
for (const plat of ['win32', 'darwin']) {
  test(`${plat}: unified toolbar navigates notes, toggles the sidebar, and the title has no focus box`, async () => {
    const PORT = 3950 + Math.floor(Math.random() * 40), API = `http://127.0.0.1:${PORT}`;
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'bn-tb-'));
    const server = await startServer({ port: PORT, dataDir: path.join(tmp, 's') });
    const app = await launchApp({ api: API, userData: path.join(tmp, 'u'), extraEnv: { BN_FAKE_PLATFORM: plat } });
    try {
      const page = await app.firstWindow();
      await page.waitForSelector('#auth:not([hidden])');
      await page.click('#authTabs [data-m=signup]');
      await page.fill('#aName', 'T'); await page.fill('#aEmail', `t${Date.now()}@x.com`); await page.fill('#aPw', 'pass-12345-x');
      await page.click('#aSubmit'); await page.waitForSelector('#auth', { state: 'hidden' });
      for (const t of ['Alpha note', 'Beta note']) { await page.click('#dnew'); await page.fill('#title', t); }
      await expect(page.locator('#dtitle')).toHaveText('Beta note');
      await expect(page.locator('#dback')).toBeEnabled();
      await page.click('#dback');
      await expect(page.locator('#dtitle')).toHaveText('Alpha note');
      await expect(page.locator('#dfwd')).toBeEnabled();
      await page.click('#dfwd');
      await expect(page.locator('#dtitle')).toHaveText('Beta note');
      await page.click('#dside');
      await expect(page.locator('#app')).toHaveAttribute('data-side', 'closed');
      await page.click('#dside');
      await page.click('#title');
      expect(await page.$eval('#title', e => getComputedStyle(e).outlineStyle)).toBe('none');
      expect(await page.$eval('#body, .ed-body, .rt', e => getComputedStyle(e).outlineStyle).catch(() => 'none')).toBe('none');
    } finally { await app.close().catch(() => {}); await server.stop(); }
  });
}
