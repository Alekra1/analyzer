// Inject global styles
const styleSheet = document.createElement('style');
styleSheet.textContent = `
    ::selection {
        background-color: rgba(246, 255, 192, 0.39) !important;
        color: inherit !important;
    }
    ::-moz-selection {
        background-color: rgba(246, 255, 192, 0.39) !important;
        color: inherit !important;
    }
    .loading-dots:after {
        content: '.';
        animation: dots 1.5s steps(5, end) infinite;
    }
    @keyframes dots {
        0%, 20% { content: '.'; }
        40% { content: '..'; }
        60% { content: '...'; }
        80%, 100% { content: ''; }
    }
    #ai-analyzer-btn {
        position: absolute;
        z-index: 2147483647; /* Max z-index */
        background: black;
        color: white;
        border: 2px solid rgba(255, 255, 255, 0.8);
        border-radius: 4px;
        padding: 6px 12px;
        font-size: 13px;
        font-family: sans-serif;
        font-weight: bold;
        cursor: pointer;
        box-shadow: 0 2px 5px rgba(0,0,0,0.2);
        transition: opacity 0.2s;
    }
    #ai-analyzer-btn:hover {
        background: #333;
    }
    #ai-analyzer-result-box {
        position: absolute;
        z-index: 2147483647; /* Max z-index */
        background: white;
        border: 1px solid #ddd;
        border-radius: 8px;
        padding: 12px;
        max-width: 400px;
        min-width: 200px;
        max-height: 300px;
        box-shadow: 0 4px 15px rgba(0, 0, 0, 0.15);
        font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Arial, sans-serif;
        font-size: 14px;
        line-height: 1.4;
        color: #333;
        overflow-y: auto;
        word-wrap: break-word;
        white-space: pre-wrap;
    }
    /* Minimal scrollbar styling */
    #ai-analyzer-result-box::-webkit-scrollbar { width: 8px; }
    #ai-analyzer-result-box::-webkit-scrollbar-track { background: #f1f1f1; }
    #ai-analyzer-result-box::-webkit-scrollbar-thumb { background: #888; border-radius: 4px; }
`;
document.head.appendChild(styleSheet);

// Create the "Analyze" button
const analyzeBtn = document.createElement('button');
analyzeBtn.id = 'ai-analyzer-btn';
analyzeBtn.textContent = 'Analyze';
analyzeBtn.style.display = 'none';
document.body.appendChild(analyzeBtn);

// Create result box element
const resultBox = document.createElement('div');
resultBox.id = 'ai-analyzer-result-box';
resultBox.style.display = 'none';
document.body.appendChild(resultBox);

let selectionTimeout;
let lastSelection = null;
let currentRect = null;
let isAnalysing = false;

// Function to position an element relative to the selection
const positionElement = (element, rect) => {
    if (!rect) return;
    const scrollX = window.scrollX;
    const scrollY = window.scrollY;
    const viewportHeight = window.innerHeight;
    const viewportWidth = window.innerWidth;

    // Estimate element height
    const elementHeight = element.id === 'ai-analyzer-btn' ? 40 : (element.offsetHeight || 150);
    const elementWidth = element.id === 'ai-analyzer-btn' ? 80 : (element.offsetWidth || 300);

    // Calculate positions
    let top = rect.bottom + scrollY + 10;
    let left = rect.left + scrollX;

    // Flip to top if not enough space below
    if (top + elementHeight > scrollY + viewportHeight) {
        top = rect.top + scrollY - elementHeight - 10;
    }

    // Adjust horizontal to fit
    if (left + elementWidth > viewportWidth) {
        left = viewportWidth - elementWidth - 10;
    }
    left = Math.max(10, left);

    element.style.top = `${top}px`;
    element.style.left = `${left}px`;
};

// Handle text selection
document.addEventListener('selectionchange', () => {
    if (isAnalysing) return; // Don't hide/move while analysing

    clearTimeout(selectionTimeout);

    selectionTimeout = setTimeout(() => {
        const selectedText = window.getSelection().toString().trim();

        if (selectedText.length > 0 && selectedText !== lastSelection) {
            lastSelection = selectedText;
            const selection = window.getSelection();
            if (selection.rangeCount > 0) {
                const range = selection.getRangeAt(0);
                currentRect = range.getBoundingClientRect();

                // Show button, hide result box
                resultBox.style.display = 'none';
                analyzeBtn.style.display = 'block';
                positionElement(analyzeBtn, currentRect);
            }
        } else if (selectedText.length === 0) {
            lastSelection = null;
            analyzeBtn.style.display = 'none';
            resultBox.style.display = 'none';
        }
    }, 500);
});

// Analyze Button Handlers
analyzeBtn.addEventListener('mousedown', (e) => {
    // Prevent default to keep text selection active
    e.preventDefault();
    // Stop propagation so it doesn't trigger document listeners
    e.stopPropagation();
});

analyzeBtn.addEventListener('click', (e) => {
    // Stop propagation so document click listener doesn't hide everything immediately
    e.stopPropagation();

    const selectedText = window.getSelection().toString().trim();
    if (!selectedText) {
        console.log('No text selected');
        return;
    }

    console.log('Analyzing text:', selectedText.substring(0, 20) + '...');

    // Hide button, show loading
    isAnalysing = true;
    analyzeBtn.style.display = 'none';

    resultBox.innerHTML = '<div class="loading-dots">Analyzing</div>';
    resultBox.style.display = 'block';

    // Position result box where the button was or relative to selection
    if (currentRect) {
        positionElement(resultBox, currentRect);
    }

    // Send message to background
    chrome.runtime.sendMessage({
        action: 'analyzeText',
        text: selectedText
    }, response => {
        isAnalysing = false;
        if (chrome.runtime.lastError) {
            console.error('Runtime error:', chrome.runtime.lastError);
            resultBox.textContent = 'Error: ' + chrome.runtime.lastError.message;
            return;
        }

        console.log('Got response:', response);
        if (response && response.isComplete) {
            resultBox.textContent = response.result;
            // Re-position as height might change
            if (currentRect) positionElement(resultBox, currentRect);
        } else {
            resultBox.textContent = 'No response data.';
        }
    });
});

// Hide UI when clicking outside
document.addEventListener('click', (e) => {
    // If clicking the button (logic handled in mousedown), ignore.
    if (e.target === analyzeBtn) return;

    // If clicking inside result box, ignore.
    if (resultBox.contains(e.target)) return;

    // Otherwise hide
    analyzeBtn.style.display = 'none';
    resultBox.style.display = 'none';
    isAnalysing = false;
});

// Reposition on resize
window.addEventListener('resize', () => {
    if (currentRect) {
        if (analyzeBtn.style.display !== 'none') positionElement(analyzeBtn, currentRect);
        if (resultBox.style.display !== 'none') positionElement(resultBox, currentRect);
    }
}); 