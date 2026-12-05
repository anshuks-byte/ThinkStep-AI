import { GoogleGenAI } from '@google/genai';
import { AI_RESPONSE_JSON_SCHEMA, aiResponseSchema } from '../prompts/tutorPrompt.js';
import { parseRetryAfterMs } from './providerBreaker.js';

function extractTextFromInteraction(interaction) {
  if (!interaction) {
    return null;
  }
  if (typeof interaction.output_text === 'string' && interaction.output_text.trim()) {
    return interaction.output_text;
  }
  if (Array.isArray(interaction.steps)) {
    const parts = [];
    for (const step of interaction.steps) {
      if (step?.type === 'model_output' && Array.isArray(step.content)) {
        for (const block of step.content) {
          if (block?.type === 'text' && typeof block.text === 'string') {
            parts.push(block.text);
          }
        }
      }
    }
    const joined = parts.join('\n').trim();
    if (joined) {
      return joined;
    }
  }
  return null;
}

function parseJsonSafely(rawText) {
  const cleaned = rawText
    .trim()
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();
  return JSON.parse(cleaned);
}

export class GeminiProviderError extends Error {
  constructor(message, code = 'GEMINI_PROVIDER_ERROR', { retryAfterMs = null } = {}) {
    super(message);
    this.name = 'GeminiProviderError';
    this.code = code;
    this.retryAfterMs = retryAfterMs;
  }
}

export function createGeminiClient(apiKey) {
  return new GoogleGenAI({ apiKey });
}

export async function callGeminiTutor({
  apiKey,
  model,
  systemInstruction,
  userInputPrompt,
  timeoutMs = 15000,
  client = null,
}) {
  if (!apiKey) {
    throw new GeminiProviderError('Gemini API key is not configured.', 'AI_NOT_CONFIGURED');
  }

  const aiClient = client || createGeminiClient(apiKey);
  let timerId = null;

  try {
    const timeoutPromise = new Promise((_, reject) => {
      timerId = setTimeout(() => {
        reject(new GeminiProviderError(`Gemini request timed out after ${timeoutMs}ms.`, 'AI_TIMEOUT'));
      }, timeoutMs);
    });

    const requestPromise = aiClient.interactions.create(
      {
        model,
        system_instruction: systemInstruction,
        input: userInputPrompt,
        store: false,
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: AI_RESPONSE_JSON_SCHEMA,
        },
        generation_config: {
          temperature: 0.2,
          max_output_tokens: 550,
        },
      },
      { timeout: timeoutMs, maxRetries: 0 }
    );

    const interaction = await Promise.race([requestPromise, timeoutPromise]);
    const rawText = extractTextFromInteraction(interaction);

    if (!rawText) {
      throw new GeminiProviderError('Empty response received from Gemini.', 'MALFORMED_AI_OUTPUT');
    }

    let parsedJson;
    try {
      parsedJson = parseJsonSafely(rawText);
    } catch {
      throw new GeminiProviderError('Gemini returned non-JSON output.', 'MALFORMED_AI_OUTPUT');
    }

    const validated = aiResponseSchema.safeParse(parsedJson);
    if (!validated.success) {
      throw new GeminiProviderError(
        'Gemini output failed schema validation.',
        'MALFORMED_AI_OUTPUT'
      );
    }

    return validated.data;
  } catch (error) {
    if (error instanceof GeminiProviderError) {
      throw error;
    }
    const status = error?.status || error?.statusCode;
    const message = error?.message || '';
    const headers = error?.headers || error?.response?.headers || null;
    if (status === 429 || /429|rate\s*limit|quota|resource_exhausted/i.test(message)) {
      const retryAfterMs = parseRetryAfterMs({ headers, errorMessage: message });
      throw new GeminiProviderError('Gemini quota or rate limit exceeded.', 'AI_QUOTA_EXCEEDED', {
        retryAfterMs,
      });
    }
    if (status === 401 || status === 403) {
      throw new GeminiProviderError('Gemini API key rejected.', 'AI_AUTH_ERROR');
    }
    throw new GeminiProviderError(
      error?.message || 'Gemini service request failed.',
      'AI_SERVICE_ERROR'
    );
  } finally {
    if (timerId !== null) {
      clearTimeout(timerId);
    }
  }
}
