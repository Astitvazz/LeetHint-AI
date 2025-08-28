// ==================== ENHANCED CONTENT.JS ====================
// This script runs on LeetCode pages and extracts data with improved Monaco editor detection

// Prevent multiple injections
if (window.leetCodeHintsExtractorLoaded) {
  console.log('LeetCode Hints content script already loaded, skipping re-injection');
} else {
  window.leetCodeHintsExtractorLoaded = true;

class LeetCodeExtractor {
  constructor() {
    this.setupMessageListener();
    // Wait for Monaco editor to fully load
    setTimeout(() => {
      console.log('LeetCode AI Hints extension loaded on:', window.location.href);
      this.detectEditor();
    }, 2000);
  }

  // Detect and log available editors for debugging
  detectEditor() {
    console.log('=== Editor Detection ===');
    
    if (window.monaco) {
      console.log('Monaco available');
      const editors = window.monaco.editor.getEditors();
      console.log('Number of editors:', editors.length);
      
      editors.forEach((editor, index) => {
        const model = editor.getModel();
        if (model) {
          console.log(`Editor ${index}:`, {
            language: model.getLanguageId(),
            lineCount: model.getLineCount(),
            hasContent: model.getValue().length > 0
          });
        }
      });
    } else {
      console.log('Monaco not available yet');
    }
  }

  // Extract problem title
  extractProblemTitle() {
    const selectors = [
      '[data-cy="question-title"]',
      '.css-v3d350',
      'h1[class*="title"]',
      '.question-title h3',
      'div[data-track-load="description_content"] h3',
      'h1', 
      '[class*="title"]',
      'div[class*="question-title"]'
    ];
    
    for (const selector of selectors) {
      const element = document.querySelector(selector);
      if (element && element.textContent.trim()) {
        return element.textContent.trim();
      }
    }
    return 'Problem title not found';
  }

  // Extract problem description with smart truncation
  extractProblemDescription() {
    const selectors = [
      '[data-track-load="description_content"]',
      '.question-content',
      '.css-1jqueqk',
      'div[class*="question-content"]',
      '[class*="description"]',
      '.elfjS'
    ];
    
    for (const selector of selectors) {
      const element = document.querySelector(selector);
      if (element && element.textContent.trim()) {
        let text = element.textContent.trim();
        
        text = text.replace(/\s+/g, ' ');
        
        const exampleIndex = text.toLowerCase().indexOf('example');
        if (exampleIndex > 0 && exampleIndex < 800) {
          text = text.substring(0, exampleIndex).trim();
        }
        
        if (text.length > 500) {
          text = text.substring(0, 500).trim();
          const lastPeriod = text.lastIndexOf('.');
          if (lastPeriod > 300) {
            text = text.substring(0, lastPeriod + 1);
          }
          text += '...';
        }
        
        return text;
      }
    }
    return 'Problem description not found';
  }

  // Enhanced code extraction with better Monaco support
  extractCurrentCode() {
    try {
      let code = '';
      console.log('Starting code extraction...');
      
      // Method 1: Enhanced Monaco Editor detection
      if (window.monaco && window.monaco.editor) {
        // Try to get the active editor first
        const editors = window.monaco.editor.getEditors();
        console.log(`Found ${editors.length} Monaco editors`);
        
        // Look for the focused/active editor
        for (let i = 0; i < editors.length; i++) {
          const editor = editors[i];
          if (editor && editor.hasTextFocus && editor.hasTextFocus()) {
            const model = editor.getModel();
            if (model) {
              code = model.getValue();
              console.log(`Got code from focused editor ${i}, length: ${code.length}`);
              break;
            }
          }
        }
        
        // If no focused editor, try all editors
        if (!code || this.isCSSorHTML(code)) {
          for (let i = 0; i < editors.length; i++) {
            const editor = editors[i];
            const model = editor.getModel();
            if (model) {
              const tempCode = model.getValue();
              const language = model.getLanguageId();
              
              console.log(`Editor ${i}: language=${language}, length=${tempCode.length}`);
              
              // Prioritize programming languages
              if (language && ['javascript', 'python', 'java', 'cpp', 'c', 'go', 'rust', 'typescript'].includes(language)) {
                if (tempCode && tempCode.trim().length > 10 && !this.isCSSorHTML(tempCode)) {
                  code = tempCode;
                  console.log(`Selected code from editor ${i} with language ${language}`);
                  break;
                }
              }
            }
          }
        }
        
        // Fallback to any non-CSS/HTML content
        if (!code || this.isCSSorHTML(code)) {
          for (let i = 0; i < editors.length; i++) {
            const editor = editors[i];
            const model = editor.getModel();
            if (model) {
              const tempCode = model.getValue();
              if (tempCode && tempCode.trim().length > 10 && !this.isCSSorHTML(tempCode) && this.looksLikeCode(tempCode)) {
                code = tempCode;
                console.log(`Fallback: selected code from editor ${i}`);
                break;
              }
            }
          }
        }
      }

      // Method 2: Alternative Monaco detection through DOM
      if (!code || this.isCSSorHTML(code)) {
        console.log('Trying DOM-based Monaco detection...');
        
        // Look for Monaco editor containers with specific language attributes
        const languageSelectors = [
          '[data-mode-id="javascript"]',
          '[data-mode-id="python"]', 
          '[data-mode-id="java"]',
          '[data-mode-id="cpp"]',
          '[data-mode-id="c"]'
        ];
        
        for (const langSelector of languageSelectors) {
          const container = document.querySelector(langSelector);
          if (container) {
            const viewLines = container.querySelector('.view-lines');
            if (viewLines && viewLines.textContent) {
              const content = this.cleanMonacoText(viewLines.textContent);
              if (content.length > 20 && this.looksLikeCode(content)) {
                code = content;
                console.log(`Got code from ${langSelector}`);
                break;
              }
            }
          }
        }
      }

      // Method 3: Generic Monaco view-lines
      if (!code || this.isCSSorHTML(code)) {
        const viewLines = document.querySelectorAll('.monaco-editor .view-lines');
        for (const element of viewLines) {
          if (element.textContent) {
            const content = this.cleanMonacoText(element.textContent);
            if (content.length > 20 && !this.isCSSorHTML(content) && this.looksLikeCode(content)) {
              code = content;
              console.log('Got code from generic view-lines');
              break;
            }
          }
        }
      }

      // Method 4: CodeMirror fallback
      if (!code || this.isCSSorHTML(code)) {
        const codeMirror = document.querySelector('.CodeMirror');
        if (codeMirror && codeMirror.CodeMirror) {
          const cmCode = codeMirror.CodeMirror.getValue();
          if (cmCode && !this.isCSSorHTML(cmCode)) {
            code = cmCode;
            console.log('Got code from CodeMirror');
          }
        }
      }

      // Method 5: Textarea fallback
      if (!code || this.isCSSorHTML(code)) {
        const textareas = document.querySelectorAll('textarea');
        for (const textarea of textareas) {
          if (textarea.value && textarea.value.length > 20 && !this.isCSSorHTML(textarea.value) && this.looksLikeCode(textarea.value)) {
            code = textarea.value;
            console.log('Got code from textarea');
            break;
          }
        }
      }

      if (!code || code.trim().length < 10) {
        console.log('No valid code found');
        return 'No code found - try typing some code first';
      }

      // Clean and validate the extracted code
      code = this.cleanExtractedCode(code);
      
      // Final validation
      if (!this.looksLikeCode(code)) {
        console.log('Extracted content does not look like programming code');
        return 'No programming code found - please make sure you are in the code editor';
      }

      // Limit code length
      if (code.length > 800) {
        code = this.extractMainFunction(code);
        if (code.length > 800) {
          code = code.substring(0, 800) + '\n// ... (truncated)';
        }
      }

      console.log(`Final extracted code length: ${code.length}`);
      return code;
      
    } catch (error) {
      console.error('Error extracting code:', error);
      return 'Error extracting code';
    }
  }

  // Clean Monaco editor text (remove line numbers, etc.)
  cleanMonacoText(text) {
    // Monaco often includes line numbers and extra formatting
    return text
      .replace(/^\s*\d+\s*/gm, '') // Remove line numbers
      .replace(/\u00A0/g, ' ') // Replace non-breaking spaces
      .replace(/\s+/g, ' ') // Normalize whitespace
      .trim();
  }

  // Helper function to check if content is CSS or HTML
  isCSSorHTML(content) {
    if (!content || typeof content !== 'string') return true;
    
    const lowerContent = content.toLowerCase();
    
    const cssIndicators = [
      'position:', 'display:', 'margin:', 'padding:', 'color:', 'background:',
      'font-size:', 'border:', 'width:', 'height:', '.css', 'px;', 'rem;',
      'flex:', 'grid:', '@media', 'rgba(', 'rgb(', 'transform:', 'opacity:',
      'z-index:', 'overflow:', 'cursor:'
    ];
    
    const htmlIndicators = [
      '<div', '<span', '<p>', '<h1', '<h2', '<h3', '<html', '<head', '<body',
      'class=', 'id=', '<script', '<style', '</div>', '</span>', '<button',
      '<input', '<form'
    ];
    
    let cssMatches = 0;
    let htmlMatches = 0;
    
    for (const indicator of cssIndicators) {
      if (lowerContent.includes(indicator)) {
        cssMatches++;
      }
    }
    
    for (const indicator of htmlIndicators) {
      if (lowerContent.includes(indicator)) {
        htmlMatches++;
      }
    }
    
    // If it has many CSS or HTML indicators, it's likely not programming code
    return cssMatches > 2 || htmlMatches > 1;
  }

  // Helper function to check if content looks like programming code
  looksLikeCode(content) {
    if (!content || typeof content !== 'string') return false;
    
    const programmingIndicators = [
      // JavaScript
      'function', 'const ', 'let ', 'var ', '=>', 'console.log', 'return',
      // Python  
      'def ', 'import ', 'from ', 'print(', 'if __name__',
      // Java
      'public class', 'public static', 'private ', 'System.out',
      // C++
      '#include', 'int main', 'std::', 'cout', 'cin',
      // General programming
      'if (', 'for (', 'while (', '++', '--', '&&', '||', '===', '!==',
      'true', 'false', 'null', 'undefined', 'length', 'push', 'pop'
    ];
    
    let matches = 0;
    const lowerContent = content.toLowerCase();
    
    for (const indicator of programmingIndicators) {
      if (lowerContent.includes(indicator.toLowerCase())) {
        matches++;
      }
    }
    
    // Also check for common code patterns
    if (content.includes('{') && content.includes('}')) matches++;
    if (content.includes('(') && content.includes(')')) matches++;
    if (content.includes('[') && content.includes(']')) matches++;
    
    return matches >= 3;
  }

  // Helper function to clean extracted code
  cleanExtractedCode(code) {
    code = code.replace(/^\s*\d+\s+/gm, '');
    code = code.replace(/\n\s*\n\s*\n/g, '\n\n');
    code = code.trim();
    return code;
  }

  // Helper function to extract main function from code
  extractMainFunction(code) {
    if (code.includes('def ')) {
      const defMatch = code.match(/def\s+\w+.*?(?=\ndef\s|\nclass\s|$)/s);
      if (defMatch && defMatch[0].length < code.length * 0.8) {
        return defMatch[0];
      }
    }
    
    if (code.includes('function') || code.includes('=>')) {
      const funcMatch = code.match(/(?:function\s+\w+|const\s+\w+\s*=|let\s+\w+\s*=|var\s+\w+\s*=).*?(?=\n(?:function|const|let|var|\}$))/s);
      if (funcMatch && funcMatch[0].length < code.length * 0.8) {
        return funcMatch[0];
      }
    }
    
    if (code.includes('public ') && code.includes('class Solution')) {
      const methodMatch = code.match(/public\s+(?:static\s+)?\w+.*?\{.*?\}/s);
      if (methodMatch && methodMatch[0].length < code.length * 0.8) {
        return methodMatch[0];
      }
    }
    
    return code;
  }

  // Extract programming language
  extractLanguage() {
    // First try Monaco editor language detection
    if (window.monaco && window.monaco.editor) {
      const editors = window.monaco.editor.getEditors();
      for (const editor of editors) {
        const model = editor.getModel();
        if (model) {
          const language = model.getLanguageId();
          if (language && language !== 'plaintext') {
            return language;
          }
        }
      }
    }

    // Fallback to DOM selectors
    const selectors = [
      'button[id*="headlessui-listbox-button"]',
      '.lang-select',
      'select[name="lang"]',
      '[data-cy="lang-select"]',
      'button[class*="lang"]',
      '[class*="language-select"]'
    ];
    
    for (const selector of selectors) {
      const element = document.querySelector(selector);
      if (element && element.textContent.trim()) {
        const lang = element.textContent.trim().toLowerCase();
        if (lang.includes('python')) return 'python';
        if (lang.includes('java')) return 'java';
        if (lang.includes('javascript')) return 'javascript';
        if (lang.includes('c++') || lang.includes('cpp')) return 'cpp';
        return lang;
      }
    }
    
    // Detect from code syntax
    const code = this.extractCurrentCode();
    if (code.includes('def ') || code.includes('import ')) return 'python';
    if (code.includes('function') || code.includes('const ')) return 'javascript';
    if (code.includes('public class') || code.includes('import java')) return 'java';
    if (code.includes('#include') || code.includes('int main')) return 'cpp';
    
    return 'unknown';
  }

  // Main extraction function
  extractAllData() {
    const data = {
      title: this.extractProblemTitle(),
      description: this.extractProblemDescription(),
      code: this.extractCurrentCode(),
      language: this.extractLanguage(),
      url: window.location.href,
      timestamp: Date.now()
    };
    
    console.log('Extracted data lengths:', {
      title: data.title.length,
      description: data.description.length,
      code: data.code.length,
      language: data.language
    });
    
    return data;
  }

  // Listen for messages from popup
  setupMessageListener() {
    if (this.messageListener) {
      chrome.runtime.onMessage.removeListener(this.messageListener);
    }
    
    this.messageListener = (request, sender, sendResponse) => {
      console.log('Content script received message:', request);
      
      if (request.action === 'extractData') {
        try {
          const data = this.extractAllData();
          console.log('Sending data:', { 
            title: data.title.substring(0, 50), 
            codeStart: data.code.substring(0, 100),
            language: data.language 
          });
          sendResponse({ success: true, data: data });
        } catch (error) {
          console.error('Error in extractData:', error);
          sendResponse({ success: false, error: error.message });
        }
      }
      
      return true;
    };
    
    chrome.runtime.onMessage.addListener(this.messageListener);
  }
}

// Initialize the extractor
let extractor;

function initializeExtractor() {
  if (!extractor) {
    extractor = new LeetCodeExtractor();
    console.log('LeetCode AI Hints content script initialized');
  }
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initializeExtractor);
} else {
  initializeExtractor();
}

// Give Monaco more time to load
setTimeout(initializeExtractor, 3000);

} // End of the injection prevention block