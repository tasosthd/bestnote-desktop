(function () {
  var el = navigator.language && navigator.language.indexOf('el') === 0, mac = bn.platform === 'darwin';
  var L = el
    ? { ttl: 'Γρήγορη σημείωση', ph: 'Γράψε κάτι… η πρώτη γραμμή γίνεται τίτλος', save: 'Αποθήκευση', saved: 'Αποθηκεύτηκε', signin: 'Συνδέσου πρώτα στο BestNote.', empty: 'Γράψε κάτι πρώτα.', hint: 'Esc για κλείσιμο' }
    : { ttl: 'Quick note', ph: 'Write something… the first line becomes the title', save: 'Save', saved: 'Saved', signin: 'Sign in to BestNote first.', empty: 'Write something first.', hint: 'Esc to close' };
  var t = document.getElementById('t'), b = document.getElementById('save'), m = document.getElementById('msg');
  document.getElementById('ttl').textContent = L.ttl; document.getElementById('hint').textContent = L.hint;
  t.placeholder = L.ph; b.textContent = L.save + (mac ? '  ⌘↩' : '  Ctrl+↩'); t.focus();
  var busy = false;
  function save() {
    if (busy) return;
    if (!t.value.trim()) { m.className = 'err'; m.textContent = L.empty; return; }
    busy = true; b.disabled = true;
    bn.quick.save(t.value).then(function (r) {
      if (r && r.ok) { m.className = ''; m.textContent = L.saved; setTimeout(bn.quick.close, 250); }
      else { m.className = 'err'; m.textContent = r && r.error === 'signin' ? L.signin : L.empty; busy = false; b.disabled = false; }
    }).catch(function () { busy = false; b.disabled = false; });
  }
  b.addEventListener('click', save);
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') bn.quick.close();
    else if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) { e.preventDefault(); save(); }
  });
})();
