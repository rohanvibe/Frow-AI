// Groq Provider (Qwen Models)
import { BaseProvider } from './base';
import { ChatCompletionRequest, ChatCompletionResponse } from '../types';

export class GroqProvider extends BaseProvider {
  name = 'Groq';
  model: string;

  constructor(apiKey: string, model: string) {
    super(apiKey, 'https://api.groq.com/openai/v1');
    this.model = model;
  }

  async complete(request: ChatCompletionRequest): Promise<ChatCompletionResponse> {
    // Clean messages to remove any properties Groq doesn't support
    const cleanedMessages = request.messages.map(({ role, content, name, tool_call_id }) => {
      const msg: any = { role, content };
      if (name) msg.name = name;
      if (tool_call_id) msg.tool_call_id = tool_call_id;
      return msg;
    });

    const response = await this.makeRequest('/chat/completions', {
      model: this.model,
      messages: cleanedMessages,
      tools: request.tools,
      tool_choice: request.tool_choice,
      temperature: request.temperature || 0.1,
      max_tokens: request.max_tokens || 4096,
      stream: false,
    });

    const data = await response.json();
    
    if (data.error) {
      throw new Error(`Groq API Error: ${this.sanitizeErrorMessage(data.error.message || JSON.stringify(data.error))}`);
    }
    
    const message = data.choices?.[0]?.message;
    if (!message) {
      throw new Error(`Groq API Error: ${this.sanitizeErrorMessage('Empty response from provider')}`);
    }

    return {
      content: message.content || '',
      tool_calls: message.tool_calls,
      model: this.model,
      usage: data.usage,
    };
  }

  async streamWithTools(request: ChatCompletionRequest) {
    // Clean messages to remove any properties Groq doesn't support
    const cleanedMessages = request.messages.map(({ role, content, name, tool_call_id }) => {
      const msg: any = { role, content };
      if (name) msg.name = name;
      if (tool_call_id) msg.tool_call_id = tool_call_id;
      return msg;
    });

    const response = await this.makeRequest('/chat/completions', {
      model: this.model,
      messages: cleanedMessages,
      tools: request.tools,
      tool_choice: request.tool_choice,
      temperature: request.temperature || 0.1,
      max_tokens: request.max_tokens,
      stream: true,
    }, true);

    return this.transformOpenAIStream(response);
  }

  async stream(request: ChatCompletionRequest): Promise<ReadableStream> {
    const handle = await this.streamWithTools(request);
    return handle.stream;
  }
}
