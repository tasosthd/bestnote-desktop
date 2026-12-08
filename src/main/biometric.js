import { systemPreferences } from 'electron';
import { execFile } from 'node:child_process';
import { IS_MAC, IS_WIN } from './config.js';

/**
 * Optional biometric unlock.
 *  macOS   -> Touch ID via systemPreferences.promptTouchID
 *  Windows -> Windows Hello via WinRT UserConsentVerifier, called through Windows PowerShell (no native addon).
 *  else / any failure -> "unavailable": the UI simply keeps asking for the note password.
 * The biometric only releases a password that is already stored encrypted (safeStorage); notes stay encrypted on the server either way.
 */
const PS = mode => `
$ErrorActionPreference='Stop'
Add-Type -AssemblyName System.Runtime.WindowsRuntime
[void][Windows.Security.Credentials.UI.UserConsentVerifier,Windows.Security.Credentials.UI,ContentType=WindowsRuntime]
$m=([System.WindowsRuntimeSystemExtensions].GetMethods()|?{$_.Name -eq 'AsTask' -and $_.GetParameters().Count -eq 1 -and $_.GetParameters()[0].ParameterType.Name -eq 'IAsyncOperation\`1'})[0]
function Aw($o,$t){$k=$m.MakeGenericMethod($t).Invoke($null,@($o));$k.Wait(-1)|Out-Null;$k.Result}
${mode === 'check'
    ? "Write-Output (Aw ([Windows.Security.Credentials.UI.UserConsentVerifier]::CheckAvailabilityAsync()) ([Windows.Security.Credentials.UI.UserConsentVerifierAvailability]))"
    : "Write-Output (Aw ([Windows.Security.Credentials.UI.UserConsentVerifier]::RequestVerificationAsync('Unlock your BestNote note')) ([Windows.Security.Credentials.UI.UserConsentVerificationResult]))"}`;

const runPs = (mode, timeout) => new Promise(resolve => {
  const enc = Buffer.from(PS(mode), 'utf16le').toString('base64');
  execFile('powershell.exe', ['-NoProfile', '-NonInteractive', '-EncodedCommand', enc], { windowsHide: true, timeout }, (err, out) => resolve(err ? '' : String(out).trim()));
});

let winAvail = null;
export async function biometricAvailable() {
  try {
    if (IS_MAC) return systemPreferences.canPromptTouchID();
    if (IS_WIN) { if (winAvail === null) winAvail = (await runPs('check', 8000)) === 'Available'; return winAvail; }
  } catch { /* fall through */ }
  return false;
}
export const biometricLabel = () => (IS_MAC ? 'Touch ID' : IS_WIN ? 'Windows Hello' : '');

/** Resolves true only when the OS confirmed the user. */
export async function biometricVerify() {
  try {
    if (IS_MAC) { await systemPreferences.promptTouchID('unlock this locked note'); return true; }
    if (IS_WIN) return (await runPs('verify', 60000)) === 'Verified';
  } catch { /* cancelled or failed */ }
  return false;
}
