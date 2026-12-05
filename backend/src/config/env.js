const DEFAULT_GEMINI_MODEL = 'gemini-3.1-flash-lite';
const DEFAULT_OPENROUTER_MODEL = 'openrouter/free';
const DEFAULT_PROVIDER_ORDER = ['gemini', 'openrouter'];

const PLACEHOLDER_API_KEYS = new Set([
  '',
  'your_gemini_api_key_here',
  'your_openrouter_api_key_here',
  'your-api-key',
  'replace_me',
]);

function parsePositiveInt(value, fallback) {
  const parsed = Number.parseInt(value, 10);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : fallback;
}

function parseSingleApiKey(primaryValue, fallbackListValue) {
  for (const raw of [primaryValue, fallbackListValue]) {
    if (typeof raw !== 'string') {
      continue;
    }
    for (const part of raw.split(',')) {
      const trimmed = part.trim();
      if (trimmed && !PLACEHOLDER_API_KEYS.has(trimmed.toLowerCase())) {
        return trimmed;
      }
    }
  }
  return null;
}

function parseProviderOrder(rawOrder) {
  if (typeof rawOrder !== 'string' || !rawOrder.trim()) {
    return [...DEFAULT_PROVIDER_ORDER];
  }
  const valid = new Set(['gemini', 'openrouter']);
  const parsed = rawOrder
    .split(',')
    .map((p) => p.trim().toLowerCase())
    .filter((p) => valid.has(p));
  return parsed.length > 0 ? [...new Set(parsed)] : [...DEFAULT_PROVIDER_ORDER];
}

export function getEnvConfig(env = process.env) {
  const geminiApiKey = parseSingleApiKey(env.GEMINI_API_KEY, env.GEMINI_API_KEYS);
  const openrouterApiKey = parseSingleApiKey(env.OPENROUTER_API_KEY, env.OPENROUTER_API_KEYS);

  const isGeminiConfigured = Boolean(geminiApiKey);
  const isOpenRouterConfigured = Boolean(openrouterApiKey);
  const isApiKeyConfigured = isGeminiConfigured || isOpenRouterConfigured;

  const allowedOrigins = (env.CLIENT_URL || 'http://localhost:5173')
    .split(',')
    .map((origin) => origin.trim().replace(/\/+$/, ''))
    .filter(Boolean);

  return {
    nodeEnv: env.NODE_ENV || 'development',
    port: parsePositiveInt(env.PORT, 5001),
    allowedOrigins,
    geminiApiKey,
    isGeminiConfigured,
    geminiModel: (env.GEMINI_MODEL || DEFAULT_GEMINI_MODEL).trim() || DEFAULT_GEMINI_MODEL,
    openrouterApiKey,
    isOpenRouterConfigured,
    openrouterModel:
      (env.OPENROUTER_MODEL || DEFAULT_OPENROUTER_MODEL).trim() || DEFAULT_OPENROUTER_MODEL,
    providerOrder: parseProviderOrder(env.AI_PROVIDER_ORDER),
    providerCooldownMs: parsePositiveInt(
      env.PROVIDER_COOLDOWN_MS || env.KEY_COOLDOWN_MS,
      60000
    ),
    transientCooldownMs: parsePositiveInt(env.TRANSIENT_COOLDOWN_MS, 30000),
    circuitFailureThreshold: parsePositiveInt(env.CIRCUIT_FAILURE_THRESHOLD, 2),
    isApiKeyConfigured,
    geminiTimeoutMs: parsePositiveInt(env.GEMINI_TIMEOUT_MS, 15000),
    openrouterTimeoutMs: parsePositiveInt(env.OPENROUTER_TIMEOUT_MS, 25000),
    sessionTtlMs: parsePositiveInt(env.SESSION_TTL_MS, 30 * 60 * 1000),
    maxSessions: parsePositiveInt(env.MAX_SESSIONS, 1000),
    rateLimitWindowMs: parsePositiveInt(env.RATE_LIMIT_WINDOW_MS, 60 * 1000),
    rateLimitMaxRequests: parsePositiveInt(env.RATE_LIMIT_MAX_REQUESTS, 60),
  };
}
