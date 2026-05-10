const languages = {
    "en-GB": "English",
    "es-ES": "Spanish",
    "fr-FR": "French",
    "de-DE": "German",
    "it-IT": "Italian",
    "pt-PT": "Portuguese",
    "ru-RU": "Russian",
    "ja-JP": "Japanese",
    "ko-KR": "Korean",
    "zh-CN": "Chinese (Simplified)",
    "hi-IN": "Hindi",
    "ar-SA": "Arabic",
    "tr-TR": "Turkish",
    "nl-NL": "Dutch",
    "pl-PL": "Polish",
    "id-ID": "Indonesian",
    "th-TH": "Thai",
    "vi-VN": "Vietnamese",
    "sv-SE": "Swedish",
    "da-DK": "Danish",
    "fi-FI": "Finnish",
    "el-GR": "Greek",
    "he-IL": "Hebrew",
    "cs-CZ": "Czech",
    "hu-HU": "Hungarian",
    "ro-RO": "Romanian",
    "uk-UA": "Ukrainian"
};

const sourceLangSelect = document.getElementById('source-lang');
const targetLangSelect = document.getElementById('target-lang');
const sourceText = document.getElementById('source-text');
const targetText = document.getElementById('target-text');
const swapBtn = document.getElementById('swap-btn');
const clearBtn = document.getElementById('clear-btn');
const translateBtn = document.getElementById('translate-btn');
const copySourceBtn = document.getElementById('copy-source');
const copyTargetBtn = document.getElementById('copy-target');
const charCount = document.getElementById('char-count');

// Populate select dropdowns
function populateSelects() {
    for (let country_code in languages) {
        let selectedSource = country_code === "en-GB" ? "selected" : "";
        let selectedTarget = country_code === "es-ES" ? "selected" : "";
        
        let sourceOption = `<option value="${country_code}" ${selectedSource}>${languages[country_code]}</option>`;
        let targetOption = `<option value="${country_code}" ${selectedTarget}>${languages[country_code]}</option>`;
        
        sourceLangSelect.insertAdjacentHTML("beforeend", sourceOption);
        targetLangSelect.insertAdjacentHTML("beforeend", targetOption);
    }
}

populateSelects();

// Character count update
sourceText.addEventListener("keyup", () => {
    let count = sourceText.value.length;
    charCount.textContent = `${count} / 5000`;
    if(count > 5000) {
        sourceText.value = sourceText.value.substring(0, 5000);
        charCount.textContent = `5000 / 5000`;
    }
});

// Swap languages and text
swapBtn.addEventListener("click", () => {
    // Swap languages
    let tempLang = sourceLangSelect.value;
    sourceLangSelect.value = targetLangSelect.value;
    targetLangSelect.value = tempLang;
    
    // Swap text
    let tempText = sourceText.value;
    sourceText.value = targetText.value;
    targetText.value = tempText;
    
    // Update char count
    let count = sourceText.value.length;
    charCount.textContent = `${count} / 5000`;
});

// Clear source text
clearBtn.addEventListener("click", () => {
    sourceText.value = "";
    targetText.value = "";
    charCount.textContent = "0 / 5000";
});

// Copy to clipboard function
function copyToClipboard(text, btnElement) {
    if (!text) return;
    
    navigator.clipboard.writeText(text).then(() => {
        let icon = btnElement.querySelector('ion-icon');
        let originalName = icon.getAttribute('name');
        
        icon.setAttribute('name', 'checkmark-outline');
        icon.style.color = '#4ade80'; // Success color
        
        setTimeout(() => {
            icon.setAttribute('name', originalName);
            icon.style.color = '';
        }, 2000);
    });
}

copySourceBtn.addEventListener("click", () => copyToClipboard(sourceText.value, copySourceBtn));
copyTargetBtn.addEventListener("click", () => copyToClipboard(targetText.value, copyTargetBtn));

// Translate function
translateBtn.addEventListener("click", () => {
    let text = sourceText.value.trim();
    let translateFrom = sourceLangSelect.value;
    let translateTo = targetLangSelect.value;
    
    if(!text) return;
    
    targetText.setAttribute("placeholder", "Translating...");
    
    // Add loading state
    translateBtn.classList.add('loading');
    let btnIcon = translateBtn.querySelector('ion-icon');
    let originalIcon = btnIcon.getAttribute('name');
    btnIcon.setAttribute('name', 'sync-outline');
    
    let apiUrl = `https://api.mymemory.translated.net/get?q=${text}&langpair=${translateFrom}|${translateTo}`;
    
    fetch(apiUrl)
        .then(res => res.json())
        .then(data => {
            if (data.responseData.translatedText) {
                targetText.value = data.responseData.translatedText;
            } else {
                targetText.value = "Translation failed. Please try again.";
            }
        })
        .catch(err => {
            console.error("Translation error:", err);
            targetText.value = "An error occurred during translation.";
        })
        .finally(() => {
            targetText.setAttribute("placeholder", "Translation will appear here...");
            translateBtn.classList.remove('loading');
            btnIcon.setAttribute('name', originalIcon);
        });
});
