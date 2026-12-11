import { isApiKeyConfigured } from '../config/env.js';
export function getHealth(_req, res) {
    res.json({
        status: 'ok',
        service: 'Nexora AI Backend',
        apiKeyConfigured: isApiKeyConfigured(),
        timestamp: new Date().toISOString(),
    });
}
