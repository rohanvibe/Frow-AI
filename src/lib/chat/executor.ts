// Chat completion execution and error recovery orchestration
import { NextResponse } from 'next/server'
import { aiService, BYOKKeys } from '@/lib/ai'
import { collectSecretValues, redactError, redactSecrets } from '@/lib/ai/keys'
import { AIRouter } from '@/lib/ai/router'
import { RoutingDecision } from '@/lib/ai/types'

export interface CompletionExecutionResult {
  messageObj: {
    role: string
    content: string
    tool_calls?: any[]
  }
  earlyResponse?: Response
}

export type ChatStreamExecutionResult =
  | { stream: ReadableStream<Uint8Array>; toolCalls?: undefined; messageObj?: undefined; earlyContent?: undefined }
  | { stream?: undefined; toolCalls: any[]; messageObj: { role: string; content: string; tool_calls?: any[] }; earlyContent?: undefined }
  | { stream?: undefined; toolCalls?: undefined; messageObj?: undefined; earlyContent: string }

/** Extracts hallucinated code from Groq strict-tool failed_generation errors. */
function extractFailedGenerationContent(errMsg: string): string | null {
  if (!errMsg.includes('failed_generation')) return null
  try {
    const match =
      errMsg.match(/"failed_generation"\s*:\s*"([\s\S]*?)"\s*}/) ||
      errMsg.match(/"failed_generation"\s*:\s*'(.*?)'\s*}/)
    let unescaped = ''
    if (match) {
      unescaped = match[1].replace(/\\"/g, '"').replace(/\\n/g, '\n')
    } else {
      unescaped = errMsg.substring(errMsg.indexOf('"failed_generation"'))
      unescaped = unescaped.replace(/\\"/g, '"').replace(/\\n/g, '\n')
    }

    if (unescaped.includes('"name": "python"')) {
      const code = unescaped.split('"arguments":')[1]?.replace(/}$/, '').trim()
      if (code) return `\`\`\`python\n${code}\n\`\`\``
    } else if (unescaped.includes('"name": "calculator"')) {
      const code = unescaped.split('"arguments":')[1]?.replace(/}$/, '').trim()
      if (code) return `\`\`\`calculator\n${code}\n\`\`\``
    }
  } catch {}
  return null
}

export interface ExecuteChatCompletionParams {
  apiMessages: any[]
  message?: string
  isSimpleGreeting: boolean
  tools: any[]
  routingDecision: RoutingDecision
  detectedImages: any[]
  byokKeys?: BYOKKeys
}

/**
 * Executes the primary AI completion call with tool evaluation,
 * handles Groq empty output escalation (for auto-routed requests),
 * handles retrying without tools upon tool failures,
 * extracts hallucinated code from Groq failed_generation errors,
 * and sets up appropriate fallback responses.
 */
export async function executeChatCompletion(
  params: ExecuteChatCompletionParams
): Promise<CompletionExecutionResult> {
  const {
    apiMessages,
    message,
    isSimpleGreeting,
    tools,
    routingDecision,
    detectedImages,
    byokKeys,
  } = params

  const forcedModel = routingDecision.selectedModel
  const forcedProvider = routingDecision.provider
  const secrets = collectSecretValues(byokKeys, [
    process.env.GROQ_API_KEY,
    process.env.GEMINI_API_KEY,
    process.env.OPENAI_API_KEY,
  ])

  let aiResponse: any
  try {
    aiResponse = await aiService.complete(apiMessages, {
      currentMessage: message,
      tools: isSimpleGreeting ? undefined : tools,
      tool_choice: isSimpleGreeting ? undefined : 'auto',
      temperature: 0.1,
      max_tokens: 4096,
      forceModel: forcedModel,
      forceProvider: forcedProvider,
      routingDecision,
      byokKeys,
    })
  } catch (error: any) {
    const safeErrorMessage = redactSecrets(error?.message || String(error), secrets)
    console.error('[Chat API] AI Service Error:', safeErrorMessage)
    const errLower = safeErrorMessage.toLowerCase()

    // If Groq returned "empty output" error and routing was automatic, escalate to Gemini.
    // If user explicitly selected this model, do not silently switch providers!
    const isGroqEmptyOutputError =
      errLower.includes('model output') ||
      errLower.includes('cannot both be empty') ||
      errLower.includes('empty output')
    const canEscalateToGemini = isGroqEmptyOutputError && !routingDecision.isExplicitChoice

    const retryModel = canEscalateToGemini ? 'gemini-2.5-flash' : forcedModel
    const retryProvider = canEscalateToGemini ? 'gemini' : forcedProvider
    const retryDecision = canEscalateToGemini
      ? AIRouter.forceModel('gemini', 'gemini-2.5-flash')
      : routingDecision

    if (canEscalateToGemini) {
      console.log('[Chat API] Groq returned empty output — escalating to Gemini Flash (auto-routing)')
    } else {
      console.log('[Chat API] Retrying without tools due to error')
    }

    try {
      aiResponse = await aiService.complete(apiMessages, {
        currentMessage: message,
        tools: undefined,
        tool_choice: undefined,
        temperature: 0.1,
        max_tokens: 4096,
        forceModel: retryModel,
        forceProvider: retryProvider,
        routingDecision: retryDecision,
        byokKeys,
      })
    } catch (retryError: any) {
      const safeRetryError = redactError(retryError, secrets)
      console.error('[Chat API] Retry failed:', safeRetryError)

      // Handle Groq strict tool failure by extracting the hallucinated code
      const errMsg = safeRetryError.message || ''
      const extractedContent = extractFailedGenerationContent(errMsg)
      if (extractedContent) {
        return {
          messageObj: { role: 'assistant', content: extractedContent },
          earlyResponse: NextResponse.json({
            content: extractedContent,
            images: detectedImages,
          }),
        }
      }

      throw safeRetryError
    }
  }

  const messageObj = {
    role: 'assistant',
    content: aiResponse.content || '',
    tool_calls: aiResponse.tool_calls,
  }

  // Fallback for empty content
  if (!messageObj.content && (!messageObj.tool_calls || messageObj.tool_calls.length === 0)) {
    messageObj.content = "I couldn't process that properly. Could you rephrase or try again?"
  }

  return { messageObj }
}

