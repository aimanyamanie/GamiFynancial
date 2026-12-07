/**
 * Task #43 — Anthropic SDK wrapped against the Replit AI Integrations proxy.
 *
 * Env vars are auto-provisioned by `setupReplitAIIntegrations` — the API key
 * value is a dummy string and the real auth happens via the proxy URL.
 * Imports should resolve these lazily so unit-test/import-time consumers
 * without the env vars still load.
 */
import Anthropic from "@anthropic-ai/sdk";

let _client: Anthropic | null = null;

export function getAnthropicClient(): Anthropic {
  if (_client) return _client;
  const baseURL = process.env["AI_INTEGRATIONS_ANTHROPIC_BASE_URL"];
  const apiKey = process.env["AI_INTEGRATIONS_ANTHROPIC_API_KEY"];
  if (!baseURL || !apiKey) {
    throw new Error(
      "AI_INTEGRATIONS_ANTHROPIC_BASE_URL and AI_INTEGRATIONS_ANTHROPIC_API_KEY must be set " +
        "(run setupReplitAIIntegrations for provider 'anthropic').",
    );
  }
  _client = new Anthropic({ baseURL, apiKey });
  return _client;
}

/** Recommended model for short, structured text rewrites. */
export const REWRITE_MODEL = "claude-sonnet-4-6";
