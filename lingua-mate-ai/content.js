// Listen for messages from popup or background script
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  if (request.action === 'TRANSLATE_PAGE') {
    sendResponse({ status: 'started' });
    translateFullPage(request.targetLang);
  } else if (request.action === 'PROCESS_SELECTION') {
    // Handling selection from context menu
    // You could inject a floating UI here instead of just console logging
    console.log("Processing selection:", request.text);
  }
});

// Full Page Translation Logic
async function translateFullPage(targetLang) {
  showPageLoader();
  
  // 1. Extract valid text nodes
  const textNodes = extractTextNodes();
  
  // 2. Batch nodes to avoid exceeding API limits
  const BATCH_SIZE = 25;
  const batches = [];
  
  for (let i = 0; i < textNodes.length; i += BATCH_SIZE) {
    batches.push(textNodes.slice(i, i + BATCH_SIZE));
  }

  // 3. Process batches sequentially (or concurrently if API allows)
  let processedCount = 0;
  
  for (const batch of batches) {
    const textsToTranslate = batch.map(node => node.textContent.trim());
    
    try {
      const response = await new Promise((resolve, reject) => {
        chrome.runtime.sendMessage({
          action: 'CALL_AI',
          payload: {
            texts: textsToTranslate,
            mode: 'TRANSLATE_PAGE',
            targetLang: targetLang
          }
        }, (res) => {
          if (res.success) resolve(res.data);
          else reject(new Error(res.error));
        });
      });

      // 4. Update DOM safely
      if (Array.isArray(response) && response.length === batch.length) {
        batch.forEach((node, index) => {
          if (response[index]) {
            node.textContent = response[index];
            node.parentElement.classList.add('linguamate-translated');
          }
        });
      }
    } catch (error) {
      console.error("Batch translation failed:", error);
    }
    
    processedCount += batch.length;
    updateLoaderProgress(processedCount, textNodes.length);
  }
  
  hidePageLoader();
}

function extractTextNodes() {
  const walker = document.createTreeWalker(
    document.body,
    NodeFilter.SHOW_TEXT,
    {
      acceptNode: function(node) {
        const parent = node.parentElement;
        if (!parent) return NodeFilter.FILTER_REJECT;
        
        // Ignore scripts, styles, noscripts, and already translated nodes
        const tagName = parent.tagName.toLowerCase();
        if (['script', 'style', 'noscript', 'code'].includes(tagName)) {
          return NodeFilter.FILTER_REJECT;
        }
        
        // Check if visible
        const style = window.getComputedStyle(parent);
        if (style.display === 'none' || style.visibility === 'hidden' || style.opacity === '0') {
          return NodeFilter.FILTER_REJECT;
        }

        // Only accept nodes with meaningful text (not just whitespace)
        if (node.textContent.trim().length > 2) {
          return NodeFilter.FILTER_ACCEPT;
        }
        
        return NodeFilter.FILTER_REJECT;
      }
    }
  );

  const nodes = [];
  let currentNode;
  while (currentNode = walker.nextNode()) {
    nodes.push(currentNode);
  }
  return nodes;
}

// Minimal UI overlay for loading states
function showPageLoader() {
  if (document.getElementById('linguamate-loader')) return;
  
  const loader = document.createElement('div');
  loader.id = 'linguamate-loader';
  loader.innerHTML = `
    <div class="lm-spinner"></div>
    <div class="lm-text">LinguaMate AI is translating... <span id="lm-progress">0%</span></div>
  `;
  document.body.appendChild(loader);
}

function updateLoaderProgress(current, total) {
  const progressEl = document.getElementById('lm-progress');
  if (progressEl) {
    const percent = Math.round((current / total) * 100);
    progressEl.textContent = `${percent}%`;
  }
}

function hidePageLoader() {
  const loader = document.getElementById('linguamate-loader');
  if (loader) {
    loader.innerHTML = `<div class="lm-text" style="color: #10b981;">Translation Complete! ✨</div>`;
    setTimeout(() => loader.remove(), 2000);
  }
}
