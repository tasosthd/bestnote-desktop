import { Tray, Menu, nativeImage, app } from 'electron';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { IS_MAC } from './config.js';

const BUILD = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', '..', 'build');
let tray = null;

export function setTray(enabled, { newNote, showMain, quit }) {
  if (!enabled) { if (tray) { tray.destroy(); tray = null; } return; }
  if (tray) return;
  const img = nativeImage.createFromPath(path.join(BUILD, IS_MAC ? 'trayTemplate.png' : 'tray.png'));
  if (IS_MAC) img.setTemplateImage(true);
  tray = new Tray(img);
  tray.setToolTip('BestNote');
  tray.setContextMenu(Menu.buildFromTemplate([
    { label: 'New Note', click: newNote },
    { label: 'Open BestNote', click: showMain },
    { type: 'separator' },
    { label: 'Quit BestNote', click: quit || (() => app.quit()) }
  ]));
  if (!IS_MAC) tray.on('click', showMain);
}
