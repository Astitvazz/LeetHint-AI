// ==================== IMPROVED POPUP.JS ====================
class LeetCodeHintPopup {
  constructor() {
    this.initializeElements();
    this.setupEventListeners();
    this.loadSettings();
    this.updateHelpText();
  }

  initializeElements() {
    this.getHintBtn = document.getElementById('getHint');
    this.llmProviderSelect = document.getElementById('llmProvider');
    this.apiKeyInput = document.getElementById('apiKey');
    this.saveKeyBtn = document.getElementById('saveKey');
    this.statusDiv = document.getElementById('status');
    this.helpTextDiv = document.getElementById('helpText');
    
    // Hint display elements
    this.hintSection = document.getElementById('hintSection');
    this.hintContent = document.getElementById('hintContent');
    this.hintTimestamp = document.getElementById('hintTimestamp');
    this.closeHintBtn = document.getElementById('closeHint');
    
    // Settings elements
    this.settingsToggle = document.getElementById('settingsToggle');
    this.settingsDiv = document.getElementById('settings');
  }

  setupEventListeners() {
    this.getHintBtn.addEventListener('click', () => this.handleGetHint());
    this.saveKeyBtn.addEventListener('click', () => this.saveSettings());
    this.llmProviderSelect.addEventListener('change', () => this.updateHelpText());
    
    // Hint display listeners
    this.closeHintBtn.addEventListener('click', () => this.hideHint());
    
    // Settings toggle
    this.settingsToggle.addEventListener('click', () => this.toggleSettings());
  }

  async loadSettings() {
    try {
      const result = await chrome.storage.sync.get(['llm_provider', 'api_key']);
      if (result.llm_provider) {
        this.llmProviderSelect.value = result.llm_provider;
      }
      if (result.api_key) {
        this.apiKeyInput.value = result.api_key;
      }
      this.updateHelpText();
    } catch (error) {
      console.error('Error loading settings:', error);
    }
  }

  updateHelpText() {
    const provider = this.llmProviderSelect.value;
    const helpTexts = {
      'groq': 'Get free API key from groq.com - Very fast inference with Llama models',
      'huggingface': 'Get free API key from huggingface.co - Access to many open models',
      'cohere': 'Get free trial API key from cohere.ai - Good for text generation',
      'together': 'Get free credits from together.ai - Various open source models',
      'fireworks': 'Get free credits from fireworks.ai - Fast Llama and other models',
      'anyscale': 'Get free trial from anyscale.com - Ray-powered AI inference',
      'deepseek': 'Get free trial from deepseek.com - DeepSeek coding models',
      'perplexity': 'Paid API key from perplexity.ai - Online search-enhanced AI',
      'mistral': 'Paid API key from mistral.ai - European AI company models',
      'anthropic': 'Paid API key from console.anthropic.com - Claude models',
      'openai': 'Paid API key from openai.com - GPT models',
      'replicate': 'Pay-per-use from replicate.com - Run open source models'
    };
    
    this.helpTextDiv.textContent = helpTexts[provider] || '';
    
    const placeholders = {
      'groq': 'Enter Groq API Key (gsk_...)',
      'huggingface': 'Enter HuggingFace API Key (hf_...)',
      'cohere': 'Enter Cohere API Key',
      'together': 'Enter Together AI API Key',
      'fireworks': 'Enter Fireworks API Key',
      'anyscale': 'Enter Anyscale API Key',
      'deepseek': 'Enter DeepSeek API Key',
      'perplexity': 'Enter Perplexity API Key (pplx-...)',
      'mistral': 'Enter Mistral API Key',
      'anthropic': 'Enter Anthropic API Key',
      'openai': 'Enter OpenAI API Key (sk-...)',
      'replicate': 'Enter Replicate API Key (r8_...)'
    };
    
    this.apiKeyInput.placeholder = placeholders[provider] || 'Enter API Key';
  }

  toggleSettings() {
    const isCollapsed = this.settingsDiv.classList.contains('collapsed');
    
    if (isCollapsed) {
      this.settingsDiv.classList.remove('collapsed');
      this.settingsToggle.textContent = '⚙️ Hide Settings';
    } else {
      this.settingsDiv.classList.add('collapsed');
      this.settingsToggle.textContent = '⚙️ Settings';
    }
  }

