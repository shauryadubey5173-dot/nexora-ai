# Nexora AI

**One Interface. Infinite Intelligence.**

Nexora AI is a full-stack AI chatbot web application built with React, TypeScript, Tailwind CSS, and a modular Node.js / Express.js ES Module backend. It connects securely to the [OpenRouter](https://openrouter.ai/) API through the backend proxy to dynamically discover free AI models (`:free`) and stream responses in real time over Server-Sent Events (SSE).

---

## Features

- **Dynamic Free Model Discovery**: Automatically fetches available models from OpenRouter (`GET /api/models`), filters for `:free` models, extracts context lengths and capabilities, and uses a short-lived 5-minute server-side cache (`?refresh=true` bypasses cache).
- **Real-Time SSE Streaming & Standard Chat**:
  - `POST /api/chat/stream` streams progressive token chunks, forwards generation metadata, handles `[DONE]`, and supports client disconnect / request cancellation via `AbortController` on the response connection lifecycle.
  - `POST /api/chat` provides non-streaming JSON chat completions with full conversation context and optional `systemPrompt`.
- **Rich Markdown & Code Highlighting**: GitHub-flavored Markdown rendering (tables, lists, blockquotes, links) with `highlight.js` syntax highlighting and one-click **Copy code** buttons.
- **Full Conversation Management**:
  - Automatic chat titles generated from the first user prompt
  - Search across conversation titles and message history
  - Saved/bookmarked conversations and date-grouped recent history
  - Inline rename, delete, copy response, regenerate response, and Markdown/JSON export
  - Persistent browser storage via `localStorage`
- **Production Backend Security**:
  - `helmet` HTTP security headers
  - `cors` strictly restricted to configured `CLIENT_URL` / `APP_URL` origins in production (localhost development origins are only allowed outside production)
  - `express-rate-limit` on API, models, and chat routes
  - `zod` schema validation for environment variables and request payloads
  - Request body size limits (`512kb`) and sanitized error responses (never logs API keys or sensitive headers)

---

## Screenshots

> Add screenshots of your running instance in `docs/screenshots/` and reference them here:
>
> - **Welcome & Suggested Prompts (Dark Theme)**: `docs/screenshots/welcome-dark.png`
> - **Streaming Code & Markdown Chat**: `docs/screenshots/chat-streaming.png`
> - **Free Model Selector & Settings**: `docs/screenshots/model-selector.png`

---

## Requirements

- **Node.js 22 LTS** (`^22.0.0`)
- **npm** (bundled with Node.js 22)
- An **OpenRouter API key** (free tier available at [https://openrouter.ai/keys](https://openrouter.ai/keys))

---

## Project Structure

```text
nexora-ai/
├── server/
│   ├── src/
│   │   ├── config/
│   │   │   └── env.js                # Zod-validated env config & production CORS origins
│   │   ├── controllers/
│   │   │   ├── chatController.js     # POST /api/chat & POST /api/chat/stream (SSE + cancellation)
│   │   │   ├── healthController.js   # GET /api/health
│   │   │   └── modelsController.js   # GET /api/models
│   │   ├── middleware/
│   │   │   ├── errorHandler.js       # Consistent JSON error handler
│   │   │   ├── rateLimiter.js        # Rate limiting per IP
│   │   │   ├── security.js           # Helmet, restricted CORS, safe logger
│   │   │   └── validateRequest.js    # Zod request validation middleware
│   │   ├── routes/
│   │   │   └── apiRoutes.js          # /api routes
│   │   ├── services/
│   │   │   └── openRouterService.js  # OpenRouter integration, caching & SSE
│   │   ├── utils/
│   │   │   ├── errors.js             # HTTP 400/401/402/403/404/429/500/502 map
│   │   │   └── validation.js         # Chat & message Zod schemas
│   │   ├── app.js                    # Express app factory
│   │   └── server.js                 # Standalone backend server entry point
│   ├── .env.example
│   ├── .gitignore
│   └── package.json
├── src/                              # React + TypeScript frontend
├── server.ts                         # Unified Express + Vite server entry point
├── tsconfig.json                     # Frontend TypeScript configuration
├── tsconfig.server.json              # Production server TypeScript build configuration
├── .env.example
├── .gitignore
├── package.json
└── README.md
```

---

## Installation & Environment Setup

### 1. Clone and install dependencies

```bash
git clone https://github.com/your-username/nexora-ai.git
cd nexora-ai
npm install
```

### 2. Obtain an OpenRouter API Key

1. Sign up or log in at [https://openrouter.ai/](https://openrouter.ai/).
2. Navigate to **Keys** ([https://openrouter.ai/keys](https://openrouter.ai/keys)).
3. Click **Create Key**, give it a name (e.g., `Nexora AI`), and copy the generated key.

### 3. Configure Environment Variables

Copy `.env.example` to `.env`:

```bash
cp .env.example .env
```

Edit `.env`:

```env
OPENROUTER_API_KEY=your_actual_openrouter_api_key
PORT=3000
CLIENT_URL=http://localhost:3000
APP_URL=http://localhost:3000
```

In production, set `CLIENT_URL` (and/or `APP_URL`) to your deployed frontend origin(s) (comma-separated). Localhost origins are **not** automatically allowed when `NODE_ENV=production`.

> **Security Note:** `.env` is ignored by Git. Never commit `.env` or expose `OPENROUTER_API_KEY` in frontend code or `VITE_*` variables.

---

## Development, Build, and Production

### Unified Full-Stack Mode (Recommended)

- **Development** (runs Express backend + Vite dev middleware on port 3000):

```bash
npm run dev
```

- **Type-check**:

```bash
npm run lint
```

- **Build for production** (builds Vite frontend into `dist/` and compiles `server.ts` + backend modules into `dist-server/`):

```bash
npm run build
```

- **Start in production** (runs compiled `node dist-server/server.js` serving `dist/` and `/api/*`, without development dependencies):

```bash
NODE_ENV=production npm start
```

### Standalone Backend Mode (`server/`)

If you want to run the Express backend separately on port 5000:

```bash
cd server
npm install
cp .env.example .env   # Set OPENROUTER_API_KEY, PORT=5000, CLIENT_URL=http://localhost:5173
npm run dev            # Runs nodemon src/server.js
# or for production:
NODE_ENV=production npm start
```

---

## API Architecture

| Endpoint | Method | Description |
| :--- | :--- | :--- |
| `/api/health` | `GET` | Returns `{ status: "ok", service: "Nexora AI Backend" }` and server key configuration boolean. |
| `/api/models` | `GET` | Fetches models dynamically from OpenRouter, filters `:free` IDs, returns `id`, `name`, `provider`, `contextLength`, and `capabilities` (cached 5 min; pass `?refresh=true` to bypass). |
| `/api/chat` | `POST` | Validates `{ model, messages, systemPrompt? }` via Zod and returns the assistant completion JSON. |
| `/api/chat/stream` | `POST` | Validates `{ model, messages, systemPrompt? }` via Zod and streams SSE events (`metadata`, `token`, `done`, `error`) with cancellation support. |

### Error Status Codes

- `400` — Invalid request / Zod validation failure
- `401` — Missing or invalid OpenRouter API key
- `402` — Insufficient OpenRouter credits
- `403` — API access or CORS origin restricted
- `404` — Model unavailable
- `429` — Rate limit exceeded
- `500` — Internal server error
- `502` — Upstream AI provider error

---

## Keyboard Shortcuts

- `Enter` — Send message
- `Shift + Enter` — Insert new line
- `Ctrl / Cmd + Shift + O` — Start a new conversation
- `Ctrl / Cmd + K` — Focus conversation search
- `Ctrl / Cmd + ,` — Open Settings
- `Esc` — Stop active streaming or close modals
