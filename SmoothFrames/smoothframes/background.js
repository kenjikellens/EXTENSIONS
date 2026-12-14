// Sneltoets (standaard Alt+Shift+S) zet SmoothFrames aan of uit.
chrome.commands.onCommand.addListener((command) => {
  if (command !== 'toggle') return;
  chrome.storage.sync.get({ enabled: true }, ({ enabled }) => {
    chrome.storage.sync.set({ enabled: !enabled });
  });
});

// Zelf-update: install.bat vervangt de bestanden op schijf; hier herladen we de
// extensie zodra het versienummer op schijf afwijkt van de draaiende versie.
const CHECK_ALARM = 'sf-update-check';

async function checkForUpdate() {
  try {
    const res = await fetch(chrome.runtime.getURL('manifest.json'), { cache: 'no-store' });
    const onDisk = (await res.json()).version;
    if (onDisk && onDisk !== chrome.runtime.getManifest().version) chrome.runtime.reload();
  } catch (e) { /* negeren, volgende controle volgt */ }
}

chrome.alarms.create(CHECK_ALARM, { periodInMinutes: 0.5 });
chrome.alarms.onAlarm.addListener((a) => { if (a.name === CHECK_ALARM) checkForUpdate(); });
chrome.runtime.onStartup.addListener(checkForUpdate);
chrome.runtime.onInstalled.addListener(checkForUpdate);
