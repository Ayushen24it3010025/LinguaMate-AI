// Context Menus
chrome.runtime.onInstalled.addListener(() => {
  chrome.contextMenus.create({
    id: "linguaMateTranslate",
    title: "LinguaMate: Translate / Process Selection",
    contexts: ["selection"]
  });
});

chrome.contextMenus.onClicked.addListener((info, tab) => {
  if (info.menuItemId === "linguaMateTranslate" && info.selectionText) {
    chrome.tabs.sendMessage(tab.id, {
      action: "PROCESS_SELECTION",
      text: info.selectionText
    });
  }
});

// Cache for translations to avoid redundant API calls
const translationCache = new Map();

// API Handling
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  if (request.action === "CALL_AI") {
    handleAIRequest(request.payload)
      .then(result => sendResponse({ success: true, data: result }))
      .catch(error => sendResponse({ success: false, error: error.message }));
    return true; // Indicates asynchronous response
  }
});

async function handleAIRequest({ texts, mode, targetLang }) {
  const result = await chrome.storage.local.get(['apiKey']);
  const apiKey = result.apiKey;

  if (!apiKey) {
    throw new Error("API Key not found. Please set it in the extension popup.");
  }

  // Create cache key based on inputs
  const cacheKey = JSON.stringify({ texts, mode, targetLang });
  if (translationCache.has(cacheKey)) {
    return translationCache.get(cacheKey);
  }

  const systemPrompt = generateSystemPrompt(mode, targetLang);
  
  try {
    // Standard OpenAI API structure (can be adapted for Groq, Anthropic, etc.)
    const response = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${apiKey}`
      },
      body: JSON.stringify({
        model: "gpt-4o-mini", // Fast and capable model
        messages: [
          { role: "system", content: systemPrompt },
          { role: "user", content: JSON.stringify(texts) }
        ],
        temperature: 0.3
      })
    });

    if (!response.ok) {
      const errorData = await response.json();
      throw new Error(errorData.error?.message || "API request failed");
    }

    const data = await response.json();
    const parsedResult = JSON.parse(data.choices[0].message.content);
    
    // Cache the result (max 100 items to prevent memory leaks)
    if (translationCache.size > 100) {
      const firstKey = translationCache.keys().next().value;
      translationCache.delete(firstKey);
    }
    translationCache.set(cacheKey, parsedResult);
    
    return parsedResult;
  } catch (error) {
    console.error("LinguaMate AI Error:", error);
    throw error;
  }
}

function generateSystemPrompt(mode, targetLang) {
  const indianContext = `
    CRITICAL CONTEXT: You are LinguaMate AI, an Indian-first communication assistant. 
    You deeply understand Indian English, Hinglish, regional nuances, and cultural context.
    - Never translate literally (e.g., "bhai" != "brother" in conversation, it means "bro/dude").
    - Preserve formatting, intent, tone, and readability.
    - Output MUST BE a valid JSON array of strings exactly corresponding to the input array size.
  `;

  let modeInstructions = "";

  switch (mode) {
    case "TRANSLATE_PAGE":
    case "TRANSLATE":
      modeInstructions = `Translate the provided array of texts into ${targetLang}. 
      If the text is already in the target language, just improve its clarity.
      Ensure it reads naturally like a human wrote it, avoiding robotic phrasing.`;
      break;
    case "PROFESSIONAL":
      modeInstructions = `Rewrite the array of texts to be highly professional, suitable for corporate Indian workplaces. Improve vocabulary and grammar.`;
      break;
    case "HINGLISH":
      modeInstructions = `Convert the array of texts into natural, conversational Hinglish (Hindi written in English alphabet). Keep it relatable and friendly.`;
      break;
    case "SIMPLIFY":
      modeInstructions = `Simplify the array of texts. Explain it as if talking to a high school student. Remove jargon and make it easy to understand.`;
      break;
    case "WHATSAPP":
      modeInstructions = `Rewrite the array of texts to sound like a casual WhatsApp message between friends in India. Use abbreviations where natural.`;
      break;
    case "GRAMMAR_FIX":
      modeInstructions = `Fix any grammatical errors in the array of texts while preserving the original meaning and tone perfectly.`;
      break;
    default:
      modeInstructions = `Translate or process the texts into ${targetLang} while improving clarity.`;
  }

  return `${indianContext}\n\n${modeInstructions}\n\nInput format: JSON Array of strings. Output format: JSON Array of strings matching the exact length and order of the input. Return ONLY the JSON array.`;
}
