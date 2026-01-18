/**
 * Shared xAI (Grok) Client
 * 
 * All AI calls across the platform should use this client to ensure
 * consistent usage of xAI's Grok models.
 */

export interface XAIRequestOptions {
  model?: 'grok-4-fast' | 'grok-4' | 'grok-vision-preview';
  messages: Array<{
    role: 'system' | 'user' | 'assistant';
    content: string | Array<{ type: string; text?: string; image_url?: { url: string } }>;
  }>;
  temperature?: number;
  maxTokens?: number;
  stream?: boolean;
  responseFormat?: { type: 'json_object' } | { type: 'text' };
}

export interface XAIResponse {
  id: string;
  choices: Array<{
    index: number;
    message: {
      role: string;
      content: string;
    };
    finish_reason: string;
  }>;
  usage?: {
    prompt_tokens: number;
    completion_tokens: number;
    total_tokens: number;
  };
}

export interface XAIError {
  error: {
    message: string;
    type: string;
    code: string;
  };
}

const XAI_API_URL = 'https://api.x.ai/v1/chat/completions';

/**
 * Get the xAI API key from environment
 */
export function getXAIApiKey(): string {
  const apiKey = Deno.env.get('GROK_API_KEY');
  if (!apiKey) {
    throw new Error('GROK_API_KEY not configured. Please add your xAI API key to secrets.');
  }
  return apiKey;
}

/**
 * Make a request to xAI's Grok API
 */
export async function callXAI(options: XAIRequestOptions): Promise<XAIResponse> {
  const apiKey = getXAIApiKey();
  
  const {
    model = 'grok-4-fast',
    messages,
    temperature = 0.7,
    maxTokens = 4096,
    stream = false,
    responseFormat,
  } = options;

  const body: Record<string, unknown> = {
    model,
    messages,
    temperature,
    max_tokens: maxTokens,
    stream,
  };

  if (responseFormat) {
    body.response_format = responseFormat;
  }

  const response = await fetch(XAI_API_URL, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${apiKey}`,
    },
    body: JSON.stringify(body),
  });

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({ error: { message: response.statusText } }));
    console.error('[xAI Client] Error:', errorData);
    throw new Error(`xAI API error: ${errorData.error?.message || response.statusText}`);
  }

  return response.json();
}

/**
 * Make a streaming request to xAI's Grok API
 */
export async function callXAIStream(options: XAIRequestOptions): Promise<ReadableStream> {
  const apiKey = getXAIApiKey();
  
  const {
    model = 'grok-4-fast',
    messages,
    temperature = 0.7,
    maxTokens = 8192,
  } = options;

  const response = await fetch(XAI_API_URL, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model,
      messages,
      temperature,
      max_tokens: maxTokens,
      stream: true,
    }),
  });

  if (!response.ok) {
    const errorText = await response.text();
    console.error('[xAI Client] Stream error:', errorText);
    throw new Error(`xAI API stream error: ${response.status}`);
  }

  if (!response.body) {
    throw new Error('No response body for stream');
  }

  return response.body;
}

/**
 * Quick helper for simple completions
 */
export async function grokComplete(
  prompt: string,
  options?: {
    system?: string;
    model?: XAIRequestOptions['model'];
    temperature?: number;
    maxTokens?: number;
  }
): Promise<string> {
  const messages: XAIRequestOptions['messages'] = [];
  
  if (options?.system) {
    messages.push({ role: 'system', content: options.system });
  }
  
  messages.push({ role: 'user', content: prompt });
  
  const response = await callXAI({
    model: options?.model || 'grok-4-fast',
    messages,
    temperature: options?.temperature,
    maxTokens: options?.maxTokens,
  });
  
  return response.choices[0]?.message?.content || '';
}

/**
 * Helper for vision tasks
 */
export async function grokVision(
  imageUrl: string,
  instruction: string,
  options?: {
    system?: string;
    maxTokens?: number;
  }
): Promise<string> {
  const messages: XAIRequestOptions['messages'] = [];
  
  if (options?.system) {
    messages.push({ role: 'system', content: options.system });
  }
  
  messages.push({
    role: 'user',
    content: [
      { type: 'text', text: instruction },
      { type: 'image_url', image_url: { url: imageUrl } },
    ],
  });
  
  const response = await callXAI({
    model: 'grok-vision-preview',
    messages,
    maxTokens: options?.maxTokens || 2000,
  });
  
  return response.choices[0]?.message?.content || '';
}

/**
 * Helper for JSON responses
 */
export async function grokJSON<T = unknown>(
  prompt: string,
  options?: {
    system?: string;
    model?: XAIRequestOptions['model'];
    temperature?: number;
  }
): Promise<T> {
  const messages: XAIRequestOptions['messages'] = [];
  
  if (options?.system) {
    messages.push({ role: 'system', content: options.system });
  }
  
  messages.push({ role: 'user', content: prompt });
  
  const response = await callXAI({
    model: options?.model || 'grok-4-fast',
    messages,
    temperature: options?.temperature || 0.3,
    responseFormat: { type: 'json_object' },
  });
  
  const content = response.choices[0]?.message?.content || '{}';
  return JSON.parse(content);
}
