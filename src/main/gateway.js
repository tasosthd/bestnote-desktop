import { EventEmitter } from 'node:events';
import fs from 'node:fs';
import path from 'node:path';

const PASS_HEADERS = ['content-type', 'x-file-name'];
const OUT_HEADERS = ['content-type', 'content-disposition', 'cache-control', 'content-length'];
const json = (status, obj, extra) => new Response(JSON.stringify(obj), { status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', ...extra } });
const netError = () => Response.error();
const sleep = ms => new Promise(r => setTimeout(r, ms));

/**
 * Everything the renderer asks of the backend goes through here (renderer fetch('/api/..') -> app:// protocol -> main).
 *  - requests carry the backend Origin and the `sid` cookie from the persistent session partition
 *  - note/settings writes are written to a durable outbox FIRST, then pushed with exponential backoff
 *  - 401 triggers a silent re-login with safeStorage credentials
 *  - offline reads are served from the local mirror
 * Nothing is removed from the outbox until the server answered 2xx (or permanently rejected it).
 */
export class Gateway extends EventEmitter {
  constructor({ ses, mirror, outbox, secrets, getBackend, cacheDir, log = () => {} }) {
    super();
    Object.assign(this, { ses, mirror, outbox, secrets, getBackend, cacheDir, log });
    this.online = true; this.flushing = false; this.inflightSync = 0; this.timer = null;
    this.reloginP = null; this.authLost = false; this.lastSync = 0;
    fs.mkdirSync(cacheDir, { recursive: true });
  }

  /* ---------- status ---------- */
  get pending() { return this.outbox.data.ops.length; }
  status() {
    const state = !this.online ? 'offline' : (this.flushing || this.inflightSync > 0 || this.pending > 0) ? 'syncing' : 'synced';
    return { state, pending: this.pending, lastSync: this.lastSync, authLost: this.authLost };
  }
  emitStatus() {
    const s = this.status();
    if (!this._last || this._last.state !== s.state || this._last.pending !== s.pending || this._last.authLost !== s.authLost) { this._last = s; this.emit('status', s); }
  }
  setOnline(v) { if (this.online !== v) { this.online = v; this.log('online=', v); if (v) this.kick(); } this.emitStatus(); }

  /* ---------- low level ---------- */
  async raw(method, pathQuery, { headers = {}, body } = {}) {
    const { origin } = this.getBackend();
    try {
      const res = await this.ses.fetch(origin + pathQuery, {
        method, headers: { ...headers, Origin: origin }, body: body && body.length ? body : undefined,
        credentials: 'include', redirect: 'manual'
      });
      this.setOnline(true);
      return res;
    } catch (e) {
      this.log('network error', method, pathQuery, e.message);
      this.setOnline(false);
      return null;
    }
  }

  async relogin() {
    if (this.reloginP) return this.reloginP;
    this.reloginP = (async () => {
      const c = this.secrets.get('login');
      if (!c || c.backend !== this.getBackend().origin) return false;
      const res = await this.raw('POST', '/api/login', { headers: { 'content-type': 'application/json' }, body: Buffer.from(JSON.stringify({ email: c.email, password: c.password })) });
      if (!res) return false;
      if (res.ok) { this.authLost = false; return true; }
      if (res.status === 401) { this.secrets.set('login', undefined); }
      return false;
    })().finally(() => { this.reloginP = null; });
    return this.reloginP;
  }

  /** request with one silent re-login on 401 */
  async authed(method, pathQuery, opts) {
    let res = await this.raw(method, pathQuery, opts);
    if (res && res.status === 401 && await this.relogin()) res = await this.raw(method, pathQuery, opts);
    if (res && res.status === 401) { this.authLost = true; this.emit('auth-lost'); this.emitStatus(); }
    return res;
  }

  async relay(res) {
    const headers = {};
    for (const h of OUT_HEADERS) { const v = res.headers.get(h); if (v) headers[h] = v; }
    delete headers['content-length'];
    return new Response([204, 205, 304].includes(res.status) ? null : await res.arrayBuffer(), { status: res.status, headers });
  }

  /* ---------- protocol entry ---------- */
  async handle(request) {
    const u = new URL(request.url), p = u.pathname, m = request.method.toUpperCase();
    const body = m === 'GET' || m === 'HEAD' ? null : Buffer.from(await request.arrayBuffer());
    const headers = {};
    for (const h of PASS_HEADERS) { const v = request.headers.get(h); if (v) headers[h] = v; }
    const pq = p + u.search;
    let mm;

    // durable, write-ahead mutations
    if (m === 'PUT' && (mm = p.match(/^\/api\/notes\/([^/]+)$/))) return this.queue(`note:${decodeURIComponent(mm[1])}`, 'PUT', p, body);
    if (m === 'DELETE' && (mm = p.match(/^\/api\/notes\/([^/]+)$/))) return this.queue(`note:${decodeURIComponent(mm[1])}`, 'DELETE', p, null);
    if (m === 'PUT' && p === '/api/settings') return this.queue('settings', 'PUT', p, body);

    if (p === '/api/logout' && m === 'POST') return this.logout(u.searchParams.get('force') === '1');

    if ((p === '/api/login' || p === '/api/signup') && m === 'POST') {
      const res = await this.raw(m, pq, { headers, body });
      if (!res) return netError();
      const out = await this.relay(res.clone());
      if (res.ok) {
        try {
          const b = JSON.parse(body.toString('utf8')), j = await res.clone().json();
          this.secrets.set('login', { email: String(b.email).trim().toLowerCase(), password: String(b.password), backend: this.getBackend().origin });
          this.mirror.data.user = j.user; this.mirror.data.backend = this.getBackend().origin; this.mirror.saveSoon();
          this.authLost = false; this.kick();
        } catch { /* credentials could not be stored; session cookie still works */ }
      }
      return out;
    }

    if (m === 'PUT' && /^\/api\/notes\/[^/]+\/share$/.test(p)) await this.flush();   // the server must know the note first

    const isSync = p === '/api/sync';
    if (isSync) { this.inflightSync++; this.emitStatus(); }
    let res;
    try { res = await this.authed(m, pq, { headers, body }); }
    finally { if (isSync) { this.inflightSync--; } }
    this.emitStatus();

    if (!res) return this.offlineFallback(m, p);
    if (res.ok) this.learn(m, p, res.clone());
    if (res.status === 402 && isSync) this.emit('paywall', 'limit');
    if (res.ok && m === 'GET' && /^\/api\/files\/[A-Za-z0-9]+$/.test(p)) { const copy = res.clone(); this.cacheFile(p, copy).catch(() => {}); }
    return this.relay(res);
  }

  /** Keep the on-disk mirror in step with what the server confirmed. */
  async learn(m, p, res) {
    try {
      if (m === 'GET' && p === '/api/me') { this.mirror.data.user = (await res.json()).user; this.mirror.saveSoon(); }
      else if ((m === 'GET' && p === '/api/notes') || (m === 'POST' && p === '/api/sync')) {
        this.setMirrorNotes((await res.json()).notes || []); this.lastSync = Date.now(); this.emitStatus();
      }
    } catch { /* body was not JSON; ignore */ }
  }

  async offlineFallback(m, p) {
    if (m === 'GET' && p === '/api/me' && this.mirror.data.user) return json(200, { user: this.mirror.data.user }, { 'x-bn-offline': '1' });
    if (m === 'GET' && p === '/api/notes' && this.mirror.data.user) return json(200, { notes: this.overlayNotes() }, { 'x-bn-offline': '1' });
    if (m === 'GET' && /^\/api\/files\/[A-Za-z0-9]+$/.test(p)) { const c = this.readCachedFile(p); if (c) return c; }
    return netError();   // renderer's fetch rejects -> its own offline path; nothing is dropped
  }

  /* ---------- mirror ---------- */
  overlayNotes() {
    const map = new Map(this.mirror.data.notes.map(n => [n.id, n]));
    for (const op of this.outbox.data.ops) {
      if (!op.key.startsWith('note:')) continue;
      const id = op.key.slice(5);
      if (op.method === 'DELETE') map.delete(id);
      else { try { const n = JSON.parse(op.body); map.set(id, { ...n, id }); } catch { /* skip */ } }
    }
    return [...map.values()].sort((a, b) => b.updated - a.updated);
  }
  setMirrorNotes(notes) { this.mirror.data.notes = notes; this.mirror.saveSoon(); }

  /* ---------- outbox ---------- */
  queue(key, method, p, body) {
    const ops = this.outbox.data.ops, i = ops.findIndex(o => o.key === key);
    const op = { key, method, path: p, body: body ? body.toString('utf8') : null, ts: Date.now(), tries: 0, next: 0 };
    if (i >= 0) ops[i] = op; else ops.push(op);
    this.outbox.save();                      // write-ahead, synchronous: survives a crash right after the UI said "saved"
    this.emitStatus();
    queueMicrotask(() => this.kick());
    return json(200, { ok: true, queued: true });
  }
  async enqueueNote(note) {                   // used by the quick-note window
    const n = { color: 0, pinned: false, folder: '', deleted: 0, ...note };
    this.queue(`note:${n.id}`, 'PUT', `/api/notes/${encodeURIComponent(n.id)}`, Buffer.from(JSON.stringify(n)));
  }
  kick() { if (!this.flushing) this.flush().catch(e => this.log('flush', e.message)); }

  async flush() {
    if (this.flushing) return;
    this.flushing = true; this.emitStatus();
    let wait = 0;
    try {
      for (const op of [...this.outbox.data.ops]) {
        if (op.blocked || op.next > Date.now()) { if (!op.blocked) wait = Math.max(wait, op.next - Date.now()); continue; }
        const live = this.outbox.data.ops.find(o => o.key === op.key);
        if (live !== op) continue;           // superseded while flushing; the newer op is picked up next round
        const res = await this.authed(op.method, op.path, { headers: { 'content-type': 'application/json' }, body: op.body ? Buffer.from(op.body) : undefined });
        if (!res || res.status >= 500 || res.status === 429) {
          op.tries++; op.next = Date.now() + Math.min(300000, 1000 * 2 ** Math.min(op.tries, 9)) * (0.75 + Math.random() * 0.5);
          wait = op.next - Date.now(); this.outbox.save(); break;
        }
        if (res.status === 401) break;       // credentials gone: keep everything, user must sign in again
        if (res.status === 402) { op.blocked = 'paywall'; this.outbox.save(); this.emit('paywall', 'limit'); continue; }
        if (!res.ok) this.emit('rejected', { key: op.key, status: res.status });
        if (this.outbox.data.ops.find(o => o.key === op.key) === op) {
          this.outbox.data.ops = this.outbox.data.ops.filter(o => o !== op);
        }
        this.outbox.save();
        this.lastSync = Date.now();
      }
    } finally {
      this.flushing = false; this.emitStatus();
    }
    clearTimeout(this.timer);
    if (wait > 0) this.timer = setTimeout(() => this.kick(), Math.min(wait, 300000) + 50);
  }
  unblockPaywall() { let c = 0; for (const o of this.outbox.data.ops) if (o.blocked) { delete o.blocked; c++; } if (c) { this.outbox.save(); this.kick(); } }

  async logout(force) {
    await this.flush();
    if (this.pending && !force) return json(409, { error: 'unsynced' });
    const res = await this.raw('POST', '/api/logout', {});
    this.secrets.set('login', undefined);
    this.outbox.data.ops = []; this.outbox.save();
    Object.assign(this.mirror.data, { user: null, notes: [] }); this.mirror.save();
    for (const f of fs.readdirSync(this.cacheDir)) fs.rmSync(path.join(this.cacheDir, f), { force: true });
    this.emitStatus();
    return res ? json(200, { ok: true }) : json(200, { ok: true, offline: true });
  }

  /* ---------- attachment cache (so images still show offline) ---------- */
  async cacheFile(p, res) {
    const id = p.split('/').pop(), buf = Buffer.from(await res.arrayBuffer());
    if (buf.length > 12 * 1024 * 1024) return;
    const meta = {}; for (const h of OUT_HEADERS) { const v = res.headers.get(h); if (v && h !== 'content-length') meta[h] = v; }
    fs.writeFileSync(path.join(this.cacheDir, id), buf); fs.writeFileSync(path.join(this.cacheDir, id + '.json'), JSON.stringify(meta));
    const files = fs.readdirSync(this.cacheDir).filter(f => !f.endsWith('.json')).map(f => ({ f, s: fs.statSync(path.join(this.cacheDir, f)) }));
    let total = files.reduce((t, x) => t + x.s.size, 0);
    for (const x of files.sort((a, b) => a.s.atimeMs - b.s.atimeMs)) { if (total < 300 * 1024 * 1024) break; total -= x.s.size; fs.rmSync(path.join(this.cacheDir, x.f), { force: true }); fs.rmSync(path.join(this.cacheDir, x.f + '.json'), { force: true }); }
  }
  readCachedFile(p) {
    const id = p.split('/').pop();
    try {
      const buf = fs.readFileSync(path.join(this.cacheDir, id)), meta = JSON.parse(fs.readFileSync(path.join(this.cacheDir, id + '.json'), 'utf8'));
      return new Response(buf, { status: 200, headers: meta });
    } catch { return null; }
  }
  /** Download an attachment's bytes through the authenticated session (for Save As). */
  async fetchFile(id) {
    if (!/^[A-Za-z0-9]{8,40}$/.test(id)) throw new Error('bad id');
    const res = await this.authed('GET', `/api/files/${id}`, {});
    if (!res || !res.ok) { const c = this.readCachedFile(`/api/files/${id}`); if (c) return { buf: Buffer.from(await c.arrayBuffer()), disposition: c.headers.get('content-disposition') || '' }; throw new Error('unavailable'); }
    return { buf: Buffer.from(await res.arrayBuffer()), disposition: res.headers.get('content-disposition') || '' };
  }

  /** Refresh the account (plan changes after Stripe). */
  async me() {
    const res = await this.authed('GET', '/api/me', {});
    if (!res || !res.ok) return null;
    const j = await res.json(); this.mirror.data.user = j.user; this.mirror.saveSoon(); return j.user;
  }
  async json(method, p, obj) {
    const res = await this.authed(method, p, { headers: { 'content-type': 'application/json' }, body: obj ? Buffer.from(JSON.stringify(obj)) : undefined });
    if (!res) return { ok: false, status: 0 };
    let data = null; try { data = await res.json(); } catch { /* none */ }
    return { ok: res.ok, status: res.status, data };
  }
  async waitIdle(ms = 5000) { const t = Date.now(); while (this.flushing && Date.now() - t < ms) await sleep(30); }
}
