// Copies the vendored web UI (web/ = tasosthd/bestnote public/) into app/renderer and applies the desktop patches.
// Every patch asserts its anchor matches exactly the expected number of times, so an upstream change breaks the build loudly
// instead of shipping a half-wired UI. Run `npm run web:update` to pull the newest public/ from GitHub.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const SRC = path.resolve(ROOT, process.env.WEB_PUBLIC || 'web');
const OUT = path.join(ROOT, 'app', 'renderer');
const OVERLAY = path.join(ROOT, 'overlay');
const SKIP = new Set(['sw.js', 'manifest.webmanifest', 'share.html', 'share.js', 'share.css']);

function rep(src, from, to, times = 1, label = from.slice(0, 50)) {
  const n = src.split(from).length - 1;
  if (n !== times) throw new Error(`patch anchor "${label}" matched ${n}x, expected ${times}. The web app changed; update scripts/copy-web.js`);
  return src.split(from).join(to);
}

fs.rmSync(OUT, { recursive: true, force: true });
fs.mkdirSync(OUT, { recursive: true });
for (const f of fs.readdirSync(SRC, { withFileTypes: true })) {
  if (SKIP.has(f.name)) continue;
  fs.cpSync(path.join(SRC, f.name), path.join(OUT, f.name), { recursive: true });
}
for (const f of fs.readdirSync(OVERLAY)) fs.copyFileSync(path.join(OVERLAY, f), path.join(OUT, f));

/* ---------- index.html ---------- */
let html = fs.readFileSync(path.join(OUT, 'index.html'), 'utf8').replace(/\r\n/g, '\n');
html = rep(html, '<link rel="manifest" href="/manifest.webmanifest">\n', '');
html = rep(html, '<meta charset="utf-8">', '<meta charset="utf-8">\n<script src="bridge-early.js"></script>');
html = rep(html, '<title>Notes</title>', '<title>BestNote</title>');
html = rep(html, '<link rel="stylesheet" href="styles.css">', '<link rel="stylesheet" href="styles.css">\n<link rel="stylesheet" href="native.css">');
html = rep(html, '<script src="app.js"></script>', '<script src="app.js"></script>\n<script src="bridge.js"></script>');
fs.writeFileSync(path.join(OUT, 'index.html'), html);

/* ---------- app.js ---------- */
let js = fs.readFileSync(path.join(OUT, 'app.js'), 'utf8').replace(/\r\n/g, '\n');

// theme -> native chrome (vibrancy/mica, title bar overlay, background colour)
js = rep(js, "r.dataset.theme = dark ? 'dark' : 'light';", "r.dataset.theme = dark ? 'dark' : 'light';\n  if (window.bn && window.__bn_th !== S.theme) { window.__bn_th = S.theme; bn.setTheme(S.theme); }");
// optional system accent (local only, never synced)
js = rep(js, "st.setProperty('--accent', S.accent); st.setProperty('--on-accent', contrast(S.accent));",
  "st.setProperty('--accent', S.accent); st.setProperty('--on-accent', contrast(S.accent));\n  if (window.__bn_sysAccent) { st.setProperty('--accent', window.__bn_sysAccent); st.setProperty('--on-accent', contrast(window.__bn_sysAccent)); }");
// offline is shown by the sync indicator, not by repeated toasts
js = rep(js, "toast(t('offline'))", 'void 0', 2);
// billing opens the system browser; the app refreshes the plan when it regains focus or via bestnote://billing/return
js = rep(js, "const r = await api('POST', '/api/billing/checkout'); if (r.url) location.href = r.url;", "const r = await api('POST', '/api/billing/checkout'); if (r.url) { bn.awaitBilling(); bn.openExternal(r.url); }");
js = rep(js, "const r = await api('POST', '/api/billing/portal'); if (r.url) location.href = r.url;", "const r = await api('POST', '/api/billing/portal'); if (r.url) { bn.awaitBilling(); bn.openExternal(r.url); }");
// Mac App Store builds: no purchase UI at all
js = rep(js, "d.hidden = false; $('#payGo').disabled = !user.billing;", "d.hidden = false; $('#payGo').disabled = !user.billing; if (window.bn && bn.isMAS) $('#payGo').hidden = true;");
js = rep(js, "const pr = $('#acctPlan'); pr.hidden = !user || !user.billing;", "const pr = $('#acctPlan'); pr.hidden = !user || !user.billing || !!(window.bn && bn.isMAS);");
// logout must not silently discard unsynced edits
js = rep(js, "try { await api('POST', '/api/logout'); } catch {}",
  "try { await api('POST', '/api/logout'); } catch (e) { if (e.status === 409) { if (!confirm(window.bnT('unsynced'))) return; try { await api('POST', '/api/logout?force=1'); } catch {} } }");
