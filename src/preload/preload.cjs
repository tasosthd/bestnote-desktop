'use strict';
// Minimal, explicit surface. Every channel is whitelisted; the page never sees ipcRenderer.
const { contextBridge, ipcRenderer } = require('electron');

const info = ipcRenderer.sendSync('bn:info') || {};
const listen = ch => cb => {
  if (typeof cb !== 'function') return () => {};
  const h = (_e, ...a) => cb(...a);
  ipcRenderer.on(ch, h);
  return () => ipcRenderer.removeListener(ch, h);
};
const str = (v, max = 4000) => String(v == null ? '' : v).slice(0, max);

contextBridge.exposeInMainWorld('bn', Object.freeze({
  platform: info.platform, isMAS: !!info.isMAS, version: info.version, material: info.material,
  initialTheme: info.theme, initialAccent: info.accent, backend: info.backend, packaged: !!info.packaged,
  ready: () => ipcRenderer.send('bn:ready'),
  poke: () => ipcRenderer.send('bn:poke'),
  setTheme: t => ipcRenderer.send('bn:theme', str(t, 10)),
  status: () => ipcRenderer.invoke('bn:status'),
  mirror: () => ipcRenderer.invoke('bn:mirror'),
  openExternal: url => ipcRenderer.send('bn:openExternal', str(url, 2000)),
  notify: (title, body) => ipcRenderer.send('bn:notify', { title: str(title, 80), body: str(body, 200) }),
  awaitBilling: () => ipcRenderer.send('bn:billing:await'),
  prefs: Object.freeze({ get: () => ipcRenderer.invoke('bn:prefs:get'), set: p => ipcRenderer.invoke('bn:prefs:set', p && typeof p === 'object' ? p : {}) }),
  bio: Object.freeze({
    available: () => ipcRenderer.invoke('bn:bio:available'),
    has: id => ipcRenderer.invoke('bn:bio:has', str(id, 40)),
    save: (id, pw) => ipcRenderer.invoke('bn:bio:save', str(id, 40), str(pw, 400)),
    unlock: id => ipcRenderer.invoke('bn:bio:unlock', str(id, 40)),
    forget: id => ipcRenderer.invoke('bn:bio:forget', str(id, 40))
  }),
  exportNote: p => ipcRenderer.invoke('bn:export', { kind: str(p.kind, 8), title: str(p.title, 200), html: str(p.html, 2e6), text: str(p.text, 2e6) }),
  saveAttachment: id => ipcRenderer.invoke('bn:file:save', str(id, 40)),
  dragNote: p => ipcRenderer.send('bn:drag', { title: str(p.title, 200), text: str(p.text, 2e6) }),
  share: p => ipcRenderer.send('bn:share', { title: str(p.title, 200), text: str(p.text, 2e6) }),
  checkForUpdates: () => ipcRenderer.invoke('bn:update:check'),
  update: Object.freeze({ state: () => ipcRenderer.invoke('bn:update:state'), install: () => ipcRenderer.invoke('bn:update:install') }),
  quick: Object.freeze({ save: text => ipcRenderer.invoke('bn:quick:save', str(text, 3e5)), close: () => ipcRenderer.send('bn:quick:close') }),
  on: Object.freeze({
    command: listen('bn:command'), status: listen('bn:status'), plan: listen('bn:plan'), paywall: listen('bn:paywall'),
    noteAdded: listen('bn:note-added'), update: listen('bn:update'), accent: listen('bn:accent'), authLost: listen('bn:auth-lost')
  })
}));
