/* Apply saved theme before first paint: zero flash (external file, CSP-safe) */
(function () {
  try {
    var s = JSON.parse(localStorage.getItem('notes.settings.v1') || '{}');
    var t = s.theme || 'system';
    if (t === 'system') t = matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
    document.documentElement.dataset.theme = t;
    if (s.accent && !/^#(f5b301|f59e0b|f59f0a|fbbf24|eab308|6366f1|111827)$/i.test(s.accent)) document.documentElement.style.setProperty('--accent', s.accent);
  } catch (e) {}
})();
