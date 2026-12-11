import { Router } from 'express';
import { postChat, postChatStream } from '../controllers/chatController.js';
import { getHealth } from '../controllers/healthController.js';
import { listFreeModels } from '../controllers/modelsController.js';
import {
  chatRateLimiter,
  modelsRateLimiter,
} from '../middleware/rateLimiter.js';
import { validateBody } from '../middleware/validateRequest.js';
import { chatRequestSchema } from '../utils/validation.js';

const apiRouter = Router();

apiRouter.get('/health', getHealth);
apiRouter.get('/models', modelsRateLimiter, listFreeModels);
apiRouter.post('/chat', chatRateLimiter, validateBody(chatRequestSchema), postChat);
apiRouter.post(
  '/chat/stream',
  chatRateLimiter,
  validateBody(chatRequestSchema),
  postChatStream,
);

export default apiRouter;
