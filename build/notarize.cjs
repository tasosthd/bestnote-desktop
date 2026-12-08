// electron-builder afterSign hook: notarize only when APPLE_ID, APPLE_APP_SPECIFIC_PASSWORD and TEAM_ID are all set.
const path = require('node:path');
exports.default = async function notarizing(context) {
  const { electronPlatformName, appOutDir } = context;
  if (electronPlatformName !== 'darwin') return;
  const { APPLE_ID, APPLE_APP_SPECIFIC_PASSWORD, TEAM_ID } = process.env;
  if (!APPLE_ID || !APPLE_APP_SPECIFIC_PASSWORD || !TEAM_ID) { console.log('[notarize] skipped (APPLE_ID / APPLE_APP_SPECIFIC_PASSWORD / TEAM_ID not set): unsigned dev build'); return; }
  if (context.packager.platformSpecificBuildOptions.mas) return;
  const { notarize } = require('@electron/notarize');
  const appName = context.packager.appInfo.productFilename;
  console.log('[notarize] submitting', appName);
  await notarize({ tool: 'notarytool', appPath: path.join(appOutDir, `${appName}.app`), appleId: APPLE_ID, appleIdPassword: APPLE_APP_SPECIFIC_PASSWORD, teamId: TEAM_ID });
};
