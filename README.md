# ✨ Nexora AI

### One Interface. Infinite Intelligence.

Nexora AI is a modern, full-stack AI chatbot that brings multiple AI models into one conversational interface. Powered by OpenRouter, it provides dynamic free-model discovery, real-time streaming, conversation management, and a polished chat experience.

<p align="center">
  <strong>React · TypeScript · Node.js · Express · OpenRouter · Tailwind CSS</strong>
</p>

---

## 🚀 Features

- **Dynamic AI Model Discovery** – Discover and select available free AI models through OpenRouter.
- **Real-Time Streaming** – Receive AI responses progressively using Server-Sent Events (SSE).
- **Conversation Management** – Create, rename, search, save, and delete conversations.
- **Persistent Chat History** – Store conversations locally using browser LocalStorage.
- **Markdown Rendering** – Display formatted text, tables, lists, and code blocks.
- **Syntax Highlighting** – Improve code readability with Highlight.js.
- **Copy & Export** – Copy responses and export conversations.
- **Responsive Interface** – Modern conversational interface with dark and light themes.
- **Backend Security** – Environment variable validation, rate limiting, CORS configuration, and HTTP security headers.

---

## 🖥️ Screenshots

### Welcome Screen
![Welcome Screen](docs/screenshots/welcome-dark.png)

### AI Conversation
![AI Conversation](docs/screenshots/chat-streaming.png)

### Model Selection
![Model Selection](docs/screenshots/model-selector.png)

### Settings
![Settings](docs/screenshots/settings.png)

## 🛠️ Tech Stack

### Frontend
- React 19
- TypeScript
- Vite
- Tailwind CSS
- Lucide React
- Motion

### Backend
- Node.js
- Express.js
- TypeScript
- Zod
- Helmet
- Express Rate Limit

### AI Integration
- OpenRouter API
- Server-Sent Events (SSE)

### Other Libraries
- React Markdown
- Remark GFM
- Highlight.js

---

## 📂 Project Structure

```text
nexora-ai/
├── server/
│   └── src/
│       ├── config/
│       ├── controllers/
│       ├── middleware/
│       ├── routes/
│       ├── services/
│       └── utils/
│
├── src/
│   ├── components/
│   ├── context/
│   ├── hooks/
│   ├── services/
│   ├── types/
│   └── utils/
│
├── server.ts
├── index.html
├── package.json
├── vite.config.ts
├── tsconfig.json
├── tsconfig.server.json
├── .env.example
└── README.md
```

---

## ⚙️ Installation

### 1. Clone the repository

```bash
git clone https://github.com/shauryadubey5173-dot/nexora-ai.git
cd nexora-ai
```

### 2. Install dependencies

```bash
npm install
```

### 3. Configure environment variables

Create a `.env` file in the root directory by copying `.env.example`.

Windows PowerShell:

```powershell
Copy-Item .env.example .env
```

macOS/Linux:

```bash
cp .env.example .env
```

Add your OpenRouter API key:

```env
OPENROUTER_API_KEY=your_openrouter_api_key
PORT=3000
CLIENT_URL=http://localhost:3000
APP_URL=http://localhost:3000
```

Get an API key from:

https://openrouter.ai/keys

**Security:** Never commit your `.env` file or expose your API key in frontend code.

### 4. Start the application

```bash
npm run dev
```

Open your browser:

```text
http://localhost:3000
```

---

## 🧪 Available Scripts

| Command | Description |
|---|---|
| `npm run dev` | Start the development server |
| `npm run lint` | Run TypeScript checks |
| `npm run build` | Build the frontend and backend |
| `npm start` | Start the production server |
| `npm run preview` | Preview the Vite frontend build |

**Requirement:** Node.js 22 LTS.

---

## 🔌 API Endpoints

| Method | Endpoint | Description |
|---|---|---|
| GET | `/api/health` | Backend health check |
| GET | `/api/models` | Discover available free models |
| POST | `/api/chat` | Standard chat completion |
| POST | `/api/chat/stream` | Stream AI responses using SSE |

---

## 🔐 Security

Nexora AI uses several backend security measures:

- Server-side API key management.
- Environment variable validation.
- HTTP security headers through Helmet.
- Configurable CORS restrictions.
- API rate limiting.
- Request payload validation.
- Sanitized error responses.

---

## 🗺️ Future Improvements

Planned development:

- [ ] User authentication and accounts.
- [ ] Cloud-based conversation storage.
- [ ] MongoDB integration.
- [ ] Automatic model fallback.
- [ ] Advanced model comparison.
- [ ] Public production deployment.

---

## 👨‍💻 Developer

**Shaurya Dubey**

GitHub: [@shauryadubey5173-dot](https://github.com/shauryadubey5173-dot)

---

## 📄 License

No open-source license has been added yet.

---

<p align="center">
  <strong>Nexora AI</strong><br>
  One Interface. Infinite Intelligence.
</p>