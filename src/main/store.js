import fs from 'node:fs';
import path from 'node:path';
import { safeStorage } from 'electron';

/** Small JSON file with atomic writes (tmp + rename) and corruption quarantine. */
export class JsonStore {
  constructor(file, defaults) {
    this.file = file;
    this.data = structuredClone(defaults);
    this.timer = null;
    fs.mkdirSync(path.dirname(file), { recursive: true });
    try {
      Object.assign(this.data, JSON.parse(fs.readFileSync(file, 'utf8')));
    } catch (e) {
      if (e.code !== 'ENOENT') { try { fs.renameSync(file, `${file}.corrupt-${Date.now()}`); } catch { /* ignore */ } }
    }
  }
  save() {
    clearTimeout(this.timer); this.timer = null;
    const tmp = `${this.file}.tmp`;
    fs.writeFileSync(tmp, JSON.stringify(this.data));
    fs.renameSync(tmp, this.file);
  }
  saveSoon(ms = 400) {
    if (this.timer) return;
    this.timer = setTimeout(() => { this.timer = null; try { this.save(); } catch (e) { console.error('[store]', e.message); } }, ms);
  }
  flush() { if (this.timer) this.save(); }
}

/** Secrets (re-login credentials, per-note biometric passwords) encrypted with safeStorage: Keychain on macOS, DPAPI on Windows. */
export class SecretStore {
  constructor(file) { this.file = file; this.cache = null; }
  get available() { try { return safeStorage.isEncryptionAvailable(); } catch { return false; } }
  read() {
    if (this.cache) return this.cache;
    if (!this.available) return (this.cache = {});
    try { this.cache = JSON.parse(safeStorage.decryptString(fs.readFileSync(this.file))); } catch { this.cache = {}; }
    return this.cache;
  }
  write(obj) {
    this.cache = obj;
    if (!this.available) return false;
    const tmp = `${this.file}.tmp`;
    fs.writeFileSync(tmp, safeStorage.encryptString(JSON.stringify(obj)));
    fs.renameSync(tmp, this.file);
    return true;
  }
  get(k) { return this.read()[k]; }
  set(k, v) { const o = { ...this.read() }; if (v === undefined) delete o[k]; else o[k] = v; return this.write(o); }
}
