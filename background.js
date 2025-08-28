// ==================== BACKGROUND.JS ====================
// Service worker for handling API calls with multiple LLM providers

class BackgroundService {
  constructor() {
    this.setupMessageListener();
  }

  setupMessageListener() {
    chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
      if (request.action === 'getAIHint') {
        this.getAIHint(request.data).then(sendResponse);
        return true; // Keep message channel open for async response
      }
    });
  }

  async getAIHint(data) {
    try {
      // Get settings from storage
      const result = await chrome.storage.sync.get(['llm_provider', 'api_key']);
      if (!result.api_key) {
        return { error: 'Please configure your API key in settings' };
      }

      const provider = result.llm_provider || 'groq';
      const apiKey = result.api_key;
      
      const prompt = this.constructOptimizedPrompt(data);
      
      // Route to appropriate API based on provider
      switch (provider) {
        case 'groq':
          return await this.callGroqAPI(apiKey, prompt);
        case 'huggingface':
          return await this.callHuggingFaceAPI(apiKey, prompt);
        case 'cohere':
          return await this.callCohereAPI(apiKey, prompt);
        case 'together':
          return await this.callTogetherAPI(apiKey, prompt);
        case 'openai':
          return await this.callOpenAIAPI(apiKey, prompt);
        case 'anthropic':
          return await this.callAnthropicAPI(apiKey, prompt);
        case 'perplexity':
          return await this.callPerplexityAPI(apiKey, prompt);
        case 'mistral':
          return await this.callMistralAPI(apiKey, prompt);
        case 'deepseek':
          return await this.callDeepSeekAPI(apiKey, prompt);
        case 'fireworks':
          return await this.callFireworksAPI(apiKey, prompt);
        case 'replicate':
          return await this.callReplicateAPI(apiKey, prompt);
        case 'anyscale':
          return await this.callAnyscaleAPI(apiKey, prompt);
        default:
          return { error: 'Unknown LLM provider selected' };
      }

    } catch (error) {
      console.error('Error calling AI API:', error);
      return { error: 'Failed to get hint from AI service' };
    }
  }

  // Utility function to truncate text to approximate token limit
  truncateText(text, maxTokens = 200) {
    // Rough estimate: 1 token ≈ 4 characters for English text
    const maxChars = maxTokens * 3; // Conservative estimate
    if (text.length <= maxChars) return text;
    
    return text.substring(0, maxChars).trim() + '...';
  }

  // Groq API (Free, Fast, Recommended) - Optimized for token limits
  async callGroqAPI(apiKey, prompt) {
    const response = await fetch('https://api.groq.com/openai/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${apiKey}`
      },
      body: JSON.stringify({
        model: 'llama-3.1-8b-instant', // Fast and good model
        messages: [
          {
            role: 'system',
            content: "You are my LeetCode mentor, sitting beside me while I solve problems. Give me short, teacher-like hints that guide my thinking without revealing the full solution. Encourage me to think critically and question my approach. If my code is correct, respond with a brief motivating message. Keep every response concise, natural, and in the tone of a mentor nudging me in the right direction."
          },
          {
            role: 'user',
            content: prompt
          }
        ],
        max_tokens: 150, // Reduced token limit
        temperature: 0.7
      })
    });

    if (!response.ok) {
      const errorData = await response.json();
      return { error: `Groq API Error: ${errorData.error?.message || 'Unknown error'}` };
    }

    const aiResponse = await response.json();
    const hint = aiResponse.choices[0]?.message?.content || 'No hint generated';
    return { hint };
  }

  // Hugging Face Inference API (Free)
  async callHuggingFaceAPI(apiKey, prompt) {
    const response = await fetch('https://api-inference.huggingface.co/models/microsoft/DialoGPT-medium', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${apiKey}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        inputs: `You are my LeetCode mentor, sitting beside me while I solve problems. Give me short, teacher-like hints that guide my thinking without revealing the full solution. Encourage me to think critically and question my approach. If my code is correct, respond with a brief motivating message. Keep every response concise, natural, and in the tone of a mentor nudging me in the right direction.\n\n${prompt}\n\nHint:`,
        parameters: {
          max_length: 150,
          temperature: 0.7,
          return_full_text: false
        }
      })
    });

    if (!response.ok) {
      const errorData = await response.json();
      return { error: `HuggingFace API Error: ${errorData.error || 'Unknown error'}` };
    }

    const aiResponse = await response.json();
    const hint = Array.isArray(aiResponse) ? aiResponse[0]?.generated_text || 'No hint generated' : 'No hint generated';
    return { hint };
  }

  // Cohere API (Free Trial)
  async callCohereAPI(apiKey, prompt) {
    const response = await fetch('https://api.cohere.ai/v1/generate', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${apiKey}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        model: 'command-light',
        prompt: `You are my LeetCode mentor, sitting beside me while I solve problems. Give me short, teacher-like hints that guide my thinking without revealing the full solution. Encourage me to think critically and question my approach. If my code is correct, respond with a brief motivating message. Keep every response concise, natural, and in the tone of a mentor nudging me in the right direction:\n\n${prompt}\n\nHint:`,
        max_tokens: 150,
        temperature: 0.7,
        truncate: 'END'
      })
    });

    if (!response.ok) {
      const errorData = await response.json();
      return { error: `Cohere API Error: ${errorData.message || 'Unknown error'}` };
    }

    const aiResponse = await response.json();
    const hint = aiResponse.generations[0]?.text?.trim() || 'No hint generated';
    return { hint };
  }

  // Together AI (Free Credits)
  async callTogetherAPI(apiKey, prompt) {
    const response = await fetch('https://api.together.xyz/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${apiKey}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        model: 'NousResearch/Nous-Hermes-2-Mixtral-8x7B-DPO',
        messages: [
          {
            role: 'system',
            content: 'You are my LeetCode mentor, sitting beside me while I solve problems. Give me short, teacher-like hints that guide my thinking without revealing the full solution. Encourage me to think critically and question my approach. If my code is correct, respond with a brief motivating message. Keep every response concise, natural, and in the tone of a mentor nudging me in the right direction.'
          },
          {
            role: 'user',
            content: prompt
          }
        ],
        max_tokens: 150,
        temperature: 0.7
      })
    });

    if (!response.ok) {
      const errorData = await response.json();
      return { error: `Together API Error: ${errorData.error?.message || 'Unknown error'}` };
    }

    const aiResponse = await response.json();
    const hint = aiResponse.choices[0]?.message?.content || 'No hint generated';
    return { hint };
  }

  // OpenAI API (Paid)
  async callOpenAIAPI(apiKey, prompt) {
    const response = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${apiKey}`
      },
      body: JSON.stringify({
        model: 'gpt-3.5-turbo',
        messages: [
          {
            role: 'system',
            content: 'You are my LeetCode mentor, sitting beside me while I solve problems. Give me short, teacher-like hints that guide my thinking without revealing the full solution. Encourage me to think critically and question my approach. If my code is correct, respond with a brief motivating message. Keep every response concise, natural, and in the tone of a mentor nudging me in the right direction.'
          },
          {
            role: 'user',
            content: prompt
          }
        ],
        max_tokens: 150,
        temperature: 0.7
      })
    });

    if (!response.ok) {
      const errorData = await response.json();
      return { error: `OpenAI API Error: ${errorData.error?.message || 'Unknown error'}` };
    }

    const aiResponse = await response.json();
    const hint = aiResponse.choices[0]?.message?.content || 'No hint generated';
    return { hint };
  }

  // Anthropic API (Claude)
  async callAnthropicAPI(apiKey, prompt) {
    const response = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': apiKey,
        'anthropic-version': '2023-06-01'
      },
      body: JSON.stringify({
        model: 'claude-3-haiku-20240307',
        max_tokens: 150,
        messages: [
          {
            role: 'user',
            content: `You are my LeetCode mentor, sitting beside me while I solve problems. Give me short, teacher-like hints that guide my thinking without revealing the full solution. Encourage me to think critically and question my approach. If my code is correct, respond with a brief motivating message. Keep every response concise, natural, and in the tone of a mentor nudging me in the right direction.\n\n${prompt}`
          }
        ]
      })
    });

    if (!response.ok) {
      const errorData = await response.json();
      return { error: `Anthropic API Error: ${errorData.error?.message || 'Unknown error'}` };
    }

    const aiResponse = await response.json();
    const hint = aiResponse.content[0]?.text || 'No hint generated';
    return { hint };
  }

  // Perplexity API
  async callPerplexityAPI(apiKey, prompt) {
    const response = await fetch('https://api.perplexity.ai/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${apiKey}`
      },
      body: JSON.stringify({
        model: 'llama-3.1-sonar-small-128k-online',
        messages: [
          {
            role: 'system',
            content: 'You are my LeetCode mentor, sitting beside me while I solve problems. Give me short, teacher-like hints that guide my thinking without revealing the full solution. Encourage me to think critically and question my approach. If my code is correct, respond with a brief motivating message. Keep every response concise, natural, and in the tone of a mentor nudging me in the right direction.'
          },
          {
            role: 'user',
            content: prompt
          }
        ],
        max_tokens: 150,
        temperature: 0.7
      })
    });

    if (!response.ok) {
      const errorData = await response.json();
      return { error: `Perplexity API Error: ${errorData.error?.message || 'Unknown error'}` };
    }

    const aiResponse = await response.json();
    const hint = aiResponse.choices[0]?.message?.content || 'No hint generated';
    return { hint };
  }

  // Mistral AI API
  async callMistralAPI(apiKey, prompt) {
    const response = await fetch('https://api.mistral.ai/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${apiKey}`
      },
      body: JSON.stringify({
        model: 'mistral-small-latest',
        messages: [
          {
            role: 'system',
            content: 'You are my LeetCode mentor, sitting beside me while I solve problems. Give me short, teacher-like hints that guide my thinking without revealing the full solution. Encourage me to think critically and question my approach. If my code is correct, respond with a brief motivating message. Keep every response concise, natural, and in the tone of a mentor nudging me in the right direction.'
          },
          {
            role: 'user',
            content: prompt
          }
        ],
        max_tokens: 150,
        temperature: 0.7
      })
    });

    if (!response.ok) {
      const errorData = await response.json();
      return { error: `Mistral API Error: ${errorData.error?.message || 'Unknown error'}` };
    }

    const aiResponse = await response.json();
    const hint = aiResponse.choices[0]?.message?.content || 'No hint generated';
    return { hint };
  }

  // DeepSeek API
  async callDeepSeekAPI(apiKey, prompt) {
    const response = await fetch('https://api.deepseek.com/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${apiKey}`
      },
      body: JSON.stringify({
        model: 'deepseek-chat',
        messages: [
          {
            role: 'system',
            content: 'You are my LeetCode mentor, sitting beside me while I solve problems. Give me short, teacher-like hints that guide my thinking without revealing the full solution. Encourage me to think critically and question my approach. If my code is correct, respond with a brief motivating message. Keep every response concise, natural, and in the tone of a mentor nudging me in the right direction.'
          },
          {
            role: 'user',
            content: prompt
          }
        ],
        max_tokens: 150,
        temperature: 0.7
      })
    });

    if (!response.ok) {
      const errorData = await response.json();
      return { error: `DeepSeek API Error: ${errorData.error?.message || 'Unknown error'}` };
    }

    const aiResponse = await response.json();
    const hint = aiResponse.choices[0]?.message?.content || 'No hint generated';
    return { hint };
  }

  // Fireworks AI API
  async callFireworksAPI(apiKey, prompt) {
    const response = await fetch('https://api.fireworks.ai/inference/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${apiKey}`
      },
      body: JSON.stringify({
        model: 'accounts/fireworks/models/llama-v3p1-8b-instruct',
        messages: [
          {
            role: 'system',
            content: 'You are my LeetCode mentor, sitting beside me while I solve problems. Give me short, teacher-like hints that guide my thinking without revealing the full solution. Encourage me to think critically and question my approach. If my code is correct, respond with a brief motivating message. Keep every response concise, natural, and in the tone of a mentor nudging me in the right direction.'
          },
          {
            role: 'user',
            content: prompt
          }
        ],
        max_tokens: 150,
        temperature: 0.7
      })
    });

    if (!response.ok) {
      const errorData = await response.json();
      return { error: `Fireworks API Error: ${errorData.error?.message || 'Unknown error'}` };
    }

    const aiResponse = await response.json();
    const hint = aiResponse.choices[0]?.message?.content || 'No hint generated';
    return { hint };
  }

  // Replicate API
  async callReplicateAPI(apiKey, prompt) {
    const response = await fetch('https://api.replicate.com/v1/predictions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Token ${apiKey}`
      },
      body: JSON.stringify({
        version: "2c1608e18606fad2812020dc541930f2d0495ce32eee50074220b87300bc16e1",
        input: {
          prompt: `You are my LeetCode mentor, sitting beside me while I solve problems. Give me short, teacher-like hints that guide my thinking without revealing the full solution. Encourage me to think critically and question my approach. If my code is correct, respond with a brief motivating message. Keep every response concise, natural, and in the tone of a mentor nudging me in the right direction.\n\n${prompt}`,
          max_tokens: 150,
          temperature: 0.7
        }
      })
    });

    if (!response.ok) {
      const errorData = await response.json();
      return { error: `Replicate API Error: ${errorData.detail || 'Unknown error'}` };
    }

    const prediction = await response.json();
    
    // Poll for completion
    let result = prediction;
    while (result.status === 'starting' || result.status === 'processing') {
      await new Promise(resolve => setTimeout(resolve, 1000));
      const pollResponse = await fetch(`https://api.replicate.com/v1/predictions/${result.id}`, {
        headers: { 'Authorization': `Token ${apiKey}` }
      });
      result = await pollResponse.json();
    }

    if (result.status === 'succeeded') {
      const hint = result.output?.join('') || 'No hint generated';
      return { hint };
    } else {
      return { error: `Replicate Error: ${result.error || 'Prediction failed'}` };
    }
  }

  // Anyscale API
  async callAnyscaleAPI(apiKey, prompt) {
    const response = await fetch('https://api.endpoints.anyscale.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${apiKey}`
      },
      body: JSON.stringify({
        model: 'meta-llama/Llama-2-7b-chat-hf',
        messages: [
          {
            role: 'system',
            content: 'You are my LeetCode mentor, sitting beside me while I solve problems. Give me short, teacher-like hints that guide my thinking without revealing the full solution. Encourage me to think critically and question my approach. If my code is correct, respond with a brief motivating message. Keep every response concise, natural, and in the tone of a mentor nudging me in the right direction.'
          },
          {
            role: 'user',
            content: prompt
          }
        ],
        max_tokens: 150,
        temperature: 0.7
      })
    });

    if (!response.ok) {
      const errorData = await response.json();
      return { error: `Anyscale API Error: ${errorData.error?.message || 'Unknown error'}` };
    }

    const aiResponse = await response.json();
    const hint = aiResponse.choices[0]?.message?.content || 'No hint generated';
    return { hint };
  }

  // Optimized prompt construction with token limits
  constructOptimizedPrompt(data) {
    // Truncate long descriptions and code to fit within token limits
    const title = this.truncateText(data.title, 30);
    const description = this.truncateText(data.description, 300);
    const code = this.truncateText(data.code, 200);
    
    // Check if code looks like starter template
    const isStarterCode = code.includes('def ') && code.length < 100 || 
                         code.includes('class Solution') && code.length < 150 ||
                         code.includes('function') && code.length < 100;
    
    if (isStarterCode) {
      // For starter code, focus on problem understanding
      return `Problem: ${title}

Description: ${description}

Language: ${data.language}

I'm looking at this LeetCode problem. What approach should I consider? Give me a brief hint about the algorithm or data structure that might work, without giving away the solution.`;
    } else {
      // For existing code, provide debugging hints
      return `Problem: ${title}

My ${data.language} code:
${code}

This code isn't working correctly. Can you give me a brief hint about what might be wrong or what I should consider next? Don't give me the solution.`;
    }
  }
}

// Initialize background service
new BackgroundService();