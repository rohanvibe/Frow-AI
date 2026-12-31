// Main AI Service - Routing, Fallbacks, and Provider Management
import { GroqProvider } from './providers/groq';
import { GeminiProvider } from './providers/gemini';
import { OpenAIProvider } from './providers/openai';
import { AIRouter, getProviderForModel } from './router';
import { FALLBACK_CHAIN, VISION_MODELS } from '@/config/models';
import {
  collectSecretValues,
  isUsableKeyForProvider,
  normalizeByokKeys,
  redactSecrets,
} from './keys';
import type { BYOKKeys, BYOKProvider } from './keys';
import {
  ChatCompletionRequest,
  ChatCompletionResponse,
  RoutingDecision,
} from './types';

export type { BYOKKeys } from './keys';

export interface ChatStreamHandle {
  stream: ReadableStream<Uint8Array>;
  getToolCalls: () => any[];
}

export class AIService {
  private providers: Map<string, any> = new Map();
  private fallbackChain: string[] = FALLBACK_CHAIN as string[];

  constructor() {
    this.initializeProviders();
  }

  /**
   * Initialize all AI providers with API keys from environment
   */
  private initializeProviders() {
    // Initialize Groq (Qwen)
    const groqApiKey = process.env.GROQ_API_KEY?.trim();
    if (isUsableKeyForProvider('groq', groqApiKey)) {
      this.providers.set('openai/gpt-oss-120b', new GroqProvider(groqApiKey, 'openai/gpt-oss-120b'));
      console.log('[AIService] Groq provider initialized');
    } else {
      console.warn('[AIService] GROQ_API_KEY not found or is a placeholder');
    }

    // Initialize Gemini
    const geminiApiKey = process.env.GEMINI_API_KEY?.trim();
    if (isUsableKeyForProvider('gemini', geminiApiKey)) {
      this.providers.set('gemini-2.5-flash', new GeminiProvider(geminiApiKey, 'gemini-2.5-flash'));
      console.log('[AIService] Gemini provider initialized');
    } else {
      console.warn('[AIService] GEMINI_API_KEY not found or is a placeholder — vision will NOT work');
    }
  }

  /**
   * Get routing decision for a request
   */
  public getRoutingDecision(
    messages: any[],
    currentMessage?: string
  ): RoutingDecision {
    return AIRouter.analyzeComplexity(messages, currentMessage);
  }

  /**
   * Resolve an AI provider for a specific model, giving precedence to custom BYOK keys if provided.
   * A key is only ever sent to the provider it belongs to.
   */
  public getProvider(
    model: string,
    byokKeys?: BYOKKeys
  ) {
    const providerType = getProviderForModel(model) as BYOKProvider;
    const normalizedKeys = normalizeByokKeys(byokKeys);
    const customKey = normalizedKeys?.[providerType];

    if (isUsableKeyForProvider(providerType, customKey)) {
      if (providerType === 'groq') return new GroqProvider(customKey, model);
      if (providerType === 'gemini') return new GeminiProvider(customKey, model);
      if (providerType === 'openai') return new OpenAIProvider(customKey, model);
    }

    const existingProvider = this.providers.get(model);
    if (existingProvider) return existingProvider;

    // Fall back to server environment keys for alternate model IDs in the same provider.
    if (providerType === 'groq') {
      const envKey = process.env.GROQ_API_KEY?.trim();
      if (isUsableKeyForProvider('groq', envKey)) return new GroqProvider(envKey, model);
    } else if (providerType === 'gemini') {
      const envKey = process.env.GEMINI_API_KEY?.trim();
      if (isUsableKeyForProvider('gemini', envKey)) return new GeminiProvider(envKey, model);
    } else if (providerType === 'openai') {
      const envKey = process.env.OPENAI_API_KEY?.trim();
      if (isUsableKeyForProvider('openai', envKey)) return new OpenAIProvider(envKey, model);
    }

    return undefined;
  }