// prompt() does not exist in Electron: reuse the app's own password dialog
js = rep(js, "const pw = prompt(t('acct.delete.pw'));", "const pw = await askPassword({ title: t('acct.delete.pw'), ok: t('acct.delete') });");
// native share
js = rep(js, "function shareNote() { const n = get(); if (n && navigator.share) navigator.share({ title: n.title || t('untitled'), text: plainText(n) }).catch(() => {}); }",
  "function shareNote() { const n = get(); if (n) bn.share({ title: n.title || t('untitled'), text: plainText(n) }); }");
js = rep(js, "if (navigator.share) items.push({ label: t('share.share'), fn: shareNote });", "items.push({ label: t('share.share'), fn: shareNote });");
// Touch ID unlock + forget the stored secret when the lock is removed
js = rep(js, "async function tryUnlock() {\n  const n = get(), inp = $('#lockPw'), er = $('#lockErr'); if (!n || !inp.value) return;\n  try { const U = await openNote(n.body, inp.value); unl.set(n.id, U);",
  "async function bioUnlock() { const n = get(); if (!n || !isLocked(n)) return; try { const pw = await bn.bio.unlock(n.id); if (pw) await tryUnlock(pw); } catch {} }\nasync function tryUnlock(forced) {\n  const n = get(), inp = $('#lockPw'), er = $('#lockErr'), pw = typeof forced === 'string' ? forced : inp.value; if (!n || !pw) return;\n  try { const U = await openNote(n.body, pw); unl.set(n.id, U); if (typeof forced !== 'string' && window.bn) { const r = $('#bioRemember'); if (r && r.checked) bn.bio.save(n.id, pw); }");
js = rep(js, "n.body = U.html; n.updated = Date.now(); unl.delete(n.id); commit(); open(n.id); toast(t('lock.removed'));", "if (window.bn) bn.bio.forget(n.id); n.body = U.html; n.updated = Date.now(); unl.delete(n.id); commit(); open(n.id); toast(t('lock.removed'));");
// no service worker inside the app
js = rep(js, "if ('serviceWorker' in navigator && location.protocol !== 'file:') addEventListener('load', () => navigator.serviceWorker.register('/sw.js').catch(() => {}));", '');
// toolbar history: announce every opened note
js = rep(js, "  const n = notes.find(x => x.id === id); if (!n) return;\n  cur = id; dirty = false;", "  const n = notes.find(x => x.id === id); if (!n) return;\n  cur = id; dirty = false; window.dispatchEvent(new CustomEvent('bn:open', { detail: id }));");
// hooks for the native shell
js = rep(js, '\ninit();\n})();', `
window.__bn = {
  create, newFolder, view, syncNow, toast, reapply: apply, bioUnlock, togglePin_: togglePin,
  search(q) { view('notes'); $('#app').dataset.pane = 'list'; const s = $('#search'); if (typeof q === 'string' && q) { s.value = q; s.dispatchEvent(new Event('input')); } s.focus(); s.select(); },
  toggleSide() { setSide($('#app').dataset.side !== 'open'); },
  lockToggle() { const n = get(); if (!n || n.deleted) return; if (!isLocked(n)) return lockNote(); if (unl.has(n.id)) return relock(); },
  pin() { togglePin(); },
  fmt(c) { const n = get(); if (!n || n.deleted || (isLocked(n) && !unl.has(n.id))) return; if (c === 'check') return toggleCheck(); if (c === 'table') return insertTable(); cmd(c); },
  attach() { pickFiles(); },
  openNote(id) { if (!notes.some(n => n.id === id)) return false; sel = 'all'; renderSide(); view('notes'); open(id); return true; },
  addNote(n) { if (notes.some(x => x.id === n.id)) return; notes.unshift(n); persist(); renderSide(); renderList(); },
  replaceNotes(list) { notes = list; persist(); renderSide(); renderList(); },
  setUser(u, upgraded) { user = u; paintAccount(); if (upgraded) toast(t('pay.thanks')); },
  paywall(why) { if (user && user.plan === 'free') paywall(why || 'gen'); },
  authLost() { lostSession(); },
  notes: () => notes, id: () => cur, lang: () => S.lang,
  exportOf(id) {
    const n = notes.find(x => x.id === id); if (!n) return null;
    const locked = isLocked(n), U = locked && unl.get(n.id); if (locked && !U) return { id: n.id, locked: true, title: n.title };
    return { id: n.id, locked: false, title: n.title || t('untitled'), html: toHtml(locked ? U.html : n.body), text: plainText(n) };
  },
  current() { return cur ? this.exportOf(cur) : null; }
};
init();
})();`);
fs.writeFileSync(path.join(OUT, 'app.js'), js);

fs.writeFileSync(path.join(OUT, 'build-info.json'), JSON.stringify({ builtAt: new Date().toISOString(), source: path.relative(ROOT, SRC) }));
console.log(`renderer ready: ${path.relative(ROOT, OUT)} (${fs.readdirSync(OUT).length} entries)`);