  async saveSettings() {
    const provider = this.llmProviderSelect.value;
    const apiKey = this.apiKeyInput.value.trim();
    
    if (!apiKey) {
      this.showStatus('Please enter an API key', 'error');
      return;
    }

    try {
      await chrome.storage.sync.set({ 
        llm_provider: provider,
        api_key: apiKey 
      });
      this.showStatus('Settings saved successfully!', 'success');
    } catch (error) {
      console.error('Error saving settings:', error);
      this.showStatus('Error saving settings', 'error');
    }
  }

  async handleGetHint() {
    try {
      this.getHintBtn.disabled = true;
      this.hideHint(); // Hide any existing hint
      this.showStatus('Checking LeetCode page...', 'loading');

      const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
      
      if (!tab || !tab.url) {
        this.showStatus('Unable to access current tab', 'error');
        return;
      }

      if (!tab.url.includes('leetcode.com/problems/')) {
        this.showStatus('Please open a LeetCode problem page first', 'error');
        return;
      }

      this.showStatus('Extracting problem data...', 'loading');

      // First, check if content script is already loaded
      let response;
      try {
        response = await this.sendMessageWithTimeout(tab.id, { action: 'extractData' }, 5000);
      } catch (error) {
        response = null;
      }

      // If content script didn't respond, try to inject it
      if (!response) {
        try {
          console.log('Injecting content script...');
          await chrome.scripting.executeScript({
            target: { tabId: tab.id },
            files: ['content.js']
          });
          // Wait for script to initialize
          await new Promise(resolve => setTimeout(resolve, 2000));
          
          // Try again after injection
          response = await this.sendMessageWithTimeout(tab.id, { action: 'extractData' }, 10000);
        } catch (scriptError) {
          console.error('Error injecting script:', scriptError);
        }
      }
      
      if (!response || !response.success) {
        this.showStatus('Failed to extract data. Please refresh the page and try again.', 'error');
        return;
      }

      const extractedData = response.data;
      
      if (!extractedData.title || extractedData.title === 'Problem title not found') {
        this.showStatus('Could not find problem title. Make sure you\'re on a problem page.', 'error');
        return;
      }

      this.showStatus('Sending to AI for analysis...', 'loading');

      const hint = await chrome.runtime.sendMessage({
        action: 'getAIHint',
        data: extractedData
      });

      if (!hint || hint.error) {
        this.showStatus(hint?.error || 'No response from AI service', 'error');
        return;
      }

      const now = Date.now();
      
      this.showStatus('Hint generated successfully!', 'success');
      
      // Show the hint immediately
      this.displayHint(hint.hint, now);

    } catch (error) {
      console.error('Error in handleGetHint:', error);
      if (error.message.includes('Could not establish connection')) {
        this.showStatus('Connection error. Please refresh the LeetCode page and try again.', 'error');
      } else {
        this.showStatus('An error occurred. Please try again.', 'error');
      }
    } finally {
      this.getHintBtn.disabled = false;
    }
  }

  async sendMessageWithTimeout(tabId, message, timeout = 5000) {
    return new Promise((resolve) => {
      const timeoutId = setTimeout(() => {
        resolve(null);
      }, timeout);

      chrome.tabs.sendMessage(tabId, message, (response) => {
        clearTimeout(timeoutId);
        if (chrome.runtime.lastError) {
          resolve(null);
        } else {
          resolve(response);
        }
      });
    });
  }

  displayHint(hint, timestamp) {
    this.hintContent.textContent = hint;
    
    // Format timestamp
    if (timestamp) {
      const date = new Date(timestamp);
      const timeStr = date.toLocaleTimeString();
      const dateStr = date.toLocaleDateString();
      this.hintTimestamp.textContent = `Generated: ${dateStr} at ${timeStr}`;
    } else {
      this.hintTimestamp.textContent = '';
    }
    
    // Show the hint section
    this.hintSection.style.display = 'block';
    
    // Hide status message
    this.statusDiv.style.display = 'none';
    
    // Scroll to hint if needed
    setTimeout(() => {
      this.hintSection.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }, 100);
  }

  hideHint() {
    this.hintSection.style.display = 'none';
  }

  showStatus(message, type) {
    this.statusDiv.textContent = message;
    this.statusDiv.className = `status ${type}`;
    this.statusDiv.style.display = 'block';
    
    // Hide hint when showing status
    if (type === 'loading') {
      this.hideHint();
    }
    
    // Auto-hide success messages
    if (type === 'success') {
      setTimeout(() => {
        this.statusDiv.style.display = 'none';
      }, 3000);
    }
  }
}

// Initialize popup when DOM loads
document.addEventListener('DOMContentLoaded', () => {
  new LeetCodeHintPopup();
});