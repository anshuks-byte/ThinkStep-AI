import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import { getEnvConfig } from './config/env.js';
import { SessionStore } from './state/sessionStore.js';
import { createAiProvider } from './ai/aiProvider.js';
import { createTutoringEngine } from './services/tutoringEngine.js';
import { createTutorController } from './controllers/tutorController.js';
import { createApiRouter } from './routes/apiRoutes.js';
import { errorHandler, notFoundHandler } from './middleware/errorHandler.js';

function isOriginAllowed(origin, allowedOrigins) {
  if (!origin) {
    return true;
  }
  const normalizedOrigin = origin.trim().replace(/\/+$/, '');
  return allowedOrigins.some((allowed) => {
    if (allowed === '*') {
      return true;
    }
    if (allowed.includes('*')) {
      const escaped = allowed
        .replace(/[.+?^${}()|[\]\\]/g, '\\$&')
        .replace(/\*/g, '.*');
      return new RegExp(`^${escaped}$`, 'i').test(normalizedOrigin);
    }
    return allowed === normalizedOrigin;
  });
}

export function createApp({
  config = getEnvConfig(),
  sessionStore = new SessionStore({
    sessionTtlMs: config.sessionTtlMs,
    maxSessions: config.maxSessions,
  }),
  aiProvider = createAiProvider({ config }),
  enableRateLimit = true,
} = {}) {
  const app = express();

  app.set('trust proxy', 1);
  app.disable('x-powered-by');
  app.use(helmet());

  app.use(
    cors({
      origin(origin, callback) {
        if (isOriginAllowed(origin, config.allowedOrigins)) {
          return callback(null, true);
        }
        return callback(new Error('Not allowed by CORS'));
      },
      credentials: true,
    })
  );

  app.use(express.json({ limit: '16kb' }));

  if (enableRateLimit) {
    app.use(
      '/api',
      rateLimit({
        windowMs: config.rateLimitWindowMs,
        max: config.rateLimitMaxRequests,
        standardHeaders: true,
        legacyHeaders: false,
        message: {
          error: {
            code: 'RATE_LIMIT_EXCEEDED',
            message: 'Too many requests, please try again shortly.',
          },
        },
      })
    );
  }

  const tutoringEngine = createTutoringEngine({ sessionStore, aiProvider });
  const controller = createTutorController({ config, tutoringEngine });

  app.use('/api', createApiRouter({ controller }));
  app.use(notFoundHandler);
  app.use(errorHandler);

  return { app, sessionStore, tutoringEngine, config };
}
