import { callGeminiTutor, GeminiProviderError } from './geminiProvider.js';
import { callOpenRouterTutor, OpenRouterProviderError } from './openrouterProvider.js';
import { runFallbackTutor } from './fallbackProvider.js';
import { KeyRotator } from './keyRotator.js';
import { buildTutorPrompt } from '../prompts/tutorPrompt.js';

export class ProviderConfigurationError extends Error {
  constructor(message) {
    super(message);
    this.name = 'ProviderConfigurationError';
    this.statusCode = 503;
    this.code = 'AI_NOT_CONFIGURED';
  }
}

export function createAiProvider({
  config,
  geminiCaller = callGeminiTutor,
  openrouterCaller = callOpenRouterTutor,
} = {}) {
  const geminiKeys =
    Array.isArray(config.geminiApiKeys) && config.geminiApiKeys.length > 0
      ? config.geminiApiKeys
      : config.geminiApiKey
        ? [config.geminiApiKey]
        : [];

  const openrouterKeys =
    Array.isArray(config.openrouterApiKeys) && config.openrouterApiKeys.length > 0
      ? config.openrouterApiKeys
      : config.openrouterApiKey
        ? [config.openrouterApiKey]
        : [];

  const rotators = {
    gemini: new KeyRotator(geminiKeys),
    openrouter: new KeyRotator(openrouterKeys),
  };

  const providerOrder =
    Array.isArray(config.providerOrder) && config.providerOrder.length > 0
      ? config.providerOrder
      : ['gemini', 'openrouter'];

  const cooldownMs = config.keyCooldownMs ?? 60000;

  async function tryProviderKeys(providerName, { systemInstruction, userInputPrompt }) {
    const rotator = rotators[providerName];
    if (!rotator || rotator.size() === 0) {
      return { ok: false, reason: 'AI_NOT_CONFIGURED' };
    }

    const order = rotator.getRotationOrder();
    if (order.length === 0) {
      return { ok: false, reason: 'AI_QUOTA_EXCEEDED' };
    }

    let lastReason = 'AI_SERVICE_ERROR';

    for (const keyIndex of order) {
      const apiKey = rotator.getKeyAt(keyIndex);
      try {
        const aiData =
          providerName === 'gemini'
            ? await geminiCaller({
                apiKey,
                model: config.geminiModel,
                systemInstruction,
                userInputPrompt,
                timeoutMs: config.geminiTimeoutMs,
              })
            : await openrouterCaller({
                apiKey,
                model: config.openrouterModel,
                systemInstruction,
                userInputPrompt,
                timeoutMs: config.openrouterTimeoutMs ?? config.geminiTimeoutMs ?? 25000,
                referer: config.allowedOrigins?.[0] || 'http://localhost:5173',
              });

        return {
          ok: true,
          data: aiData,
          provider: providerName,
        };
      } catch (error) {
        const code =
          error instanceof GeminiProviderError || error instanceof OpenRouterProviderError
            ? error.code
            : 'AI_SERVICE_ERROR';
        lastReason = code;

        if (code === 'AI_QUOTA_EXCEEDED') {
          rotator.markCooldown(keyIndex, cooldownMs);
        } else if (code === 'AI_AUTH_ERROR') {
          rotator.markCooldown(keyIndex, Math.max(cooldownMs, 5 * 60 * 1000));
        }
      }
    }

    return { ok: false, reason: lastReason };
  }

  return {
    async evaluateTurn({ sessionState, learnerInput, retryConstraint = null }) {
      const { systemInstruction, userInputPrompt } = buildTutorPrompt({
        sessionState,
        learnerInput,
        retryConstraint,
      });

      const hasAnyKey = rotators.gemini.size() > 0 || rotators.openrouter.size() > 0;
      if (!hasAnyKey) {
        if (config.nodeEnv === 'production') {
          throw new ProviderConfigurationError(
            'No AI provider API keys are configured for production use.'
          );
        }

        const fallbackData = runFallbackTutor({ sessionState, learnerInput });
        return {
          data: fallbackData,
          providerMode: 'fallback',
          provider: 'fallback',
          fallbackReason: 'AI_NOT_CONFIGURED_DEV',
        };
      }

      let lastReason = 'AI_SERVICE_ERROR';
      for (const providerName of providerOrder) {
        const attempt = await tryProviderKeys(providerName, {
          systemInstruction,
          userInputPrompt,
        });

        if (attempt.ok) {
          return {
            data: attempt.data,
            providerMode: 'ai',
            provider: attempt.provider,
            fallbackReason: null,
          };
        }
        if (attempt.reason !== 'AI_NOT_CONFIGURED') {
          lastReason = attempt.reason;
        }
      }

      const fallbackData = runFallbackTutor({ sessionState, learnerInput });
      return {
        data: fallbackData,
        providerMode: 'fallback',
        provider: 'fallback',
        fallbackReason: lastReason,
      };
    },

    getRotationStats() {
      return {
        gemini: rotators.gemini.getStats(),
        openrouter: rotators.openrouter.getStats(),
      };
    },
  };
}
