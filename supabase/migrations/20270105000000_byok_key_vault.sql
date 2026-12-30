-- Migration: 20270105000000_byok_key_vault.sql
-- Description: Secure server-side vault for BYOK provider keys.
-- Keys are encrypted at rest with AES-256-GCM by the server. Only server-side
-- service-role code can read or write this table; no client-facing policies exist.

CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

CREATE TABLE IF NOT EXISTS user_ai_provider_keys (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  provider TEXT NOT NULL CHECK (provider IN ('groq', 'gemini', 'openai')),
  ciphertext TEXT NOT NULL,
  iv TEXT NOT NULL,
  auth_tag TEXT NOT NULL,
  key_version INTEGER NOT NULL DEFAULT 1,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
  CONSTRAINT uq_user_ai_provider_keys_user_provider UNIQUE (user_id, provider)
);

ALTER TABLE user_ai_provider_keys ENABLE ROW LEVEL SECURITY;

-- No SELECT/INSERT/UPDATE/DELETE policies are defined. Access is exclusively
-- through the service-role client used by authenticated server routes.
REVOKE ALL ON user_ai_provider_keys FROM anon, authenticated;
GRANT ALL ON user_ai_provider_keys TO service_role;

CREATE INDEX IF NOT EXISTS idx_user_ai_provider_keys_user_id
  ON user_ai_provider_keys(user_id);