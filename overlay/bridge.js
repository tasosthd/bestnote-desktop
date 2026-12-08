// BestNote desktop bridge: wires native menus, sync status, Touch ID, billing return and desktop settings
// into the web UI via the hooks exposed by app.js (window.__bn) and the preload API (window.bn).
(function () {
  'use strict';
  var bn = window.bn, H = function () { return window.__bn; };
  if (!bn || !H()) return;
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var mac = bn.platform === 'darwin', win = bn.platform === 'win32';

  var D = {
    en: { desktop: 'Desktop', launch: 'Launch at login', launchD: 'Start BestNote when you sign in to your computer', tray: mac ? 'Show menu bar icon' : 'Show tray icon', trayD: 'New note and Quit from the system bar',
      closeTray: 'Keep running in the tray', closeTrayD: 'Closing the window leaves BestNote running', quick: 'Quick note shortcut', quickD: 'Works from any app. Press keys to record.',
      reset: 'Reset', accent: 'Use system accent colour', accentD: 'Off by default. Only affects this computer.', server: 'Server', serverD: 'Advanced. Changing it signs you out of the old one.',
      save: 'Save', saved: 'Saved', invalid: 'Enter a valid https:// address', version: 'Version', check: 'Check for updates', checking: 'Checking…',
      synced: 'Synced', syncing: 'Syncing…', offline: 'Offline', waiting: 'changes waiting', unsynced: 'Some changes have not reached the server yet. Log out and discard them?',
      remember: 'Remember with Touch ID', useBio: 'Use Touch ID', scTitle: 'Keyboard shortcuts', close: 'Close',
      sc: [['New note', 'N'], ['New folder', 'Shift N'], ['Find in notes', 'F'], ['Quick note', 'Alt N'], ['Lock / unlock note', 'Alt L'], ['Pin / unpin note', 'Alt P'], ['Toggle sidebar', 'Alt S'], ['Checklist', 'Shift L'], ['Export as PDF', 'Shift E'], ['Share', 'Shift S'], ['Sync now', 'Shift R'], ['Settings', ','], ['Shortcuts', '/']],
      exportLocked: 'Unlock the note first.', noNote: 'Open a note first.', altDrag: 'Hold Alt while dragging a note to export it as a file.' },
    el: { desktop: 'Desktop', launch: 'Εκκίνηση κατά τη σύνδεση', launchD: 'Άνοιγμα του BestNote όταν ξεκινά ο υπολογιστής', tray: mac ? 'Εικονίδιο στη γραμμή μενού' : 'Εικονίδιο στο tray', trayD: 'Νέα σημείωση και Έξοδος από τη γραμμή συστήματος',
      closeTray: 'Να μένει ανοιχτό στο tray', closeTrayD: 'Το κλείσιμο παραθύρου αφήνει το BestNote ενεργό', quick: 'Συντόμευση γρήγορης σημείωσης', quickD: 'Δουλεύει από οποιαδήποτε εφαρμογή. Πάτα πλήκτρα για καταγραφή.',
      reset: 'Επαναφορά', accent: 'Χρώμα έμφασης συστήματος', accentD: 'Εκτός από προεπιλογή. Αφορά μόνο αυτόν τον υπολογιστή.', server: 'Διακομιστής', serverD: 'Για προχωρημένους. Η αλλαγή σε αποσυνδέει από τον παλιό.',
      save: 'Αποθήκευση', saved: 'Αποθηκεύτηκε', invalid: 'Βάλε έγκυρη διεύθυνση https://', version: 'Έκδοση', check: 'Έλεγχος ενημερώσεων', checking: 'Έλεγχος…',
      synced: 'Συγχρονισμένο', syncing: 'Συγχρονισμός…', offline: 'Εκτός σύνδεσης', waiting: 'αλλαγές σε αναμονή', unsynced: 'Κάποιες αλλαγές δεν έχουν φτάσει ακόμα στον server. Αποσύνδεση και απόρριψή τους;',
      remember: 'Απομνημόνευση με Touch ID', useBio: 'Χρήση Touch ID', scTitle: 'Συντομεύσεις πληκτρολογίου', close: 'Κλείσιμο',
      sc: [['Νέα σημείωση', 'N'], ['Νέος φάκελος', 'Shift N'], ['Αναζήτηση', 'F'], ['Γρήγορη σημείωση', 'Alt N'], ['Κλείδωμα / ξεκλείδωμα', 'Alt L'], ['Καρφίτσωμα σημείωσης', 'Alt P'], ['Πλευρική στήλη', 'Alt S'], ['Λίστα ελέγχου', 'Shift L'], ['Εξαγωγή PDF', 'Shift E'], ['Κοινοποίηση', 'Shift S'], ['Συγχρονισμός', 'Shift R'], ['Ρυθμίσεις', ','], ['Συντομεύσεις', '/']],
      exportLocked: 'Ξεκλείδωσε πρώτα τη σημείωση.', noNote: 'Άνοιξε πρώτα μια σημείωση.', altDrag: 'Κράτα Alt ενώ σέρνεις μια σημείωση για εξαγωγή αρχείου.' }
  };
  var tr = function (k) { var l = (H().lang && H().lang()) === 'el' ? 'el' : 'en'; return (D[l] && D[l][k] != null) ? D[l][k] : D.en[k]; };
  window.bnT = tr;
  var mod = mac ? '⌘' : 'Ctrl';
  var el = function (tag, props, kids) {
    var n = document.createElement(tag);
    Object.keys(props || {}).forEach(function (k) { if (k === 'text') n.textContent = props[k]; else if (k === 'class') n.className = props[k]; else n.setAttribute(k, props[k]); });
    (kids || []).forEach(function (c) { n.appendChild(c); });
    return n;
  };

  /* ---------- windows title strip ---------- */
  if (win) { var db = el('div', { id: 'dragbar' }); db.appendChild(document.createTextNode('BestNote')); document.body.insertBefore(db, document.body.firstChild); }

  /* ---------- sync status ---------- */
  var ss = el('div', { id: 'syncState', 'data-state': 'synced', role: 'status', 'aria-live': 'polite' }, [el('i'), el('span')]);
  var side = $('#side'), foot = $('.side-foot'); if (side && foot) side.insertBefore(ss, foot);
  var lastStatus = { state: 'synced', pending: 0 };
  function paintStatus(s) {
    lastStatus = s || lastStatus; ss.dataset.state = lastStatus.state;
    var txt = tr(lastStatus.state); if (lastStatus.pending && lastStatus.state !== 'synced') txt += ' · ' + lastStatus.pending + ' ' + tr('waiting');
    ss.lastChild.textContent = txt;
  }
  bn.status().then(paintStatus); bn.on.status(paintStatus);
  window.addEventListener('online', function () { bn.poke(); });
  window.addEventListener('offline', function () { bn.poke(); });

  /* ---------- native menu commands ---------- */
  function ensureSide() { if ($('#app').dataset.side !== 'open') H().toggleSide(); }
  function cur() { return H().current(); }
  function doExport(kind) {
    var c = cur(); if (!c) return H().toast(tr('noNote'));
    if (c.locked) return H().toast(tr('exportLocked'));
    return bn.exportNote({ kind: kind, title: c.title, html: c.html, text: c.text });
  }
  var cmds = {
    'new-note': function () { H().create(); },
    'new-folder': function () { H().view('notes'); ensureSide(); H().newFolder(); },
    'search': function (q) { H().search(q); },
    'shortcuts': function () { showShortcuts(); },
    'lock': function () { H().lockToggle(); },
    'pin': function () { H().pin(); },
    'open-settings': function () { H().view('settings'); },
    'open-appearance': function () { H().view('appearance'); },
    'toggle-sidebar': function () { H().toggleSide(); },
    'sync-now': function () { H().syncNow(); },
    'attach': function () { H().attach(); },
    'share': function () { var c = cur(); if (!c) return H().toast(tr('noNote')); if (c.locked) return H().toast(tr('exportLocked')); bn.share({ title: c.title, text: c.text }); },
    'export-pdf': function () { doExport('pdf'); }, 'export-text': function () { doExport('text'); }, 'export-html': function () { doExport('html'); },
    'open-note': function (id) { H().openNote(String(id)); }
  };
  bn.on.command(function (name, arg) {
    if (name.indexOf('fmt:') === 0) return H().fmt(name.slice(4));
    if (cmds[name]) cmds[name](arg);
  });

  /* ---------- events from main ---------- */
  bn.on.plan(function (u, up) { H().setUser(u, up); });
  var lastWall = 0;
  bn.on.paywall(function (why) { if (Date.now() - lastWall > 600000) { lastWall = Date.now(); H().paywall(why); } });
  bn.on.noteAdded(function (n) { H().addNote(n); });
  bn.on.authLost(function () { H().authLost(); });
  bn.on.accent(function (c) { window.__bn_sysAccent = c || null; H().reapply(); });

  /* ---------- Alt-drag a note out of the window to export it as a file ---------- */
  document.addEventListener('dragstart', function (e) {
    var c = e.target.closest && e.target.closest('.card'); if (!c || !e.altKey) return;
    var x = H().exportOf(c.dataset.id); if (!x || x.locked) return;
    e.preventDefault(); bn.dragNote({ title: x.title, text: x.text });
  }, true);

  /* ---------- keyboard shortcuts overlay ---------- */
  var scDlg;
  function showShortcuts() {
    if (!scDlg) {
      scDlg = el('div', { class: 'pwdlg', role: 'dialog', 'aria-modal': 'true' });
      document.body.appendChild(scDlg);
      scDlg.addEventListener('click', function (e) { if (e.target === scDlg || e.target.closest('[data-close]')) scDlg.hidden = true; });
      document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !scDlg.hidden) scDlg.hidden = true; });
    }
    scDlg.textContent = '';
    var card = el('div', { class: 'pwcard' }, [el('h3', { text: tr('scTitle') })]);
    var grid = el('div', { class: 'bnsc' });
    tr('sc').forEach(function (r) {
      grid.appendChild(el('span', { text: r[0] }));
      var k = el('span', { class: 'kbd' }); (mod + ' ' + r[1]).split(' ').forEach(function (p) { k.appendChild(el('kbd', { text: p === 'Alt' && mac ? '⌥' : p === 'Shift' && mac ? '⇧' : p })); });
      grid.appendChild(k);
    });
    card.appendChild(grid); card.appendChild(el('p', { class: 'shhint', text: tr('altDrag') }));
    card.appendChild(el('div', { class: 'pwrow' }, [el('button', { class: 'btn primary', type: 'button', 'data-close': '1', text: tr('close') })]));
    scDlg.appendChild(card); scDlg.hidden = false; card.querySelector('button').focus();
  }

  /* ---------- Touch ID / Windows Hello on the lock screen (only when the OS offers it) ---------- */
  bn.bio.available().then(function (kind) {
    if (!kind) return;
    var box = $('.lockbox'), row = el('div', { class: 'biorow' });
    var lab = el('label'), chk = el('input', { type: 'checkbox', id: 'bioRemember' }), go = el('button', { type: 'button', class: 'btn', id: 'bioGo' });
    lab.appendChild(chk); lab.appendChild(el('span', { id: 'bioRememberTxt' })); row.appendChild(lab); row.appendChild(go);
    box.insertBefore(row, $('#lockGo').nextSibling);
    go.addEventListener('click', function () { H().bioUnlock(); });
    var paintBio = function () {
      $('#bioRememberTxt').textContent = tr('remember').replace('Touch ID', kind); go.textContent = tr('useBio').replace('Touch ID', kind);
      var id = H().id(); go.hidden = true;
      if (id) bn.bio.has(id).then(function (has) { go.hidden = !has; });
    };
    new MutationObserver(function () { if (!$('#lockScreen').hidden) paintBio(); }).observe($('#lockScreen'), { attributes: true, attributeFilter: ['hidden'] });
    $('#lockPw').addEventListener('keydown', function (e) { if (e.key === 'Enter' && !e.target.value && !go.hidden) { e.preventDefault(); H().bioUnlock(); } });
    if (!$('#lockScreen').hidden) paintBio();
  });

  /* ---------- Desktop settings group ---------- */
  function sw(id, on, change) {
    var i = el('input', { type: 'checkbox', id: id }); i.checked = !!on; i.addEventListener('change', function () { change(i.checked); });
    return el('label', { class: 'sw' }, [i, el('i')]);
  }
  function row(title, desc, control) { return el('div', { class: 'row' }, [el('div', {}, [el('b', { text: title }), el('small', { text: desc })]), control]); }
  function accel(e) {
    var k = e.key; if (['Control', 'Shift', 'Alt', 'Meta'].indexOf(k) >= 0) return null;
    var m = []; if (e.metaKey && mac) m.push('CommandOrControl'); else if (e.ctrlKey && !mac) m.push('CommandOrControl'); else if (e.ctrlKey) m.push('Control');
    if (e.altKey) m.push('Alt'); if (e.shiftKey) m.push('Shift'); if (e.metaKey && !mac) m.push('Super');
    if (!m.length) return null;
    var key = k === ' ' ? 'Space' : k.length === 1 ? k.toUpperCase() : /^F\d{1,2}$/.test(k) ? k : /^Arrow/.test(k) ? k.slice(5) : ({ Enter: 'Return', Escape: null, Backspace: 'Backspace', Tab: 'Tab' })[k];
    return key ? m.concat(key).join('+') : null;
  }
  var pretty = function (a) { return String(a || '').replace('CommandOrControl', mac ? '⌘' : 'Ctrl').replace('Alt', mac ? '⌥' : 'Alt').replace('Shift', mac ? '⇧' : 'Shift').replace('Control', '⌃').replace(/\+/g, mac ? ' ' : '+'); };

  var built = false;
  function buildDesktop(p) {
    var page = $('#view-settings .page'); if (!page || built) return; built = true;
    var g = el('div', { class: 'group', id: 'desktopGroup' });
    g.appendChild(row(tr('launch'), tr('launchD'), sw('bnLaunch', p.launchAtLogin, function (v) { bn.prefs.set({ launchAtLogin: v }); })));
    g.appendChild(row(tr('tray'), tr('trayD'), sw('bnTray', p.tray, function (v) { bn.prefs.set({ tray: v }); })));
    if (win) g.appendChild(row(tr('closeTray'), tr('closeTrayD'), sw('bnClose', p.closeToTray, function (v) { bn.prefs.set({ closeToTray: v }); })));
    var ki = el('input', { class: 'keyinput', readonly: 'readonly', value: pretty(p.globalShortcut), 'aria-label': tr('quick') });
    ki.addEventListener('keydown', function (e) { e.preventDefault(); var a = accel(e); if (a) { ki.value = pretty(a); bn.prefs.set({ globalShortcut: a }); } });
    var rs = el('button', { class: 'btn', type: 'button', text: tr('reset') }); rs.addEventListener('click', function () { bn.prefs.set({ globalShortcut: 'CommandOrControl+Shift+Space' }); ki.value = pretty('CommandOrControl+Shift+Space'); });
    g.appendChild(row(tr('quick'), tr('quickD'), el('div', { class: 'btns' }, [ki, rs])));
    g.appendChild(row(tr('accent'), tr('accentD'), sw('bnAccent', p.systemAccent, function (v) { bn.prefs.set({ systemAccent: v }); })));
    var si = el('input', { class: 'srvinput', value: p.backendEffective, spellcheck: 'false', 'aria-label': tr('server') });
    var sb = el('button', { class: 'btn', type: 'button', text: tr('save') });
    sb.addEventListener('click', function () {
      var v = si.value.trim().replace(/\/+$/, '');
      bn.prefs.set({ backend: v === 'https://bestnote-production.up.railway.app' ? '' : v }).then(function (r) { if (r && !r.ok) H().toast(tr('invalid')); else H().toast(tr('saved')); });
    });
    g.appendChild(row(tr('server'), tr('serverD'), el('div', { class: 'btns' }, [si, sb])));
    var ver = el('span', { text: tr('version') + ' ' + p.version });
    var items = [ver];
    if (!p.mas) { var cb = el('button', { class: 'btn', type: 'button', text: tr('check') }); cb.addEventListener('click', function () { cb.textContent = tr('checking'); bn.checkForUpdates().finally(function () { cb.textContent = tr('check'); }); }); items.push(cb); }
    g.appendChild(el('div', { class: 'row' }, items.length > 1 ? [items[0], items[1]] : [items[0]]));
    var h2 = el('h2', { text: tr('desktop') }); h2.dataset.bnh = '1';
    var groups = page.querySelectorAll('.group'), acct = groups[0];
    acct.parentNode.insertBefore(h2, acct.nextSibling); acct.parentNode.insertBefore(g, h2.nextSibling);
  }
  bn.prefs.get().then(buildDesktop);
  document.addEventListener('bn:rebuild', function (e) { built = false; buildDesktop(e.detail); });

  /* ---------- boot ---------- */
  bn.mirror().then(function (m) {
    if (!m || !m.user || !m.notes.length) return;
    var cur_ = H().notes(), only = !cur_.length || (cur_.length === 1 && cur_[0].id === 'welcome');
    if (only) H().replaceNotes(m.notes);
  }).catch(function () {}).finally(function () { bn.ready(); });
})();
// language switch: rebuild the Desktop group in the new language
document.addEventListener('click', function (e) {
  if (!e.target.closest || !e.target.closest('[data-s=lang]')) return;
  setTimeout(function () {
    var g = document.getElementById('desktopGroup'); if (!g || !window.bn) return;
    var h = g.previousSibling; g.remove(); if (h && h.dataset && h.dataset.bnh) h.remove();
    window.bn.prefs.get().then(function (p) { document.dispatchEvent(new CustomEvent('bn:rebuild', { detail: p })); });
  }, 60);
});