  private redactErrorText(error: unknown, byokKeys?: BYOKKeys): string {
    const message = error instanceof Error ? error.message : String(error ?? '');
    return redactSecrets(message, collectSecretValues(byokKeys, [
      process.env.GROQ_API_KEY,
      process.env.GEMINI_API_KEY,
      process.env.OPENAI_API_KEY,
    ]));
  }

  /**
   * Check if any message in the request contains an image
   */
  private hasImages(messages: any[]): boolean {
    return messages.some(m => !!m.image);
  }

  /**
   * Execute chat completion with automatic routing and fallback
   */
  public async complete(
    messages: any[],
    options: {
      currentMessage?: string;
      tools?: any[];
      tool_choice?: any;
      temperature?: number;
      max_tokens?: number;
      forceModel?: string;
      forceProvider?: string;
      routingDecision?: RoutingDecision;
      byokKeys?: BYOKKeys;
    } = {}
  ): Promise<ChatCompletionResponse> {
    const {
      currentMessage,
      tools,
      tool_choice,
      temperature,
      max_tokens,
      forceModel,
      forceProvider,
      routingDecision: customRoutingDecision,
      byokKeys,
    } = options;

    // Get routing decision
    let routingDecision: RoutingDecision;
    if (customRoutingDecision) {
      routingDecision = customRoutingDecision;
    } else if (forceModel && forceProvider) {
      routingDecision = AIRouter.forceModel(forceProvider, forceModel);
    } else {
      routingDecision = this.getRoutingDecision(messages, currentMessage);
    }

    console.log(`[AIService] Routing decision:`, {
      model: routingDecision.selectedModel,
      provider: routingDecision.provider,
      complexity: routingDecision.complexity,
      reasoning: routingDecision.reasoning,
    });

    // Try primary model with fallback
    return this.executeWithFallback(
      routingDecision.selectedModel,
      {
        messages,
        tools,
        tool_choice,
        temperature,
        max_tokens,
      },
      routingDecision,
      [],
      byokKeys
    );
  }

  /**
   * Execute streaming chat completion with automatic routing and fallback
   */
  public async stream(
    messages: any[],
    options: {
      currentMessage?: string;
      tools?: any[];
      tool_choice?: any;
      temperature?: number;
      max_tokens?: number;
      forceModel?: string;
      forceProvider?: string;
      routingDecision?: RoutingDecision;
      byokKeys?: BYOKKeys;
    } = {}
  ): Promise<ReadableStream> {
    const handle = await this.streamWithTools(messages, options);
    return handle.stream;
  }

  /**
   * Execute streaming chat completion and expose any structured tool calls
   * accumulated by the provider before the stream closed.
   */
  public async streamWithTools(
    messages: any[],
    options: {
      currentMessage?: string;
      tools?: any[];
      tool_choice?: any;
      temperature?: number;
      max_tokens?: number;
      forceModel?: string;
      forceProvider?: string;
      routingDecision?: RoutingDecision;
      byokKeys?: BYOKKeys;
    } = {}
  ): Promise<ChatStreamHandle> {
    const {
      currentMessage,
      tools,
      tool_choice,
      temperature,
      max_tokens,
      forceModel,
      forceProvider,
      routingDecision: customRoutingDecision,
      byokKeys,
    } = options;

    // Get routing decision
    let routingDecision: RoutingDecision;
    if (customRoutingDecision) {
      routingDecision = customRoutingDecision;
    } else if (forceModel && forceProvider) {
      routingDecision = AIRouter.forceModel(forceProvider, forceModel);
    } else {
      routingDecision = this.getRoutingDecision(messages, currentMessage);
    }

    console.log(`[AIService] Streaming routing decision:`, {
      model: routingDecision.selectedModel,
      provider: routingDecision.provider,
      complexity: routingDecision.complexity,
      reasoning: routingDecision.reasoning,
    });

    // Try primary model with fallback
    return this.executeStreamWithFallback(
      routingDecision.selectedModel,
      {
        messages,
        tools,
        tool_choice,
        temperature,
        max_tokens,
      },
      routingDecision,
      [],
      byokKeys
    );
  }

