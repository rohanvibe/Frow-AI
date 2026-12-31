// Chat streaming response helpers
import { checkCopyrightStream, hasSuppliedPassage } from './copyright'

const SSE_HEADERS = {
  'Content-Type': 'text/event-stream',
  'Cache-Control': 'no-cache, no-transform',
  'X-Accel-Buffering': 'no', // Disable nginx buffering
}

/**
 * Creates an SSE streaming response for pre-computed content (bypasses second LLM call)
 */
export function createDirectStreamResponse(content: string, images?: any[]): Response {
  const encoder = new TextEncoder()
  const directStream = new ReadableStream({
    start(controller) {
      if (images && images.length > 0) {
        const imageResult = { type: 'image_result', images }
        controller.enqueue(encoder.encode(`[METADATA]:${JSON.stringify(imageResult)}\n`))
      }
      controller.enqueue(encoder.encode(content || ''))
      controller.close()
    },
  })

  return new Response(directStream, {
    headers: SSE_HEADERS,
  })
}

/**
 * Wraps an LLM ReadableStream and injects image metadata before the model tokens
 */
export function createChatStreamResponse(stream: ReadableStream, images?: any[]): Response {
  const encoder = new TextEncoder()
  const reader = stream.getReader()

  const wrappedStream = new ReadableStream({
    async start(controller) {
      // Inject structured image data at the start of the stream if present
      if (images && images.length > 0) {
        const imageResult = {
          type: 'image_result',
          images,
        }
        controller.enqueue(encoder.encode(`[METADATA]:${JSON.stringify(imageResult)}\n`))
      }

      try {
        while (true) {
          const { done, value } = await reader.read()
          if (done) break
          controller.enqueue(value)
        }
        controller.close()
      } catch (error) {
        controller.error(error)
      }
    },
    cancel(reason) {
      return reader.cancel(reason).catch(() => undefined)
    },
  })

  return new Response(wrappedStream, {
    headers: SSE_HEADERS,
  })
}

/**
 * Streams model output to the client immediately. Prompts that include a long
 * supplied passage keep the full-response copyright check (and therefore
 * buffer) so no copied passage is emitted before validation.
 */
export async function createGuardedChatStreamResponse(
  stream: ReadableStream<Uint8Array>,
  prompt: string,
  images?: any[]
): Promise<Response> {
  if (!hasSuppliedPassage(prompt)) {
    return createChatStreamResponse(stream, images)
  }

  const safeContent = await checkCopyrightStream(stream, prompt)
  return createDirectStreamResponse(safeContent, images)
}
