// Runs in <head>, before first paint: platform flags for CSS, no layout shift.
(function () {
  var bn = window.bn; if (!bn) return;
  var r = document.documentElement;
  r.dataset.shell = 'desktop'; r.dataset.platform = bn.platform; r.dataset.material = bn.material;
  if (bn.isMAS) r.dataset.mas = '1';
  if (bn.initialAccent) window.__bn_sysAccent = bn.initialAccent;
})();
