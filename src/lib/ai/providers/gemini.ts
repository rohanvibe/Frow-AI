// Gemini Provider (Flash and Pro)
import { BaseProvider } from './base';
import { ChatCompletionRequest, ChatCompletionResponse, Message } from '../types';

export class GeminiProvider extends BaseProvider {
  name = 'Gemini';
  model: string;

  constructor(apiKey: string, model: string) {
    super(apiKey, 'https://generativelanguage.googleapis.com/v1beta');
    this.model = model;
  }

  async complete(request: ChatCompletionRequest): Promise<ChatCompletionResponse> {
    // Separate system message from conversation
    const systemMsg = request.messages.find(m => m.role === 'system');
    const conversationMessages = request.messages.filter(m => m.role !== 'system');
    const geminiMessages = this.convertToGeminiFormat(conversationMessages);
    
    // Check if any message in the conversation contains an image
    const hasImages = conversationMessages.some(m => !!m.image);
    
    console.log(`[GeminiProvider] Requesting model: ${this.model} (hasImages: ${hasImages})`);
    
    const body: any = {
      contents: geminiMessages,
      generationConfig: {
        temperature: request.temperature || 0.1,
        maxOutputTokens: request.max_tokens || 8192,
      },
    };

    // Add system instruction in proper Gemini format
    if (systemMsg?.content) {
      body.systemInstruction = { parts: [{ text: systemMsg.content }] };
    }

    // Gemini API does NOT support function calling when images are in the conversation
    if (!hasImages && request.tools) {
      body.tools = this.convertTools(request.tools);
    }
    
    const response = await fetch(
      `${this.baseURL}/models/${encodeURIComponent(this.model)}:generateContent`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-goog-api-key': this.apiKey,
        },
        body: JSON.stringify(body),
      }
    );

    if (!response.ok) {
      const error = await response.text().catch(() => '');
      const safeError = this.sanitizeErrorMessage(error);
      console.error(`[GeminiProvider] API Error: ${response.status} - ${safeError}`);
      throw new Error(`${this.name} API Error: ${response.status} - ${safeError}`);
    }

    const data = await response.json();
    
    // Handle different response formats from Gemini
    let content = '';
    let tool_calls: any[] = [];
    if (data.candidates && data.candidates.length > 0) {
      const candidate = data.candidates[0];
      if (candidate.content && candidate.content.parts) {
        for (const p of candidate.content.parts) {
          if (p.text) {
            content += p.text;
          } else if (p.functionCall) {
            tool_calls.push({
              id: 'call_' + Math.random().toString(36).substring(2, 9),
              type: 'function',
              function: {
                name: p.functionCall.name,
                arguments: JSON.stringify(p.functionCall.args || {})
              }
            });
          }
        }
      }
    }
    
    return {
      content,
      tool_calls: tool_calls.length > 0 ? tool_calls : undefined,
      model: this.model,
      usage: data.usageMetadata ? {
        prompt_tokens: data.usageMetadata.promptTokenCount || 0,
        completion_tokens: data.usageMetadata.candidatesTokenCount || 0,
        total_tokens: data.usageMetadata.totalTokenCount || 0,
      } : undefined,
    };
  }

  async streamWithTools(request: ChatCompletionRequest) {
    // Separate system message from conversation
    const systemMsg = request.messages.find(m => m.role === 'system');
    const conversationMessages = request.messages.filter(m => m.role !== 'system');
    const geminiMessages = this.convertToGeminiFormat(conversationMessages);
    const hasImages = conversationMessages.some(m => !!m.image);
    
    const body: any = {
      contents: geminiMessages,
      generationConfig: {
        temperature: request.temperature || 0.1,
        maxOutputTokens: request.max_tokens || 8192,
      },
    };

    if (systemMsg?.content) {
      body.systemInstruction = { parts: [{ text: systemMsg.content }] };
    }

    // Gemini API does NOT support function calling when images are in the conversation
    if (!hasImages && request.tools && request.tools.length > 0) {
      body.tools = this.convertTools(request.tools);
    }
    
    const response = await fetch(
      `${this.baseURL}/models/${encodeURIComponent(this.model)}:streamGenerateContent?alt=sse`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-goog-api-key': this.apiKey,
        },
        body: JSON.stringify(body),
      }
    );

    if (!response.ok) {
      const error = await response.text().catch(() => '');
      throw new Error(`${this.name} API Error: ${response.status} - ${this.sanitizeErrorMessage(error)}`);
    }

    return this.transformGeminiStream(response);
  }

  async stream(request: ChatCompletionRequest): Promise<ReadableStream> {
    const handle = await this.streamWithTools(request);
    return handle.stream;
  }

  private convertToGeminiFormat(messages: Message[]): any[] {
    const result: any[] = [];
    for (const msg of messages) {
      // Skip system messages — handled via systemInstruction at the top level
      if (msg.role === 'system') continue;
      let parts: any[] = [];
      if (msg.role === 'tool') {
        // Tool result as text since Gemini handles this as a user turn
        parts = [{ text: `Tool Result (${msg.name || 'tool'}): ${msg.content}` }];
      } else {
        if (msg.content) parts = [{ text: msg.content }];
        if (msg.image) {
          try {
            // Expected format: "data:image/jpeg;base64,..."
            const [header, base64Data] = msg.image.split(';base64,');
            const mimeType = header.split(':')[1];
            if (mimeType && base64Data) {
              // For Gemini vision: image BEFORE text works better
              parts = [
                { inlineData: { mimeType, data: base64Data } },
                ...(msg.content ? [{ text: msg.content }] : []),
              ];
            }
          } catch (e) {
            console.error('[GeminiProvider] Error parsing image data URL', e);
          }
        }
      }
      result.push({ 
        role: msg.role === 'assistant' ? 'model' : 'user', 
        parts
      });
    }
    return result;
  }

  private convertTools(tools: any[]): any {
    // Convert OpenAI-style tools to Gemini format if needed
    return tools.map(tool => ({
      functionDeclarations: [tool.function],
    }));
  }

  private transformGeminiStream(response: Response) {
    const encoder = new TextEncoder();
    const decoder = new TextDecoder();
    const toolCalls: any[] = [];

    const processLine = (controller: ReadableStreamDefaultController<Uint8Array>, line: string) => {
      const trimmed = line.trim();
      if (!trimmed.startsWith('data:')) return;
      const jsonStr = trimmed.slice(5).trim();
      if (!jsonStr || jsonStr === '[DONE]') return;

      let json: any;
      try {
        json = JSON.parse(jsonStr);
      } catch {
        // Ignore malformed or partial JSON chunks
        return;
      }
      const parts = json.candidates?.[0]?.content?.parts || [];
      for (const part of parts) {
        if (part.text) {
          controller.enqueue(encoder.encode(part.text));
        } else if (part.functionCall) {
          toolCalls.push({
            id: 'call_' + Math.random().toString(36).substring(2, 9),
            type: 'function',
            function: {
              name: part.functionCall.name,
              arguments: JSON.stringify(part.functionCall.args || {}),
            },
          });
        }
      }
    };

    const stream = new ReadableStream<Uint8Array>({
      async start(controller) {
        const reader = response.body?.getReader();
        if (!reader) {
          controller.close();
          return;
        }

        let buffer = '';

        try {
          while (true) {
            const { done, value } = await reader.read();
            if (done) break;

            buffer += decoder.decode(value, { stream: true });
            const lines = buffer.split('\n');
            // Keep the last potentially incomplete line in the buffer
            buffer = lines.pop() || '';

            for (const line of lines) {
              processLine(controller, line);
            }
          }

          buffer += decoder.decode();
          // Process any remaining buffer
          for (const line of buffer.split('\n')) {
            processLine(controller, line);
          }
          controller.close();
        } catch (error) {
          controller.error(error);
        }
      }
    });

    return {
      stream,
      getToolCalls: () => toolCalls.slice(),
    };
  }
}