  /**
   * Get the filtered fallback chain: if images are present, only use vision-capable models
   */
  private getFallbackChain(request: ChatCompletionRequest): string[] {
    const requestHasImages = this.hasImages(request.messages);
    if (requestHasImages) {
      // Only fall back to models that support vision — NEVER send images to text-only models
      return this.fallbackChain.filter(m => (VISION_MODELS as readonly string[]).includes(m));
    }
    return this.fallbackChain;
  }

  /**
   * Execute request with fallback chain
   */
  private async executeWithFallback(
    model: string,
    request: ChatCompletionRequest,
    routingDecision: RoutingDecision,
    attemptedModels: string[] = [],
    byokKeys?: BYOKKeys
  ): Promise<ChatCompletionResponse> {
    const currentAttempted = [...attemptedModels, model];
    const provider = this.getProvider(model, byokKeys);

    if (!provider) {
      console.error(`[AIService] Provider not found for model: ${model}`);
      // Do not silently switch providers if the user explicitly selected this model
      if (routingDecision.isExplicitChoice) {
        throw new Error(`Provider not available for explicitly selected model: ${model}`);
      }

      // Automatic fallback for auto-selected models: pick next untried model in chain
      const chain = this.getFallbackChain(request);
      const nextModel = chain.find(m => !currentAttempted.includes(m));
      if (nextModel) {
        console.log(`[AIService] Falling back to: ${nextModel}`);
        return this.executeWithFallback(nextModel, request, routingDecision, currentAttempted, byokKeys);
      }
      throw new Error(`No available providers for model: ${model}`);
    }

    try {
      console.log(`[AIService] Attempting completion with ${model} (attempt ${currentAttempted.length})`);
      const response = await provider.complete(request);
      console.log(`[AIService] Success with ${model}`);
      return response;
    } catch (error: any) {
      const safeErrorMessage = this.redactErrorText(error, byokKeys);
      console.error(`[AIService] Error with ${model}:`, safeErrorMessage);
      
      // If user explicitly chose this model, do not silently switch providers on failure
      if (routingDecision.isExplicitChoice) {
        throw new Error(`Model '${model}' failed: ${safeErrorMessage}`);
      }

      // Safe fallback allowed only for auto-selected models (preserving required capabilities)
      const chain = this.getFallbackChain(request);
      const nextModel = chain.find(m => !currentAttempted.includes(m));
      if (nextModel) {
        console.log(`[AIService] Falling back to: ${nextModel}`);
        return this.executeWithFallback(nextModel, request, routingDecision, currentAttempted, byokKeys);
      }

      // No more fallbacks, throw error
      throw new Error(`All providers failed. Last error: ${safeErrorMessage}`);
    }
  }

