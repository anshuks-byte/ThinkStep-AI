# ThinkStep-AI

Adaptive Socratic AI learning companion for the Prompt War hackathon, built with a React + Vite + Tailwind CSS frontend (Vercel) and a Node.js + Express backend (Render).

## AI & Tutoring Architecture

- **Primary Generative AI (`gemini-3.1-flash-lite`):** Uses `@google/genai` (`interactions.create`) with strict JSON schema output validated by Zod (`aiResponseSchema`) and single-call timeout guards.
- **Secondary Failover (`openrouter/free`):** Automatically engaged when the primary Gemini provider is rate-limited, unavailable, or fails validation.
- **Provider Circuit Breaker & Cooldown ([providerBreaker.js](file:///Users/anshukumar/Desktop/ThinkStep-AI/backend/src/ai/providerBreaker.js)):** Parses `Retry-After`, `X-RateLimit-Reset`, and embedded retry delays on HTTP `429` responses, trips consecutive transient failures into `OPEN` cooldown, skips exhausted providers until cooldown expires, and probes recovery via `HALF_OPEN`. Does not rotate API keys to bypass quotas.
- **Transparent Rule-Based Fallback ([fallbackProvider.js](file:///Users/anshukumar/Desktop/ThinkStep-AI/backend/src/ai/fallbackProvider.js)):** Engaged only when all live AI providers are unavailable/cooled down (explicitly labelled `providerMode: "fallback"` in API responses and UI).
- **Server-Side Tutoring Authority ([tutoringEngine.js](file:///Users/anshukumar/Desktop/ThinkStep-AI/backend/src/services/tutoringEngine.js)):** Independently enforces max 3 turns, Turn 1-only neutral clarification (capping hints at 1), max 2 progressive hints, non-hint-consuming redirects for empty/off-topic/injection inputs, solution-leakage checks, and worked-solution disclosure gating.

## Project Structure

```text
ThinkStep-AI/
├── frontend/   # React, Vite, Tailwind CSS, Lucide icons (Deploy: Vercel)
├── backend/    # Node.js, Express, @google/genai, Helmet, Zod, Vitest (Deploy: Render)
└── .gitignore
```

## Setup & Environment Variables

1. Copy environment templates:
   - `cp frontend/.env.example frontend/.env`
   - `cp backend/.env.example backend/.env`
2. Configure `backend/.env` (never commit `.env` or real API keys):
   - `PORT=5001`
   - `CLIENT_URL=http://localhost:5173` (comma-separated origins; supports trailing slashes and wildcards such as `https://*.vercel.app`)
   - `GEMINI_API_KEY=<your_gemini_api_key>`
   - `GEMINI_MODEL=gemini-3.1-flash-lite`
   - `OPENROUTER_API_KEY=<your_openrouter_api_key>`
   - `OPENROUTER_MODEL=openrouter/free`
   - `AI_PROVIDER_ORDER=gemini,openrouter`
   - `PROVIDER_COOLDOWN_MS=60000`
   - `TRANSIENT_COOLDOWN_MS=30000`
   - `CIRCUIT_FAILURE_THRESHOLD=2`
   - `GEMINI_TIMEOUT_MS=15000`
   - `OPENROUTER_TIMEOUT_MS=25000`
   - `SESSION_TTL_MS=1800000`
   - `MAX_SESSIONS=1000`
3. Install dependencies:
   - `cd frontend && npm install`
   - `cd backend && npm install`

## Run Locally & Test

- **Backend tests (Vitest, mocked providers):**
  ```bash
  cd backend && npm test
  ```
- **Backend dev / production server (`http://0.0.0.0:5001`):**
  ```bash
  cd backend && npm run dev   # or npm start
  ```
- **Frontend dev / build (`http://localhost:5173`):**
  ```bash
  cd frontend && npm run dev # or npm run build
  ```

## Backend API Contract

Base path: `/api`

- `GET /api/health` — Returns `{ status, service, aiConfigured, model, openrouterModel, providerOrder, geminiConfigured, openrouterConfigured, timestamp }`.
- `GET /api/concept` — Returns public Binary Search concept notes and practice problem (excludes private reference solution).
- `POST /api/session/start` — Creates a fresh session (`201 Created`).
- `POST /api/tutor/message` — Body `{ "sessionId": "<uuid>", "message": "<string>" }` (`200 OK`).
- `POST /api/tutor/solution` — Body `{ "sessionId": "<uuid>" }`; consumes 1 turn, reveals worked solution, and completes the session (`200 OK`).

### Standard Tutor Response Contract

```json
{
  "sessionId": "uuid",
  "turnCount": 1,
  "hintCount": 1,
  "maxHints": 2,
  "clarificationUsed": false,
  "status": "ACTIVE | COMPLETED",
  "responseType": "session_started | hint | clarification | redirect | summary | solution",
  "message": "...",
  "understandingLevel": "Demonstrated Understanding | Developing | Getting Started | null",
  "assessmentReason": "string | null",
  "nextStep": "string | null",
  "solution": null,
  "providerMode": "ai | fallback | system",
  "provider": "gemini | openrouter | fallback | system"
}
```

When `status === "COMPLETED"`, `demonstratedSkills` and `misconceptions` are also included; `solution` is included only when solution disclosure is authorized.

## Limitations

- **In-Memory Sessions:** Sessions live in process memory (`SessionStore`) with TTL (`SESSION_TTL_MS`) and bounded capacity (`MAX_SESSIONS`). Active sessions reset on restart/redeploy, and Render must run as a single instance unless an external store (e.g. Redis) is added.
- **Free Tier Quotas:** Live Gemini and OpenRouter free-tier quotas have per-minute and per-day limits; once exhausted, the circuit breaker cools down the provider and serves the rule-based fallback until reset.

## Deployment

- **Frontend (Vercel):** Root directory `frontend`, build command `npm run build`, output directory `dist`. Set `VITE_API_URL` to your Render backend URL.
- **Backend (Render):** Root directory `backend`, build command `npm install`, start command `npm start`. Listens on `0.0.0.0:$PORT`. Set `NODE_ENV=production`, `CLIENT_URL`, `GEMINI_API_KEY`, `GEMINI_MODEL=gemini-3.1-flash-lite`, `OPENROUTER_API_KEY`, and `OPENROUTER_MODEL=openrouter/free`.
