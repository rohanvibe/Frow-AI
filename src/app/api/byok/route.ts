import { NextResponse } from 'next/server'
import { createClient } from '@/utils/supabase/server'
import { isUsableKeyForProvider, normalizeByokKeys } from '@/lib/ai/keys'
import type { BYOKProvider } from '@/lib/ai/keys'
import { hasKey, removeKey, storeKey } from '@/lib/ai/byok-store.server'

export const dynamic = 'force-dynamic'

const VALID_PROVIDERS: BYOKProvider[] = ['groq', 'gemini', 'openai']

function isProvider(value: unknown): value is BYOKProvider {
  return typeof value === 'string' && (VALID_PROVIDERS as string[]).includes(value)
}

interface AuthedUser {
  id: string
}

// The installed @supabase/ssr typings resolve `auth` to a type without the
// session methods, which is a pre-existing project-wide issue. Cast locally to
// keep this route type-clean without changing global typings.
async function getAuthedUser(
  supabase: Awaited<ReturnType<typeof createClient>>
): Promise<AuthedUser | null> {
  const auth = supabase.auth as unknown as {
    getUser: () => Promise<{ data: { user: AuthedUser | null } }>
  }
  const { data } = await auth.getUser()
  return data.user
}

export async function GET() {
  try {
    const supabase = await createClient()
    const user = await getAuthedUser(supabase)

    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    // Return only configured booleans — never key material.
    const [groq, gemini, openai] = await Promise.all([
      hasKey(user.id, 'groq'),
      hasKey(user.id, 'gemini'),
      hasKey(user.id, 'openai'),
    ])

    return NextResponse.json({ configured: { groq, gemini, openai } })
  } catch (error) {
    console.error('[/api/byok GET] error:', error instanceof Error ? error.message : 'unknown error')
    return NextResponse.json({ error: 'Failed to fetch BYOK status' }, { status: 500 })
  }
}

export async function PUT(req: Request) {
  try {
    const supabase = await createClient()
    const user = await getAuthedUser(supabase)

    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const body = await req.json().catch(() => ({}))
    const { provider, key } = (body || {}) as { provider?: unknown; key?: unknown }

    if (!isProvider(provider) || typeof key !== 'string') {
      return NextResponse.json({ error: 'provider and key are required' }, { status: 400 })
    }

    // Reuse the existing validation: rejects placeholders, oversized keys, and
    // keys that clearly belong to a different provider.
    const normalized = normalizeByokKeys({ [provider]: key })
    const candidate = normalized?.[provider]
    if (!isUsableKeyForProvider(provider, candidate)) {
      return NextResponse.json({ error: 'Key failed validation' }, { status: 400 })
    }

    await storeKey(user.id, provider, candidate)

    return NextResponse.json({ success: true, configured: true })
  } catch (error) {
    console.error('[/api/byok PUT] error:', error instanceof Error ? error.message : 'unknown error')
    return NextResponse.json({ error: 'Failed to store key' }, { status: 500 })
  }
}

export async function DELETE(req: Request) {
  try {
    const supabase = await createClient()
    const user = await getAuthedUser(supabase)

    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { searchParams } = new URL(req.url)
    const provider = searchParams.get('provider')

    if (provider !== null && !isProvider(provider)) {
      return NextResponse.json({ error: 'Invalid provider' }, { status: 400 })
    }

    await removeKey(user.id, provider ?? undefined)

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error('[/api/byok DELETE] error:', error instanceof Error ? error.message : 'unknown error')
    return NextResponse.json({ error: 'Failed to remove key' }, { status: 500 })
  }
}