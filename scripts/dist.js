// `npm run dist`: builds the installers this machine can build.
//   macOS  -> .dmg + .zip (universal arm64+x64)       Windows -> NSIS installer (x64 + arm64)
//   Linux  -> an unpacked smoke build plus a cross-built Windows NSIS installer (unsigned, exe metadata/icon not patched: no wine).
// Signing/notarization are picked up from env vars when present (see README); unsigned dev builds work without them.
import { spawnSync } from 'node:child_process';

const sh = args => { console.log('> electron-builder', args.join(' ')); return spawnSync('npx', ['electron-builder', ...args, '--publish', 'never'], { stdio: 'inherit', shell: process.platform === 'win32' }).status; };
const extra = process.argv.slice(2);
let code = 0;
if (process.platform === 'darwin') code = sh(['--mac', '--universal', ...extra]);
else if (process.platform === 'win32') code = sh(['--win', '--x64', '--arm64', ...extra]);
else {
  console.log('Linux host: macOS .dmg can only be produced on macOS (use CI or your Mac). Building an unpacked app and the Windows installer instead.');
  code = sh(['--dir', ...extra]);
  if (code === 0) { const w = sh(['--win', '--x64', '--arm64', '-c.win.signAndEditExecutable=false', ...extra]); if (w !== 0) console.log('Windows cross-build failed on this host (use the windows-latest runner / a Windows PC).'); }
}
process.exit(code);
