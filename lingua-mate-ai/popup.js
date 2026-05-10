document.addEventListener('DOMContentLoaded', () => {
  // UI Elements
  const settingsBtn = document.getElementById('settingsBtn');
  const settingsPanel = document.getElementById('settingsPanel');
  const apiKeyInput = document.getElementById('apiKey');
  const saveKeyBtn = document.getElementById('saveKeyBtn');
  const targetLangSelect = document.getElementById('targetLang');
  const translatePageBtn = document.getElementById('translatePageBtn');
  const modeItems = document.querySelectorAll('.mode-item');
  const statusBox = document.getElementById('statusBox');
  const statusText = document.getElementById('statusText');

  // Load Settings
  chrome.storage.local.get(['apiKey', 'targetLang', 'activeMode'], (result) => {
    if (result.apiKey) apiKeyInput.value = result.apiKey;
    if (result.targetLang) targetLangSelect.value = result.targetLang;
    if (result.activeMode) {
      setActiveMode(result.activeMode);
    }
  });

  // Settings Toggle
  settingsBtn.addEventListener('click', () => {
    settingsPanel.classList.toggle('hidden');
  });

  // Save API Key
  saveKeyBtn.addEventListener('click', () => {
    const key = apiKeyInput.value.trim();
    chrome.storage.local.set({ apiKey: key }, () => {
      saveKeyBtn.textContent = 'Saved!';
      saveKeyBtn.style.color = 'var(--success)';
      saveKeyBtn.style.borderColor = 'var(--success)';
      setTimeout(() => {
        saveKeyBtn.textContent = 'Save Key';
        saveKeyBtn.style.color = '';
        saveKeyBtn.style.borderColor = '';
        settingsPanel.classList.add('hidden');
      }, 1500);
    });
  });

  // Save Target Language
  targetLangSelect.addEventListener('change', (e) => {
    chrome.storage.local.set({ targetLang: e.target.value });
  });

  // Mode Selection
  modeItems.forEach(item => {
    item.addEventListener('click', () => {
      const mode = item.dataset.mode;
      setActiveMode(mode);
      chrome.storage.local.set({ activeMode: mode });
    });
  });

  function setActiveMode(mode) {
    modeItems.forEach(i => i.classList.remove('active'));
    const activeItem = document.querySelector(`.mode-item[data-mode="${mode}"]`);
    if (activeItem) activeItem.classList.add('active');
  }

  // Full Page Translation
  translatePageBtn.addEventListener('click', async () => {
    const targetLang = targetLangSelect.value;
    
    // Check if API key exists
    const result = await chrome.storage.local.get(['apiKey']);
    if (!result.apiKey) {
      settingsPanel.classList.remove('hidden');
      apiKeyInput.focus();
      return;
    }

    showStatus('Scanning webpage...');
    translatePageBtn.disabled = true;

    // Send message to background script to trigger translation
    chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
      chrome.tabs.sendMessage(tabs[0].id, {
        action: 'TRANSLATE_PAGE',
        targetLang: targetLang
      }, (response) => {
        if (chrome.runtime.lastError) {
          hideStatus();
          translatePageBtn.disabled = false;
          // Inject script if not already injected
          chrome.scripting.executeScript({
            target: { tabId: tabs[0].id },
            files: ['content.js']
          }).then(() => {
            translatePageBtn.click(); // Retry
          });
          return;
        }
        
        if (response && response.status === 'started') {
          showStatus('Translating content...');
          // Optional: Listen for progress events here
          setTimeout(() => {
            hideStatus();
            translatePageBtn.disabled = false;
            window.close();
          }, 2000); // Close popup after indicating it started
        }
      });
    });
  });

  function showStatus(text) {
    statusText.textContent = text;
    statusBox.classList.remove('hidden');
  }

  function hideStatus() {
    statusBox.classList.add('hidden');
  }
});
