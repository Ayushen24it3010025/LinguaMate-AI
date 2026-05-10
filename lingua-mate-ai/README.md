# LinguaMate AI 🇮🇳

An Indian-first AI communication, translation, and webpage enhancement platform. LinguaMate AI translates webpages, understands difficult content, improves writing quality, and converts Hinglish naturally.

## 📂 Folder Structure

```text
lingua-mate-ai/
├── manifest.json       # Manifest V3 Configuration
├── popup.html          # Extension Popup UI
├── styles.css          # Premium Dark Mode UI Styles
├── popup.js            # UI Logic and Event Listeners
├── background.js       # Service Worker (API handling, Context Menus, Caching)
├── content.js          # DOM Traversal & Safe Text Replacement
└── content.css         # In-page UI (Loaders, Hover States)
```

## 🏗️ Production-Ready Architecture
1. **Content Script (`content.js`)**: Uses a `TreeWalker` to safely traverse DOM nodes, ignoring hidden elements, scripts, and styles. It batches text into chunks of 25 nodes to optimize API token limits and speed.
2. **Background Service Worker (`background.js`)**: Manages the OpenAI/Groq API securely. It maintains an LRU-style cache (`translationCache`) to avoid redundant API calls and lower costs. It dynamically generates tailored System Prompts based on user mode.
3. **Popup Interface (`popup.js` & `popup.html`)**: Built with vanilla HTML/CSS for ultra-fast load times. Follows a premium, minimalist design language inspired by Notion and Linear.

## 🚀 Setup Instructions

1. Clone or download this repository to your local machine.
2. Open Google Chrome and navigate to `chrome://extensions/`.
3. Enable **Developer mode** (toggle in the top right corner).
4. Click **Load unpacked** and select the `lingua-mate-ai` folder.
5. Pin the extension to your toolbar.
6. Click the extension icon, open the Settings (gear icon), and paste your OpenAI API Key.

## 🛠️ API Integration
The extension currently uses the OpenAI Chat Completions API (`gpt-4o-mini`). The background script intercepts text, wraps it in a strict JSON schema prompt, and asks the AI to process it while retaining the exact JSON structure. This ensures the Content Script can easily map the translated strings back to the exact DOM nodes.

*Note: You can easily swap the endpoint in `background.js` to use Anthropic Claude, Groq, or Gemini.*

## 📦 Chrome Web Store Publishing Guide

1. **Prepare Assets**: You need to create icons (`icon16.png`, `icon48.png`, `icon128.png`) and promotional banners (1280x800, 440x280). Place icons in an `icons/` folder and update `manifest.json`.
2. **Zip the Code**: Select all files inside the `lingua-mate-ai` folder and compress them into a `.zip` file.
3. **Developer Dashboard**: Go to the [Chrome Developer Dashboard](https://chrome.google.com/webstore/devconsole/) and pay the $5 registration fee if you haven't.
4. **Upload**: Click "New Item" and upload your `.zip` file.
5. **Fill Details**: Add the product description, upload your promotional images, and fill out the privacy policy. (Since you call external APIs, you must explicitly state that user text is sent to a third-party AI provider).
6. **Submit for Review**: Google will review the extension (usually takes 1-3 days). Once approved, it will be live!
