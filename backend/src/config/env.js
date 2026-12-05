const DEFAULT_GEMINI_MODEL = 'gemini-4-hydrogen';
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

function parseApiKeyList(...rawValues) {
  const seen = new Set();
  const keys = [];

  for (const raw of rawValues) {
    if (typeof raw !== 'string') {
      continue;
    }
    for (const part of raw.split(',')) {
      const trimmed = part.trim();
      if (!trimmed || PLACEHOLDER_API_KEYS.has(trimmed.toLowerCase()) || seen.has(trimmed)) {
        continue;
      }
      seen.add(trimmed);
      keys.push(trimmed);
    }
  }

  return keys;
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
  const geminiApiKeys = parseApiKeyList(env.GEMINI_API_KEYS, env.GEMINI_API_KEY);
  const openrouterApiKeys = parseApiKeyList(env.OPENROUTER_API_KEYS, env.OPENROUTER_API_KEY);

  const isGeminiConfigured = geminiApiKeys.length > 0;
  const isOpenRouterConfigured = openrouterApiKeys.length > 0;
  const isApiKeyConfigured = isGeminiConfigured || isOpenRouterConfigured;

  const allowedOrigins = (env.CLIENT_URL || 'http://localhost:5173')
    .split(',')
    .map((origin) => origin.trim().replace(/\/+$/, ''))
    .filter(Boolean);

  return {
    nodeEnv: env.NODE_ENV || 'development',
    port: parsePositiveInt(env.PORT, 5001),
    allowedOrigins,
    geminiApiKey: geminiApiKeys[0] || null,
    geminiApiKeys,
    isGeminiConfigured,
    geminiModel: (env.GEMINI_MODEL || DEFAULT_GEMINI_MODEL).trim() || DEFAULT_GEMINI_MODEL,
    openrouterApiKey: openrouterApiKeys[0] || null,
    openrouterApiKeys,
    isOpenRouterConfigured,
    openrouterModel:
      (env.OPENROUTER_MODEL || DEFAULT_OPENROUTER_MODEL).trim() || DEFAULT_OPENROUTER_MODEL,
    providerOrder: parseProviderOrder(env.AI_PROVIDER_ORDER),
    keyCooldownMs: parsePositiveInt(env.KEY_COOLDOWN_MS, 60000),
    isApiKeyConfigured,
    geminiTimeoutMs: parsePositiveInt(env.GEMINI_TIMEOUT_MS, 15000),
    openrouterTimeoutMs: parsePositiveInt(env.OPENROUTER_TIMEOUT_MS, 25000),
    sessionTtlMs: parsePositiveInt(env.SESSION_TTL_MS, 30 * 60 * 1000),
    maxSessions: parsePositiveInt(env.MAX_SESSIONS, 1000),
    rateLimitWindowMs: parsePositiveInt(env.RATE_LIMIT_WINDOW_MS, 60 * 1000),
    rateLimitMaxRequests: parsePositiveInt(env.RATE_LIMIT_MAX_REQUESTS, 60),
  };
}
