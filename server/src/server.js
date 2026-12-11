import 'dotenv/config';
import { createBackendApp } from './app.js';
import { getEnvConfig, isApiKeyConfigured } from './config/env.js';

const config = getEnvConfig();
const port = Number(process.env.PORT) || config.PORT || 5000;
const app = createBackendApp();

app.listen(port, '0.0.0.0', () => {
  console.info(`Nexora AI Backend listening on http://0.0.0.0:${port}`);
  if (!isApiKeyConfigured()) {
    console.warn(
      '[Nexora AI] Warning: OPENROUTER_API_KEY is not configured. Chat endpoints will return HTTP 401 until a valid key is set.',
    );
  }
});
