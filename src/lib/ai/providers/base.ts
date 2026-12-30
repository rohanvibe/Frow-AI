// Base AI Provider Interface
import { AIProvider, ChatCompletionRequest, ChatCompletionResponse } from '../types';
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
}
