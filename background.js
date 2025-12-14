// OpenRouter API endpoint
const API_ENDPOINT = 'https://openrouter.ai/api/v1/chat/completions';

// Read the prompt from prompt.txt
let SYSTEM_PROMPT = '';

fetch(chrome.runtime.getURL('prompt.txt'))
    .then(response => response.text())
    .then(text => {
        SYSTEM_PROMPT = text.trim();
    })
    .catch(error => {
        console.error('Error loading prompt:', error);
        SYSTEM_PROMPT = "Error loading prompt. Using default: Give answer to the question:";
    });

chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
    if (request.action === 'analyzeText') {
        const performAnalysis = (apiKey) => {
            if (!apiKey || !apiKey.trim()) {
                sendResponse({
                    result: 'Error: OpenRouter API key not set. Open the extension popup to add your API key.',
                    isComplete: true
                });
                return;
            }

            const doRequest = () => {
                return fetch(API_ENDPOINT, {
                    method: 'POST',
                    headers: {
                        'Authorization': `Bearer ${apiKey}`,
                        'Content-Type': 'application/json',
                        // Optional: Site URL and Title for OpenRouter rankings
                        // 'HTTP-Referer': 'https://github.com/your-repo/blackbird', 
                        // 'X-Title': 'BlackBird Extension'
                    },
                    body: JSON.stringify({
                        model: 'openai/gpt-5.2-chat', // Using a high-quality default
                        messages: [
                            {
                                role: 'system',
                                content: SYSTEM_PROMPT || 'Answer the user clearly and concisely.'
                            },
                            {
                                role: 'user',
                                content: request.text
                            }
                        ]
                    })
                }).then(response => {
                    if (!response.ok) {
                        return response.text().then(t => { throw new Error(`HTTP ${response.status}: ${t}`); });
                    }
                    return response.json();
                });
            };

            doRequest()
                .then(data => {
                    let text = '';
                    if (data.choices && data.choices.length > 0 && data.choices[0].message) {
                        text = data.choices[0].message.content;
                    } else if (data.error) {
                        throw new Error(data.error.message || 'Unknown API Error');
                    } else {
                        text = 'No content received from API.';
                    }
                    sendResponse({ result: text, isComplete: true });
                })
                .catch(error => {
                    console.error('OpenRouter API Error:', error);
                    sendResponse({ result: `Error: ${error.message}`, isComplete: true });
                });
        };

        chrome.storage.local.get(['openrouter_api_key'], (res) => {
            performAnalysis(res.openrouter_api_key);
        });

        return true; // Required for async response
    }
}); 