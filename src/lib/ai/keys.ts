// BYOK API key normalization, validation, and redaction helpers.

export type BYOKProvider = 'groq' | 'gemini' | 'openai';

export interface BYOKKeys {
  groq?: string;
  gemini?: string;
  openai?: string;
}

const MAX_API_KEY_LENGTH = 512;
const SAFE_KEY_PATTERN = /^[A-Za-z0-9._-]+$/;
const PLACEHOLDER_PREFIXES = ['your_', 'your-', 'replace_', 'changeme'];

function trimKey(value: unknown): string | undefined {
  if (typeof value !== 'string') return undefined;
  const trimmed = value.trim();
  return trimmed || undefined;
}

function isSafeKeyString(value: string): boolean {
  if (!value || value.length > MAX_API_KEY_LENGTH) return false;
  if (!SAFE_KEY_PATTERN.test(value)) return false;
  const lower = value.toLowerCase();
  return !PLACEHOLDER_PREFIXES.some(prefix => lower.startsWith(prefix));
}

function knownProviderForPrefix(value: string): BYOKProvider | null {
  if (value.startsWith('gsk_')) return 'groq';
  if (value.startsWith('AIza')) return 'gemini';
  if (value.startsWith('sk-')) return 'openai';
  return null;
}

/**
 * Returns true if a key is safe to send to the given provider.
 * Keys that clearly belong to another provider are rejected so a pasted key
 * is never forwarded to the wrong upstream service.
 */
export function isUsableKeyForProvider(provider: BYOKProvider, value: unknown): value is string {
  const key = trimKey(value);
  if (!key || !isSafeKeyString(key)) return false;
  const knownProvider = knownProviderForPrefix(key);
  return !knownProvider || knownProvider === provider;
}

/**
 * Normalize untrusted BYOK input from localStorage or a request body.
 * Trims values, migrates legacy keys saved in the OpenAI field, and drops
 * empty, placeholder, malformed, or cross-provider keys.
 */
export function normalizeByokKeys(raw: unknown): BYOKKeys | undefined {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return undefined;

  const input = raw as Record<string, unknown>;
  const candidates: Record<BYOKProvider, unknown> = {
    groq: input.groq,
    gemini: input.gemini,
    openai: input.openai,
  };

  // Backwards compatibility: older builds stored every key in the openai field.
  const legacyOpenAI = trimKey(candidates.openai);
  if (legacyOpenAI?.startsWith('gsk_') && !trimKey(candidates.groq)) {
    candidates.groq = legacyOpenAI;
    candidates.openai = undefined;
  } else if (legacyOpenAI?.startsWith('AIza') && !trimKey(candidates.gemini)) {
    candidates.gemini = legacyOpenAI;
    candidates.openai = undefined;
  }

  const normalized: BYOKKeys = {};
  for (const provider of ['groq', 'gemini', 'openai'] as const) {
    const value = candidates[provider];
    if (isUsableKeyForProvider(provider, value)) {
      normalized[provider] = value.trim();
    }
  }

  return Object.keys(normalized).length > 0 ? normalized : undefined;
}

export function collectSecretValues(
  byokKeys?: BYOKKeys | null,
  extraSecrets: Array<string | undefined | null> = []
): string[] {
  const values = [
    byokKeys?.groq,
    byokKeys?.gemini,
    byokKeys?.openai,
    ...extraSecrets,
  ];

  return Array.from(new Set(
    values
      .filter((value): value is string => typeof value === 'string')
      .map(value => value.trim())
      .filter(value => value.length >= 4)
  ));
}

/**
 * Redact explicit secret values and common provider key formats from text
 * before it is logged or surfaced in an error.
 */
export function redactSecrets(
  text: unknown,
  secrets?: BYOKKeys | Array<string | undefined | null> | null
): string {
  let result = text instanceof Error ? text.message : String(text ?? '');

  const secretList = Array.isArray(secrets)
    ? collectSecretValues(null, secrets)
    : collectSecretValues(secrets);

  for (const secret of secretList.sort((a, b) => b.length - a.length)) {
    result = result.split(secret).join('[REDACTED]');
  }

  return result
    .replace(/\b(gsk_[A-Za-z0-9_-]+)/g, '[REDACTED]')
    .replace(/\b(sk-[A-Za-z0-9_-]+)/g, '[REDACTED]')
    .replace(/\b(AIza[0-9A-Za-z_-]+)/g, '[REDACTED]')
    .replace(/([?&]key=)[^&\s"'<>]+/gi, '$1[REDACTED]')
    .replace(/(Bearer\s+)[A-Za-z0-9._-]+/gi, '$1[REDACTED]');
}

export function redactError(
  error: unknown,
  secrets?: BYOKKeys | Array<string | undefined | null> | null
): Error {
  const message = redactSecrets(error instanceof Error ? error.message : error, secrets);
  const sanitized = new Error(message);
  if (error instanceof Error) {
    sanitized.name = error.name;
    if (error.stack) sanitized.stack = redactSecrets(error.stack, secrets);
  }
  return sanitized;
}