  /**
   * Execute streaming request with fallback chain
   */
  private async executeStreamWithFallback(
    model: string,
    request: ChatCompletionRequest,
    routingDecision: RoutingDecision,
    attemptedModels: string[] = [],
    byokKeys?: BYOKKeys
  ): Promise<ChatStreamHandle> {
    const currentAttempted = [...attemptedModels, model];
    const provider = this.getProvider(model, byokKeys);

    if (!provider) {
      console.error(`[AIService] Provider not found for model: ${model}`);
      // Do not silently switch providers if the user explicitly selected this model
      if (routingDecision.isExplicitChoice) {
        throw new Error(`Provider not available for explicitly selected model: ${model}`);
      }

      // Automatic fallback for auto-selected models: pick next untried model in chain
      const chain = this.getFallbackChain(request);
      const nextModel = chain.find(m => !currentAttempted.includes(m));
      if (nextModel) {
        console.log(`[AIService] Falling back to: ${nextModel}`);
        return this.executeStreamWithFallback(nextModel, request, routingDecision, currentAttempted, byokKeys);
      }
      throw new Error(`No available providers for model: ${model}`);
    }

    // Pre-token failure handler shared by stream start and first-chunk read.
    const handlePreTokenFailure = (error: unknown): Promise<ChatStreamHandle> => {
      const safeErrorMessage = this.redactErrorText(error, byokKeys);
      console.error(`[AIService] Error with ${model}:`, safeErrorMessage);

      // If user explicitly chose this model, do not silently switch providers on failure
      if (routingDecision.isExplicitChoice) {
        throw new Error(`Model '${model}' failed: ${safeErrorMessage}`);
      }

      // Safe fallback allowed only for auto-selected models (preserving required capabilities)
      const chain = this.getFallbackChain(request);
      const nextModel = chain.find(m => !currentAttempted.includes(m));
      if (nextModel) {
        console.log(`[AIService] Falling back to: ${nextModel}`);
        return this.executeStreamWithFallback(nextModel, request, routingDecision, currentAttempted, byokKeys);
      }

      // No more fallbacks, throw error
      throw new Error(`All providers failed. Last error: ${safeErrorMessage}`);
    };

    let providerStream: ReadableStream<Uint8Array>;
    let getToolCalls: () => any[] = () => [];
    try {
      console.log(`[AIService] Attempting stream with ${model} (attempt ${currentAttempted.length})`);
      if (typeof provider.streamWithTools === 'function') {
        const handle = await provider.streamWithTools(request);
        providerStream = handle.stream as ReadableStream<Uint8Array>;
        getToolCalls = handle.getToolCalls;
      } else {
        providerStream = (await provider.stream(request)) as ReadableStream<Uint8Array>;
      }
      console.log(`[AIService] Stream started with ${model}`);
    } catch (error: any) {
      // Fetch rejection or non-2xx response: no tokens were emitted, fallback is safe.
      return handlePreTokenFailure(error);
    }

    // Prefetch the first chunk so a failure that happens before any token is still
    // recoverable. Once content has been committed we never switch providers, because
    // mixing two partial responses would corrupt the output.
    const reader = providerStream.getReader();
    let firstChunk: ReadableStreamReadResult<Uint8Array>;
    try {
      firstChunk = await reader.read();
    } catch (error: any) {
      await reader.cancel().catch(() => undefined);
      // No token was emitted yet, so fallback is still safe.
      return handlePreTokenFailure(error);
    }

    // An empty stream with no tool calls is treated as a pre-token failure so the
    // caller can fall back or retry instead of returning an empty answer.
    if (firstChunk.done && getToolCalls().length === 0) {
      await reader.cancel().catch(() => undefined);
      return handlePreTokenFailure(new Error(`${provider.name} returned an empty output`));
    }

    return {
      stream: this.createRedactedStream(reader, firstChunk, model, byokKeys),
      getToolCalls,
    };
  }

  /**
   * Wrap a provider stream so that:
   * - the already-prefetched first chunk is re-emitted first,
   * - errors after output has started are redacted and surfaced instead of leaking keys,
   * - cancellation propagates to the upstream reader.
   */
  private createRedactedStream(
    reader: ReadableStreamDefaultReader<Uint8Array>,
    firstChunk: ReadableStreamReadResult<Uint8Array>,
    model: string,
    byokKeys?: BYOKKeys
  ): ReadableStream<Uint8Array> {
    const redact = (error: unknown) => new Error(this.redactErrorText(error, byokKeys));

    return new ReadableStream<Uint8Array>({
      start: async (controller) => {
        if (firstChunk.done) {
          controller.close();
          return;
        }
        controller.enqueue(firstChunk.value);

        try {
          while (true) {
            const { done, value } = await reader.read();
            if (done) {
              controller.close();
              return;
            }
            controller.enqueue(value);
          }
        } catch (error) {
          // Content has already been emitted; do not fall back. Surface a clean,
          // redacted error so the client can show a retry action.
          const safe = redact(error);
          console.error(`[AIService] Stream error after first token with ${model}:`, safe.message);
          controller.error(safe);
        }
      },
      cancel: (reason) => reader.cancel(reason).catch(() => undefined),
    });
  }

  /**
   * Check if a provider is available
   */
  public isProviderAvailable(model: string, byokKeys?: BYOKKeys): boolean {
    return Boolean(this.getProvider(model, byokKeys));
  }

  /**
   * Get list of available models
   */
  public getAvailableModels(): string[] {
    return Array.from(this.providers.keys());
  }
}

// Singleton instance
export const aiService = new AIService();
