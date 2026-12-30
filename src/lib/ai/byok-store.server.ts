// Server-only BYOK key vault.
//
// Keys are encrypted with AES-256-GCM using a 32-byte master key supplied via
// the BYOK_ENCRYPTION_KEY environment variable (base64). Each row stores a random
// IV and auth tag, and binds the user + provider + key version as associated data.
//
// The vault is only accessed through the service-role Supabase client, so no
// client-facing RLS policies exist on the table. Callers must pass the
// authenticated user id they already resolved server-side.

import { createClient } from '@supabase/supabase-js'
import { createCipheriv, createDecipheriv, randomBytes } from 'node:crypto'
import type { BYOKKeys, BYOKProvider } from './keys'

const PROVIDERS: BYOKProvider[] = ['groq', 'gemini', 'openai']
const IV_LENGTH = 12
const KEY_VERSION = 1

function getMasterKey(): Buffer | null {
  const env = process.env.BYOK_ENCRYPTION_KEY
  if (!env) return null
  try {
    const key = Buffer.from(env, 'base64')
    return key.length === 32 ? key : null
  } catch {
    return null
  }
}

function adminClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY
  if (!url || !serviceRoleKey) {
    throw new Error('Supabase service-role credentials are not configured')
  }
  return createClient(url, serviceRoleKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  })
}

function associatedData(userId: string, provider: BYOKProvider, keyVersion: number): Buffer {
  return Buffer.from(`${userId}:${provider}:${keyVersion}`, 'utf8')
}

/** Encrypt a plaintext key. Exported for unit tests. */
export function sealKey(plaintext: string, userId: string, provider: BYOKProvider) {
  const key = getMasterKey()
  if (!key) throw new Error('BYOK_ENCRYPTION_KEY is missing or invalid (expected 32-byte base64)')

  const iv = randomBytes(IV_LENGTH)
  const cipher = createCipheriv('aes-256-gcm', key, iv)
  cipher.setAAD(associatedData(userId, provider, KEY_VERSION))
  const ciphertext = Buffer.concat([cipher.update(plaintext, 'utf8'), cipher.final()])
  const authTag = cipher.getAuthTag()

  return {
    ciphertext: ciphertext.toString('base64'),
    iv: iv.toString('base64'),
    authTag: authTag.toString('base64'),
  }
}

/** Decrypt a sealed key row. Exported for unit tests. */
export function openKey(row: {
  ciphertext: string
  iv: string
  auth_tag: string
  key_version: number
}, userId: string, provider: BYOKProvider): string {
  const key = getMasterKey()
  if (!key) throw new Error('BYOK_ENCRYPTION_KEY is missing or invalid')

  const decipher = createDecipheriv('aes-256-gcm', key, Buffer.from(row.iv, 'base64'))
  decipher.setAAD(associatedData(userId, provider, row.key_version))
  decipher.setAuthTag(Buffer.from(row.auth_tag, 'base64'))
  const plaintext = Buffer.concat([
    decipher.update(Buffer.from(row.ciphertext, 'base64')),
    decipher.final(),
  ])
  return plaintext.toString('utf8')
}

export function isVaultConfigured(): boolean {
  return getMasterKey() !== null
}

/** Encrypt and upsert a single provider key for a user. */
export async function storeKey(
  userId: string,
  provider: BYOKProvider,
  plaintext: string
): Promise<void> {
  if (!userId) throw new Error('userId is required')
  const { ciphertext, iv, authTag } = sealKey(plaintext, userId, provider)

  const { error } = await adminClient()
    .from('user_ai_provider_keys')
    .upsert(
      {
        user_id: userId,
        provider,
        ciphertext,
        iv,
        auth_tag: authTag,
        key_version: KEY_VERSION,
        updated_at: new Date().toISOString(),
      },
      { onConflict: 'user_id,provider' }
    )

  if (error) throw new Error(`Failed to store BYOK key: ${error.message}`)
}

/** Decrypt a single provider key for a user. Returns null when absent/unreadable. */
export async function retrieveKey(
  userId: string,
  provider: BYOKProvider
): Promise<string | null> {
  if (!userId || !isVaultConfigured()) return null

  const { data, error } = await adminClient()
    .from('user_ai_provider_keys')
    .select('ciphertext, iv, auth_tag, key_version')
    .eq('user_id', userId)
    .eq('provider', provider)
    .maybeSingle()

  if (error || !data) return null

  try {
    return openKey(data, userId, provider)
  } catch (error) {
    console.error(`[BYOK] Failed to decrypt ${provider} key:`, error instanceof Error ? error.message : 'unknown error')
    return null
  }
}

/** Decrypt every stored provider key for a user into a BYOKKeys object. */
export async function getUserByokKeys(userId: string): Promise<BYOKKeys | undefined> {
  if (!userId || !isVaultConfigured()) return undefined

  const { data, error } = await adminClient()
    .from('user_ai_provider_keys')
    .select('provider, ciphertext, iv, auth_tag, key_version')
    .eq('user_id', userId)

  if (error || !data || data.length === 0) return undefined

  const keys: BYOKKeys = {}
  for (const provider of PROVIDERS) {
    const row = data.find((item) => item.provider === provider)
    if (!row) continue
    try {
      keys[provider] = openKey(row, userId, provider)
    } catch (error) {
      console.error(`[BYOK] Failed to decrypt ${provider} key:`, error instanceof Error ? error.message : 'unknown error')
    }
  }

  return Object.keys(keys).length > 0 ? keys : undefined
}

/** Remove one provider's key, or all keys when provider is omitted. */
export async function removeKey(userId: string, provider?: BYOKProvider): Promise<void> {
  if (!userId) return
  let query = adminClient().from('user_ai_provider_keys').delete().eq('user_id', userId)
  if (provider) query = query.eq('provider', provider)
  const { error } = await query
  if (error) throw new Error(`Failed to remove BYOK key: ${error.message}`)
}

/** Whether a user has a stored key for a provider. */
export async function hasKey(userId: string, provider: BYOKProvider): Promise<boolean> {
  if (!userId) return false
  const { count, error } = await adminClient()
    .from('user_ai_provider_keys')
    .select('id', { count: 'exact', head: true })
    .eq('user_id', userId)
    .eq('provider', provider)

  if (error) return false
  return (count ?? 0) > 0
}