import 'dotenv/config';
import express from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { createBackendApp } from './server/src/app.js';
import { isApiKeyConfigured } from './server/src/config/env.js';
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
async function startServer() {
    const isCompiledOutput = path.basename(__dirname) === 'dist-server';
    if (isCompiledOutput) {
        process.env.NODE_ENV = 'production';
    }
    const port = Number(process.env.PORT) || 3000;
    const isProduction = process.env.NODE_ENV === 'production';
    const app = createBackendApp();
    if (!isProduction) {
        const { createServer: createViteServer } = await import('vite');
        const vite = await createViteServer({
            server: { middlewareMode: true },
            appType: 'spa',
        });
        app.use(vite.middlewares);
    }
    else {
        const rootDistDir = path.resolve(__dirname, 'dist');
        const parentDistDir = path.resolve(__dirname, '..', 'dist');
        const distDir = fs.existsSync(rootDistDir) ? rootDistDir : parentDistDir;
        const indexHtml = path.join(distDir, 'index.html');
        app.use(express.static(distDir));
        app.get('*', (_req, res) => {
            if (fs.existsSync(indexHtml)) {
                res.sendFile(indexHtml);
            }
            else {
                res.status(404).send('Build output not found. Run npm run build first.');
            }
        });
    }
    app.listen(port, '0.0.0.0', () => {
        console.info(`Nexora AI server running on http://0.0.0.0:${port} (${isProduction ? 'production' : 'development'})`);
        if (!isApiKeyConfigured()) {
            console.warn('[Nexora AI] Warning: OPENROUTER_API_KEY is not configured. Set it on the server to enable live AI responses.');
        }
    });
}
startServer().catch((err) => {
    console.error('Failed to start Nexora AI server:', err);
    process.exit(1);
});
