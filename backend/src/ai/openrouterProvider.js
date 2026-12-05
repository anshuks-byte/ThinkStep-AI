import { aiResponseSchema } from '../prompts/tutorPrompt.js';
import { parseRetryAfterMs } from './providerBreaker.js';

const OPENROUTER_CHAT_URL = 'https://openrouter.ai/api/v1/chat/completions';

export class OpenRouterProviderError extends Error {
  constructor(message, code = 'AI_SERVICE_ERROR', { retryAfterMs = null } = {}) {
    super(message);
    this.name = 'OpenRouterProviderError';
    this.code = code;
    this.retryAfterMs = retryAfterMs;
  }
}

function parseJsonSafely(rawText) {
  const cleaned = rawText
    .trim()
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();
  try {
    return JSON.parse(cleaned);
  } catch {
    const start = cleaned.indexOf('{');
    const end = cleaned.lastIndexOf('}');
    if (start !== -1 && end > start) {
      return JSON.parse(cleaned.slice(start, end + 1));
    }
    throw new Error('Invalid JSON');
  }
}

export async function callOpenRouterTutor({
  apiKey,
  model,
  systemInstruction,
  userInputPrompt,
  timeoutMs = 15000,
  referer = 'http://localhost:5173',
  fetchImpl = fetch,
}) {
  if (!apiKey) {
    throw new OpenRouterProviderError(
      'OpenRouter API key is not configured.',
      'AI_NOT_CONFIGURED'
    );
  }

  const controller = new AbortController();
  const timerId = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const response = await fetchImpl(OPENROUTER_CHAT_URL, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
        'HTTP-Referer': referer,
        'X-Title': 'ThinkStep-AI',
      },
      body: JSON.stringify({
        model,
        messages: [
          { role: 'system', content: systemInstruction },
          { role: 'user', content: userInputPrompt },
        ],
        temperature: 0.2,
        max_tokens: 900,
        response_format: { type: 'json_object' },
      }),
      signal: controller.signal,
    });

    const data = await response.json().catch(() => null);

    if (!response.ok) {
      const errMsg = data?.error?.message || `OpenRouter HTTP ${response.status}`;
      if (
        response.status === 429 ||
        response.status === 402 ||
        /429|rate\s*limit|quota|credit/i.test(errMsg)
      ) {
        const metadataHeaders = data?.error?.metadata?.headers || null;
        const retryAfterMs = parseRetryAfterMs({
          headers: metadataHeaders || response.headers,
          errorMessage: errMsg,
        });
        throw new OpenRouterProviderError(
          'OpenRouter rate limit or quota exceeded.',
          'AI_QUOTA_EXCEEDED',
          { retryAfterMs }
        );
      }
      if (response.status === 401 || response.status === 403) {
        throw new OpenRouterProviderError(
          'OpenRouter API key rejected.',
          'AI_AUTH_ERROR'
        );
      }
      throw new OpenRouterProviderError(errMsg, 'AI_SERVICE_ERROR');
    }

    const rawContent = data?.choices?.[0]?.message?.content;
    if (typeof rawContent !== 'string' || !rawContent.trim()) {
      throw new OpenRouterProviderError(
        'Empty response received from OpenRouter.',
        'MALFORMED_AI_OUTPUT'
      );
    }

    let parsedJson;
    try {
      parsedJson = parseJsonSafely(rawContent);
    } catch {
      throw new OpenRouterProviderError(
        'OpenRouter returned non-JSON output.',
        'MALFORMED_AI_OUTPUT'
      );
    }

    const validated = aiResponseSchema.safeParse(parsedJson);
    if (!validated.success) {
      throw new OpenRouterProviderError(
        'OpenRouter output failed schema validation.',
        'MALFORMED_AI_OUTPUT'
      );
    }

    return validated.data;
  } catch (error) {
    if (error instanceof OpenRouterProviderError) {
      throw error;
    }
    if (error?.name === 'AbortError') {
      throw new OpenRouterProviderError(
        `OpenRouter request timed out after ${timeoutMs}ms.`,
        'AI_TIMEOUT'
      );
    }
    throw new OpenRouterProviderError(
      error?.message || 'OpenRouter service request failed.',
      'AI_SERVICE_ERROR'
    );
  } finally {
    clearTimeout(timerId);
  }
}
