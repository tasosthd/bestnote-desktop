'use strict';
(function () {
  const token = location.pathname.split('/').pop(), $ = s => document.querySelector(s), MARK = '<!--h-->';
  const ALLOWED = new Set(['P', 'DIV', 'BR', 'B', 'STRONG', 'I', 'EM', 'U', 'S', 'STRIKE', 'H1', 'H2', 'H3', 'UL', 'OL', 'LI', 'PRE', 'CODE', 'TABLE', 'THEAD', 'TBODY', 'TR', 'TD', 'TH']);
  const DROP = new Set(['SCRIPT', 'STYLE', 'IFRAME', 'OBJECT', 'EMBED', 'TEMPLATE', 'NOSCRIPT', 'SVG', 'MATH', 'TITLE', 'HEAD', 'LINK', 'META']);
  const FID = /^[A-Za-z0-9]{8,40}$/;
  function clean(html) {   // same whitelist as the app; files are rewritten to the public token route
    const doc = new DOMParser().parseFromString(html, 'text/html'), out = document.createElement('div');
    (function walk(src, dst) {
      for (const n of src.childNodes) {
        if (n.nodeType === 3) dst.appendChild(document.createTextNode(n.nodeValue));
        else if (n.nodeType === 1) {
          const tag = n.tagName, fid = n.getAttribute('data-f');
          if (DROP.has(tag.toUpperCase())) continue;
          if (tag === 'IMG' && fid && FID.test(fid)) { const im = document.createElement('img'); im.setAttribute('data-f', fid); im.src = '/api/public/' + token + '/files/' + fid; im.alt = ''; dst.appendChild(im); continue; }
          if (tag === 'A' && fid && FID.test(fid) && n.classList.contains('att')) {
            const a = document.createElement('a'), nm = (n.getAttribute('data-n') || n.textContent || 'file').slice(0, 120);
            a.className = 'att'; a.setAttribute('data-f', fid); a.setAttribute('data-n', nm); a.setAttribute('contenteditable', 'false'); a.href = '/api/public/' + token + '/files/' + fid; a.textContent = nm; dst.appendChild(a); continue;
          }
          if (ALLOWED.has(tag)) {
            const el = document.createElement(tag.toLowerCase());
            if (tag === 'UL' && n.getAttribute('data-check') === '1') el.setAttribute('data-check', '1');
            if (tag === 'LI' && n.parentNode && n.parentNode.tagName === 'UL' && n.parentNode.getAttribute('data-check') === '1') el.setAttribute('data-done', n.getAttribute('data-done') === '1' ? '1' : '0');
            walk(n, el); dst.appendChild(el);
          } else walk(n, dst);
        }
      }
    })(doc.body, out);
    return out.innerHTML;
  }
  const toHtml = b => b.startsWith(MARK) ? clean(b.slice(MARK.length)) : b.split('\n').map(l => '<p>' + (l.replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c])) || '<br>') + '</p>').join('');
  const title = $('#shTitle'), body = $('#shBody'), status = $('#shStatus'), msg = $('#shMsg');
  let mode = 'view', dirty = false, timer = null, last = 0;
  const fail = t => { title.textContent = ''; body.hidden = true; msg.hidden = false; msg.textContent = t; };
  async function load(first) {
    let r; try { r = await fetch('/api/public/' + token); } catch { return; }
    if (!r.ok) { if (first) fail('This link is no longer available.'); return; }
    const j = await r.json(); if (dirty || j.updated === last) return;
    last = j.updated; mode = j.mode;
    if (document.activeElement !== title) title.textContent = j.title; document.title = (j.title || 'Shared note');
    if (document.activeElement !== body) body.innerHTML = toHtml(j.body || '');
    if (first) {
      const ed = mode === 'edit'; title.contentEditable = body.contentEditable = ed ? 'true' : 'false'; title.dataset.ph = 'Title';
      $('#shTag').textContent = ed ? 'Shared · anyone with the link can edit' : 'Shared · read only';
    }
  }
  async function save() {
    timer = null; status.textContent = 'Saving…';
    const b = body.textContent.trim() || body.querySelector('img,a.att,ul,ol,table') ? MARK + body.innerHTML : '';
    try {
      const r = await fetch('/api/public/' + token, { method: 'PUT', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ title: title.textContent.slice(0, 200), body: b }) });
      status.textContent = r.ok ? 'Saved' : 'Could not save'; dirty = false; if (r.ok) last = 0;
    } catch { status.textContent = 'Offline'; }
  }
  const touch = () => { if (mode !== 'edit') return; dirty = true; status.textContent = ''; clearTimeout(timer); timer = setTimeout(save, 700); };
  title.addEventListener('input', touch); body.addEventListener('input', touch);
  title.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); body.focus(); } });
  body.addEventListener('paste', e => { e.preventDefault(); document.execCommand('insertText', false, (e.clipboardData || window.clipboardData).getData('text/plain')); });
  body.addEventListener('mousedown', e => {
    const li = e.target; if (mode !== 'edit' || li.tagName !== 'LI' || !li.parentNode || li.parentNode.dataset.check !== '1') return;
    if (e.clientX - li.getBoundingClientRect().left < 28) { e.preventDefault(); li.dataset.done = li.dataset.done === '1' ? '0' : '1'; touch(); }
  });
  body.addEventListener('click', e => { const a = e.target.closest('a.att'); if (a) { e.preventDefault(); location.href = a.getAttribute('href'); } });
  load(true); setInterval(() => load(false), 8000);
})();
