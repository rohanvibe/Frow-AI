// Base AI Provider Interface
import { AIProvider, ChatCompletionRequest, ChatCompletionResponse, ProviderStreamHandle } from '../types';
import { redactSecrets } from '../keys';

export abstract class BaseProvider implements AIProvider {
  abstract name: string;
  abstract model: string;
  protected apiKey: string;
  protected baseURL: string;

  constructor(apiKey: string, baseURL: string) {
    this.apiKey = apiKey.trim();
    this.baseURL = baseURL;
  }

  abstract complete(request: ChatCompletionRequest): Promise<ChatCompletionResponse>;
  abstract stream(request: ChatCompletionRequest): Promise<ReadableStream>;

  protected sanitizeErrorMessage(message: string): string {
    return redactSecrets(message, [this.apiKey]);
  }

  protected async makeRequest(
    endpoint: string,
    body: any,
    stream: boolean = false
  ): Promise<Response> {
    let response: Response;
    try {
      response = await fetch(`${this.baseURL}${endpoint}`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${this.apiKey}`,
        },
        body: JSON.stringify(body),
      });
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error || '');
      throw new Error(`${this.name} API Error: ${this.sanitizeErrorMessage(message || 'Network request failed')}`);
    }

    if (!response.ok) {
      const error = await response.text().catch(() => '');
      throw new Error(`${this.name} API Error: ${response.status} - ${this.sanitizeErrorMessage(error)}`);
    }

    return response;
  }

  /**
   * Converts an OpenAI-compatible SSE response into a plain text stream while
   * accumulating any streamed tool call deltas for server-side execution.
   */
  protected transformOpenAIStream(response: Response): ProviderStreamHandle {
    const encoder = new TextEncoder();
    const decoder = new TextDecoder();
    const toolCallsByIndex = new Map<number, any>();

    const getToolCalls = () =>
      Array.from(toolCallsByIndex.entries())
        .sort(([a], [b]) => a - b)
        .map(([index, call]) => ({
          id: call.id || `call_${index}_${Math.random().toString(36).substring(2, 9)}`,
          type: 'function',
          function: {
            name: call.name || '',
            arguments: call.arguments || '{}',
          },
        }))
        .filter((call) => call.function.name);

    const processLine = (controller: ReadableStreamDefaultController<Uint8Array>, line: string) => {
      const trimmed = line.trim();
      if (!trimmed || trimmed === 'data: [DONE]' || !trimmed.startsWith('data: ')) return;

      let json: any;
      try {
        json = JSON.parse(trimmed.slice(6));
      } catch {
        // Ignore malformed SSE chunks
        return;
      }
      if (json.error) {
        throw new Error(
          `${this.name} API Error: ${this.sanitizeErrorMessage(
            json.error.message || JSON.stringify(json.error)
          )}`
        );
      }

      const delta = json.choices?.[0]?.delta;
      if (!delta) return;

      const content = delta.content || '';
      if (content) {
        controller.enqueue(encoder.encode(content));
      }

      if (Array.isArray(delta.tool_calls)) {
        for (const toolDelta of delta.tool_calls) {
          const index = typeof toolDelta.index === 'number' ? toolDelta.index : 0;
          const existing = toolCallsByIndex.get(index) || {
            id: '',
            name: '',
            arguments: '',
          };
          if (toolDelta.id) existing.id = toolDelta.id;
          if (toolDelta.function?.name) existing.name += toolDelta.function.name;
          if (toolDelta.function?.arguments) existing.arguments += toolDelta.function.arguments;
          toolCallsByIndex.set(index, existing);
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
            buffer = lines.pop() || '';

            for (const line of lines) {
              processLine(controller, line);
            }
          }

          buffer += decoder.decode();
          for (const line of buffer.split('\n')) {
            processLine(controller, line);
          }
          controller.close();
        } catch (error) {
          controller.error(error);
        }
      },
    });

    return { stream, getToolCalls };
  }
}
