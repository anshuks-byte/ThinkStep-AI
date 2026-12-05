import { getPublicConceptCard } from '../data/conceptCard.js';

export function createTutorController({ config, tutoringEngine }) {
  return {
    getHealth(_req, res) {
      return res.status(200).json({
        status: 'ok',
        service: 'thinkstep-ai-backend',
        aiConfigured: config.isApiKeyConfigured,
        model: config.geminiModel,
        openrouterModel: config.openrouterModel,
        providerOrder: config.providerOrder,
        geminiKeysConfigured: config.geminiApiKeys.length,
        openrouterKeysConfigured: config.openrouterApiKeys.length,
        timestamp: new Date().toISOString(),
      });
    },

    getConcept(_req, res) {
      return res.status(200).json({
        concept: getPublicConceptCard(),
      });
    },

    startSession(_req, res) {
      const payload = tutoringEngine.startSession();
      return res.status(201).json(payload);
    },

    async postMessage(req, res, next) {
      try {
        const { sessionId, message } = req.validatedBody;
        const payload = await tutoringEngine.submitMessage({ sessionId, message });
        return res.status(200).json(payload);
      } catch (error) {
        return next(error);
      }
    },

    async postSolution(req, res, next) {
      try {
        const { sessionId } = req.validatedBody;
        const payload = await tutoringEngine.revealSolution({ sessionId });
        return res.status(200).json(payload);
      } catch (error) {
        return next(error);
      }
    },
  };
}