/**
 * Streaming counterpart to executeChatCompletion. Opens a provider stream so
 * tokens reach the client as they are generated, while keeping the same
 * pre-token retry/fallback and structured tool-call handling.
 */
export async function executeChatStream(
  params: ExecuteChatCompletionParams
): Promise<ChatStreamExecutionResult> {
  const {
    apiMessages,
    message,
    isSimpleGreeting,
    tools,
    routingDecision,
    byokKeys,
  } = params

  const forcedModel = routingDecision.selectedModel
  const forcedProvider = routingDecision.provider
  const secrets = collectSecretValues(byokKeys, [
    process.env.GROQ_API_KEY,
    process.env.GEMINI_API_KEY,
    process.env.OPENAI_API_KEY,
  ])

  const startStream = (options: {
    model: string
    provider: string
    decision: RoutingDecision
    tools?: any[]
  }) =>
    aiService.streamWithTools(apiMessages, {
      currentMessage: message,
      tools: options.tools,
      tool_choice: options.tools ? 'auto' : undefined,
      temperature: 0.1,
      max_tokens: 4096,
      forceModel: options.model,
      forceProvider: options.provider,
      routingDecision: options.decision,
      byokKeys,
    })

  let handle: Awaited<ReturnType<typeof aiService.streamWithTools>>
  try {
    handle = await startStream({
      model: forcedModel,
      provider: forcedProvider,
      decision: routingDecision,
      tools: isSimpleGreeting ? undefined : tools,
    })
  } catch (error: any) {
    const safeErrorMessage = redactSecrets(error?.message || String(error), secrets)
    console.error('[Chat API] AI Service Stream Error:', safeErrorMessage)
    const errLower = safeErrorMessage.toLowerCase()

    // If Groq returned "empty output" and routing was automatic, escalate to Gemini.
    // If the user explicitly selected this model, never silently switch providers.
    const isGroqEmptyOutputError =
      errLower.includes('model output') ||
      errLower.includes('cannot both be empty') ||
      errLower.includes('empty output')
    const canEscalateToGemini = isGroqEmptyOutputError && !routingDecision.isExplicitChoice

    const retryModel = canEscalateToGemini ? 'gemini-2.5-flash' : forcedModel
    const retryProvider = canEscalateToGemini ? 'gemini' : forcedProvider
    const retryDecision = canEscalateToGemini
      ? AIRouter.forceModel('gemini', 'gemini-2.5-flash')
      : routingDecision

    if (canEscalateToGemini) {
      console.log('[Chat API] Groq returned empty output — escalating to Gemini Flash (auto-routing)')
    } else {
      console.log('[Chat API] Retrying stream without tools due to error')
    }

    try {
      handle = await startStream({
        model: retryModel,
        provider: retryProvider,
        decision: retryDecision,
        tools: undefined,
      })
    } catch (retryError: any) {
      const safeRetryError = redactError(retryError, secrets)
      console.error('[Chat API] Stream retry failed:', safeRetryError)

      const errMsg = safeRetryError.message || ''
      const extractedContent = extractFailedGenerationContent(errMsg)
      if (extractedContent) {
        return { earlyContent: extractedContent }
      }

      throw safeRetryError
    }
  }

  const toolCalls = handle.getToolCalls()
  if (toolCalls.length > 0) {
    await handle.stream.cancel().catch(() => undefined)
    return {
      toolCalls,
      messageObj: { role: 'assistant', content: '', tool_calls: toolCalls },
    }
  }

  return { stream: handle.stream }
}
