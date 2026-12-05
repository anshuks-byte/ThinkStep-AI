import { Router } from 'express';
import {
  messageRequestSchema,
  solutionRequestSchema,
  validateBody,
} from '../middleware/validateRequest.js';

export function createApiRouter({ controller }) {
  const router = Router();

  router.get('/health', controller.getHealth);
  router.get('/concept', controller.getConcept);
  router.post('/session/start', controller.startSession);
  router.post('/tutor/message', validateBody(messageRequestSchema), controller.postMessage);
  router.post('/tutor/solution', validateBody(solutionRequestSchema), controller.postSolution);

  return router;
}
