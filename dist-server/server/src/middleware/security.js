import cors from 'cors';
import helmet from 'helmet';
import { getAllowedOrigins } from '../config/env.js';
import { AppError } from '../utils/errors.js';
export function createHelmetMiddleware() {
    return helmet({
        contentSecurityPolicy: false,
        crossOriginEmbedderPolicy: false,
        xFrameOptions: false,
        referrerPolicy: { policy: 'strict-origin-when-cross-origin' },
    });
}
export function createCorsMiddleware() {
    return cors({
        origin(origin, callback) {
            // Allow same-origin requests and non-browser clients (no Origin header)
            if (!origin) {
                callback(null, true);
                return;
            }
            const normalizedOrigin = origin.trim().replace(/\/+$/, '');
            const allowedOrigins = getAllowedOrigins();
            if (allowedOrigins.includes(normalizedOrigin)) {
                callback(null, true);
                return;
            }
            callback(new AppError(403, 'CORS_ORIGIN_DENIED', 'Origin is not permitted by CORS policy.'));
        },
        methods: ['GET', 'POST', 'OPTIONS'],
        allowedHeaders: ['Content-Type', 'Accept'],
        credentials: false,
        maxAge: 600,
    });
}
export function createSafeLoggerMiddleware() {
    return (req, res, next) => {
        const start = Date.now();
        res.on('finish', () => {
            if (req.originalUrl.startsWith('/api')) {
                const elapsedMs = Date.now() - start;
                // Log only method, path, status, and duration — never headers or API keys
                console.info(`[API] ${req.method} ${req.path} ${res.statusCode} (${elapsedMs}ms)`);
            }
        });
        next();
    };
}
