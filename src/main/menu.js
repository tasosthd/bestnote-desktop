import { app, Menu, shell } from 'electron';
import { IS_MAC, IS_MAS } from './config.js';

/** `send(cmd)` forwards a command to the focused BestNote window. */
export function buildMenu({ send, checkForUpdates, showMain, quickNote }) {
  const cmd = (label, command, accelerator, extra = {}) => ({ label, accelerator, click: () => send(command), ...extra });
  const template = [
    ...(IS_MAC ? [{
      label: app.name,
      submenu: [
        { role: 'about' },
        ...(checkForUpdates ? [{ label: 'Check for Updates…', click: checkForUpdates }] : []),
        { type: 'separator' },
        cmd('Preferences…', 'open-settings', 'Cmd+,'),
        { type: 'separator' },
        { role: 'services' },
        { type: 'separator' },
        { role: 'hide' }, { role: 'hideOthers' }, { role: 'unhide' },
        { type: 'separator' },
        { role: 'quit' }
      ]
    }] : []),
    {
      label: 'File',
      submenu: [
        cmd('New Note', 'new-note', 'CommandOrControl+N'),
        cmd('New Folder', 'new-folder', 'CommandOrControl+Shift+N'),
        { label: 'Quick Note', accelerator: 'CommandOrControl+Alt+N', click: quickNote },
        { type: 'separator' },
        cmd('Attach File…', 'attach', 'CommandOrControl+Shift+A'),
        { type: 'separator' },
        cmd('Export as PDF…', 'export-pdf', 'CommandOrControl+Shift+E'),
        cmd('Export as Text…', 'export-text'),
        cmd('Export as HTML…', 'export-html'),
        cmd('Share…', 'share', 'CommandOrControl+Shift+S'),
        { type: 'separator' },
        cmd('Sync Now', 'sync-now', 'CommandOrControl+Shift+R'),
        ...(IS_MAC ? [{ role: 'close' }] : [cmd('Settings', 'open-settings', 'Ctrl+,'), { type: 'separator' }, { role: 'quit' }])
      ]
    },
    {
      label: 'Edit',
      submenu: [
        { role: 'undo' }, { role: 'redo' }, { type: 'separator' },
        { role: 'cut' }, { role: 'copy' }, { role: 'paste' }, { role: 'pasteAndMatchStyle' }, { role: 'delete' }, { role: 'selectAll' },
        { type: 'separator' },
        cmd('Find in Notes', 'search', 'CommandOrControl+F'),
        cmd('Lock / Unlock Note', 'lock', 'CommandOrControl+Alt+L'),
        cmd('Pin / Unpin Note', 'pin', 'CommandOrControl+Alt+P'),
        ...(IS_MAC ? [{ type: 'separator' }, { role: 'startSpeaking' }, { role: 'stopSpeaking' }] : [])
      ]
    },
    {
      label: 'Format',
      submenu: [
        cmd('Bold', 'fmt:bold', 'CommandOrControl+B'), cmd('Italic', 'fmt:italic', 'CommandOrControl+I'),
        cmd('Underline', 'fmt:underline', 'CommandOrControl+U'), cmd('Strikethrough', 'fmt:strikeThrough', 'CommandOrControl+Shift+X'),
        { type: 'separator' },
        cmd('Checklist', 'fmt:check', 'CommandOrControl+Shift+L'),
        cmd('Bulleted List', 'fmt:insertUnorderedList'), cmd('Numbered List', 'fmt:insertOrderedList'),
        cmd('Table', 'fmt:table', 'CommandOrControl+Alt+T')
      ]
    },
    {
      label: 'View',
      submenu: [
        cmd('Toggle Sidebar', 'toggle-sidebar', 'CommandOrControl+Alt+S'),
        cmd('Appearance…', 'open-appearance'),
        { type: 'separator' },
        { role: 'resetZoom' }, { role: 'zoomIn' }, { role: 'zoomOut' },
        { type: 'separator' },
        { role: 'togglefullscreen' },
        ...(app.isPackaged ? [] : [{ type: 'separator' }, { role: 'reload' }, { role: 'toggleDevTools' }])
      ]
    },
    {
      label: 'Window',
      submenu: [
        { role: 'minimize' }, { role: 'zoom' },
        ...(IS_MAC ? [{ type: 'separator' }, { role: 'front' }, { label: 'BestNote', click: showMain }] : [{ role: 'close' }])
      ]
    },
    {
      role: 'help',
      submenu: [
        cmd('Keyboard Shortcuts', 'shortcuts', 'CommandOrControl+/'),
        { type: 'separator' },
        { label: 'BestNote on GitHub', click: () => shell.openExternal('https://github.com/tasosthd/bestnote-desktop') },
        ...(!IS_MAC && checkForUpdates ? [{ label: 'Check for Updates…', click: checkForUpdates }] : []),
        ...(IS_MAS ? [] : [{ label: 'Report an Issue', click: () => shell.openExternal('https://github.com/tasosthd/bestnote-desktop/issues') }])
      ]
    }
  ];
  Menu.setApplicationMenu(Menu.buildFromTemplate(template));
}
