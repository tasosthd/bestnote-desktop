import { test, expect } from '@playwright/test';
import http from 'node:http';
import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { startServer } from '../scripts/test-server.js';
import { launchApp } from './helpers/launch.js';

const PORT = 3900 + Math.floor(Math.random() * 90), STRIPE_PORT = PORT + 100;
const API = `http://127.0.0.1:${PORT}`, WH = 'whsec_test';
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'bn-bill-'));
let server, stripe, app, page;

test.beforeAll(async () => {
  stripe = http.createServer((req, res) => { req.resume(); req.on('end', () => { res.setHeader('content-type', 'application/json'); res.end(JSON.stringify({ url: 'https://checkout.stripe.com/c/pay/cs_test_123' })); }); });
  await new Promise(r => stripe.listen(STRIPE_PORT, '127.0.0.1', r));
  server = await startServer({ port: PORT, dataDir: path.join(tmp, 'srv'), env: { STRIPE_SECRET_KEY: 'sk_test_x', STRIPE_PRICE_ID: 'price_test', STRIPE_WEBHOOK_SECRET: WH, STRIPE_API_BASE: `http://127.0.0.1:${STRIPE_PORT}`, APP_URL: API } });
  app = await launchApp({ api: API, userData: path.join(tmp, 'ud') });
  page = await app.firstWindow(); await page.waitForSelector('#auth:not([hidden])');
});
test.afterAll(async () => {
  const proc = app && app.process();
  try { if (app) await Promise.race([app.close(), new Promise(r => setTimeout(r, 8000))]); } catch { /* gone */ }
  try { if (proc && !proc.killed) proc.kill('SIGKILL'); } catch { /* ignore */ }
  if (server) await server.stop(); if (stripe) stripe.close();
  fs.rmSync(tmp, { recursive: true, force: true });
});

test('free plan: Upgrade opens Stripe Checkout in the system browser, then the plan refreshes after payment', async () => {
  await page.click('#authTabs [data-m=signup]'); await page.fill('#aEmail', 'pay@example.com'); await page.fill('#aPw', 'pay-password-1'); await page.click('#aSubmit');
  await page.waitForSelector('#auth', { state: 'hidden' });
  await app.evaluate(({ shell }) => { globalThis.__opened = []; shell.openExternal = async u => { globalThis.__opened.push(u); }; });
  await page.evaluate(() => { location.hash = '#settings'; });
  await expect(page.locator('#planName')).toHaveText('Free');
  await page.click('#planBtn'); await page.click('#payGo');
  await expect.poll(() => app.evaluate(() => globalThis.__opened)).toEqual(['https://checkout.stripe.com/c/pay/cs_test_123']);
  // "pay": deliver the signed webhook the way Stripe would
  const me = await page.evaluate(async () => (await (await fetch('/api/me')).json()).user.id);
  const raw = JSON.stringify({ type: 'checkout.session.completed', data: { object: { client_reference_id: me, mode: 'subscription', customer: 'cus_1', subscription: 'sub_1' } } });
  const t = Math.floor(Date.now() / 1000), sig = crypto.createHmac('sha256', WH).update(`${t}.${raw}`).digest('hex');
  const r = await fetch(`${API}/api/stripe/webhook`, { method: 'POST', headers: { 'stripe-signature': `t=${t},v1=${sig}`, 'content-type': 'application/json' }, body: raw });
  expect(r.status).toBe(200);
  // coming back from the browser: deep link return, as the bestnote:// handler would
  await app.evaluate(({ BrowserWindow }) => BrowserWindow.getAllWindows()[0].emit('focus'));
  await expect(page.locator('#planName')).toHaveText('Pro', { timeout: 15000 });
  await expect(page.locator('#toast')).toContainText('Pro');
});
