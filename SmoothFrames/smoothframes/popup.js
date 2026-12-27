const $ = (id) => document.getElementById(id);
let host = '';
let settings = { ...SF.DEFAULTS };
$('ver').textContent = 'v' + chrome.runtime.getManifest().version;
const preset = $('preset');
for (const [value, label] of Object.entries(SF.PROFILE_LABELS)) {
  preset.add(new Option(label, value));
}

chrome.storage.sync.get(SF.DEFAULTS, async (s) => {
  settings = s;
  $('enabled').checked = s.enabled;
  $('mode').value = s.mode;
  preset.value = Object.hasOwn(SF.PROFILE_LABELS, s.preset) ? s.preset : 'balanced';
  preset.disabled = false;
  $('badge').checked = s.showBadge;
  try {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    if (tab && tab.url && /^https?:/.test(tab.url)) {
      host = new URL(tab.url).hostname;
      $('host').textContent = host;
      $('siteOff').checked = s.disabledHosts.includes(host);
    } else {
      $('siteOff').disabled = true;
    }
  } catch (e) {
    $('siteOff').disabled = true;
  }
});

$('enabled').onchange = (e) => chrome.storage.sync.set({ enabled: e.target.checked });
$('mode').onchange = (e) => chrome.storage.sync.set({ mode: e.target.value });
preset.onchange = () => {
  const update = SF.settingsForPreset(settings, preset.value);
  chrome.storage.sync.set(update, () => {
    if (chrome.runtime.lastError) preset.value = settings.preset;
  });
};
chrome.storage.onChanged.addListener((changes, area) => {
  if (area !== 'sync') return;
  if (changes.adv) settings.adv = changes.adv.newValue ?? SF.DEFAULTS.adv;
  if (changes.preset) {
    settings.preset = changes.preset.newValue ?? SF.DEFAULTS.preset;
    preset.value = settings.preset;
  }
});
$('badge').onchange = (e) => chrome.storage.sync.set({ showBadge: e.target.checked });
$('adv').onclick = () => chrome.runtime.openOptionsPage();
$('siteOff').onchange = (e) => {
  if (!host) return;
  chrome.storage.sync.get({ disabledHosts: [] }, ({ disabledHosts }) => {
    const set = new Set(disabledHosts);
    if (e.target.checked) set.add(host); else set.delete(host);
    chrome.storage.sync.set({ disabledHosts: [...set] });
  });
};
