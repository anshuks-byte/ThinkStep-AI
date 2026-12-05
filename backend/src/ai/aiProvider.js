import { callGeminiTutor, GeminiProviderError } from './geminiProvider.js';
import { callOpenRouterTutor, OpenRouterProviderError } from './openrouterProvider.js';
import { runFallbackTutor } from './fallbackProvider.js';
import { ProviderCircuitBreaker } from './providerBreaker.js';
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
  breaker = new ProviderCircuitBreaker({
    providers: config.providerOrder || ['gemini', 'openrouter'],
    defaultCooldownMs: config.providerCooldownMs ?? config.keyCooldownMs ?? 60000,
    transientCooldownMs: config.transientCooldownMs ?? 30000,
    failureThreshold: config.circuitFailureThreshold ?? 2,
  }),
} = {}) {
  const providerOrder =
    Array.isArray(config.providerOrder) && config.providerOrder.length > 0
      ? config.providerOrder
      : ['gemini', 'openrouter'];

  const providerKeys = {
    gemini: config.geminiApiKey || null,
    openrouter: config.openrouterApiKey || null,
  };

  async function tryProvider(providerName, { systemInstruction, userInputPrompt }) {
    const apiKey = providerKeys[providerName];
    if (!apiKey) {
      return { ok: false, reason: 'AI_NOT_CONFIGURED' };
    }

    if (!breaker.canAttempt(providerName)) {
      return { ok: false, reason: 'AI_CIRCUIT_OPEN' };
    }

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
              timeoutMs: config.openrouterTimeoutMs ?? 25000,
              referer: config.allowedOrigins?.[0] || 'http://localhost:5173',
            });

      breaker.recordSuccess(providerName);
      return {
        ok: true,
        data: aiData,
        provider: providerName,
      };
    } catch (error) {
      const isKnown =
        error instanceof GeminiProviderError || error instanceof OpenRouterProviderError;
      const code = isKnown ? error.code : 'AI_SERVICE_ERROR';
      const retryAfterMs = isKnown ? error.retryAfterMs ?? null : null;

      breaker.recordFailure(providerName, { code, retryAfterMs });
      return { ok: false, reason: code };
    }
  }

  return {
    async evaluateTurn({ sessionState, learnerInput, retryConstraint = null }) {
      const { systemInstruction, userInputPrompt } = buildTutorPrompt({
        sessionState,
        learnerInput,
        retryConstraint,
      });

      const hasAnyProvider = Boolean(providerKeys.gemini || providerKeys.openrouter);
      if (!hasAnyProvider) {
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
        const attempt = await tryProvider(providerName, {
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

    getProviderStatus() {
      return breaker.getStatus();
    },
  };
}
