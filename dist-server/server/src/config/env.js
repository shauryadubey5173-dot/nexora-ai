import { z } from 'zod';
const envSchema = z.object({
    NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
    PORT: z.coerce.number().int().min(1).max(65535).default(5000),
    CLIENT_URL: z.string().trim().optional(),
    APP_URL: z.string().trim().optional(),
    OPENROUTER_API_KEY: z.string().trim().optional(),
});
const PLACEHOLDER_KEYS = new Set([
    '',
    'your_api_key_here',
    'MY_OPENROUTER_API_KEY',
    'your_actual_openrouter_api_key',
]);
let cachedValidatedEnv = null;
function normalizeOrigin(origin) {
    return origin.trim().replace(/\/+$/, '');
}
export function validateEnv() {
    const parsed = envSchema.safeParse(process.env);
    if (!parsed.success) {
        const formatted = parsed.error.issues
            .map((issue) => `${issue.path.join('.')}: ${issue.message}`)
            .join('; ');
        throw new Error(`Invalid environment configuration: ${formatted}`);
    }
    cachedValidatedEnv = parsed.data;
    return cachedValidatedEnv;
}
export function getEnvConfig() {
    if (!cachedValidatedEnv) {
        return validateEnv();
    }
    return {
        ...cachedValidatedEnv,
        NODE_ENV: process.env.NODE_ENV || cachedValidatedEnv.NODE_ENV,
        OPENROUTER_API_KEY: process.env.OPENROUTER_API_KEY?.trim() || '',
        CLIENT_URL: process.env.CLIENT_URL?.trim() ?? cachedValidatedEnv.CLIENT_URL,
        APP_URL: process.env.APP_URL?.trim() ?? cachedValidatedEnv.APP_URL,
    };
}
export function getOpenRouterApiKey() {
    const key = process.env.OPENROUTER_API_KEY?.trim() || '';
    if (!key || PLACEHOLDER_KEYS.has(key)) {
        return null;
    }
    return key;
}
export function isApiKeyConfigured() {
    return getOpenRouterApiKey() !== null;
}
export function getAppReferer() {
    const cfg = getEnvConfig();
    const explicitAppUrl = cfg.APP_URL ? normalizeOrigin(cfg.APP_URL) : '';
    const firstClientUrl = cfg.CLIENT_URL
        ? normalizeOrigin(cfg.CLIENT_URL.split(',')[0] || '')
        : '';
    return explicitAppUrl || firstClientUrl || 'http://localhost:3000';
}
export function getAllowedOrigins() {
    const cfg = getEnvConfig();
    const origins = new Set();
    if (cfg.CLIENT_URL) {
        for (const entry of cfg.CLIENT_URL.split(',')) {
            const normalized = normalizeOrigin(entry);
            if (normalized) {
                origins.add(normalized);
            }
        }
    }
    if (cfg.APP_URL) {
        for (const entry of cfg.APP_URL.split(',')) {
            const normalized = normalizeOrigin(entry);
            if (normalized) {
                origins.add(normalized);
            }
        }
    }
    // Only allow local development origins outside of production
    if (cfg.NODE_ENV !== 'production') {
        origins.add('http://localhost:3000');
        origins.add('http://127.0.0.1:3000');
        origins.add('http://localhost:5173');
        origins.add('http://127.0.0.1:5173');
    }
    return Array.from(origins);
}
