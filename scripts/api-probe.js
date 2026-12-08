// Re-verifies API.md against any BestNote backend with a throwaway account:  npm run api:probe -- https://your-host
const base = (process.argv[2] || process.env.BESTNOTE_API || 'https://bestnote-production.up.railway.app').replace(/\/+$/, '');
const email = `probe${Date.now()}@example.com`, password = 'probe-pass-12345';
let cookie = '';
async function call(method, p, body, extra = {}) {
  const res = await fetch(base + p, { method, headers: { 'content-type': 'application/json', origin: base, ...(cookie ? { cookie } : {}), ...extra }, body: body === undefined ? undefined : typeof body === 'string' ? body : JSON.stringify(body) });
  const sc = res.headers.get('set-cookie'); if (sc && sc.startsWith('sid=') && !sc.startsWith('sid=;')) cookie = sc.split(';')[0];
  let data = null; try { data = await res.json(); } catch { /* not json */ }
  console.log(`${method} ${p} -> ${res.status}`, JSON.stringify(data).slice(0, 220));
  return { status: res.status, data };
}
const now = Date.now(), n = { id: 'probe' + now.toString(36), title: 'probe', body: '', color: 0, pinned: false, folder: '', deleted: 0, created: now, updated: now };
await call('POST', '/api/signup', { email, password, name: 'Probe' });
await call('GET', '/api/me');
await call('PUT', `/api/notes/${n.id}`, n);
await call('GET', '/api/notes');
await call('POST', '/api/sync', { notes: [{ ...n, title: 'probe2', updated: now + 1 }], deleted: [] });
await call('PUT', '/api/settings', { theme: 'dark' });
await call('GET', '/api/shares');
await call('POST', '/api/sync', { notes: [], deleted: [n.id] });
await call('DELETE', '/api/account', { password });
