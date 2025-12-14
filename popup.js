const apiKeyInput = document.getElementById('apiKey');
const saveBtn = document.getElementById('saveBtn');
const toggleBtn = document.getElementById('toggleBtn');
const statusEl = document.getElementById('status');

// Load existing key state (masked)
chrome.storage.local.get(['openrouter_api_key'], (res) => {
    if (res.openrouter_api_key) {
        apiKeyInput.value = '••••-set-••••';
        statusEl.textContent = 'API key is set.';
    } else {
        statusEl.textContent = 'No API key saved.';
    }
});

saveBtn.addEventListener('click', () => {
    const val = apiKeyInput.value.trim();
    if (!val || val.includes('••••')) {
        statusEl.textContent = 'Enter a valid key to save.';
        return;
    }
    chrome.storage.local.set({ openrouter_api_key: val }, () => {
        statusEl.textContent = 'Saved!';
        apiKeyInput.value = '••••-set-••••';
        apiKeyInput.type = 'password';
        toggleBtn.textContent = 'Show';
    });
});

toggleBtn.addEventListener('click', () => {
    if (apiKeyInput.type === 'password') {
        // We are unmasking. 
        // If the value is the placeholder mask, fetch the real key.
        if (apiKeyInput.value === '••••-set-••••') {
            chrome.storage.local.get(['openrouter_api_key'], (res) => {
                if (res.openrouter_api_key) {
                    apiKeyInput.value = res.openrouter_api_key;
                }
                apiKeyInput.type = 'text';
                toggleBtn.textContent = 'Hide';
            });
        } else {
            // User typed something or it's already a real key
            apiKeyInput.type = 'text';
            toggleBtn.textContent = 'Hide';
        }
    } else {
        apiKeyInput.type = 'password';
        toggleBtn.textContent = 'Show';
    }
});
