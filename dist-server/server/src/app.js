import express from 'express';
import { validateEnv } from './config/env.js';
import { errorHandler } from './middleware/errorHandler.js';
import { apiRateLimiter } from './middleware/rateLimiter.js';
import { createCorsMiddleware, createHelmetMiddleware, createSafeLoggerMiddleware, } from './middleware/security.js';
import apiRoutes from './routes/apiRoutes.js';
import { createErrorResponse } from './utils/errors.js';
export function createBackendApp() {
    validateEnv();
    const app = express();
    app.set('trust proxy', 1);
    app.disable('x-powered-by');
    app.use(createHelmetMiddleware());
    app.use(createSafeLoggerMiddleware());
    app.use('/api', createCorsMiddleware());
    app.use('/api', apiRateLimiter);
    app.use('/api', express.json({ limit: '512kb' }));
    app.use('/api', apiRoutes);
    app.use('/api', (_req, res) => {
        res
            .status(404)
            .json(createErrorResponse('NOT_FOUND', 'API endpoint not found.'));
    });
    app.use(errorHandler);
    return app;
}
