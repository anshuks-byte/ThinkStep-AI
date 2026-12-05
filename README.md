# ThinkStep-AI

Adaptive Socratic AI learning companion for the Prompt War hackathon, built with a React + Vite + Tailwind CSS frontend and a Node.js + Express + Google Gemini API backend.

## Project Structure

```text
ThinkStep-AI/
├── frontend/   # React, Vite, JavaScript, Tailwind CSS (Deploy: Vercel)
├── backend/    # Node.js, Express, @google/genai, Helmet, Zod, Vitest (Deploy: Render)
└── .gitignore
```

## Setup & Environment Variables

1. Copy environment templates:
   - `cp frontend/.env.example frontend/.env`
   - `cp backend/.env.example backend/.env`
2. Configure `backend/.env` (never commit `.env` or real API keys):
   - `PORT=5001`
   - `CLIENT_URL=http://localhost:5173` (comma-separated origins supported)
   - `GEMINI_API_KEY=<your_real_gemini_api_key>`
   - `GEMINI_MODEL=gemini-4-hydrogen` (or your verified model)
   - `GEMINI_TIMEOUT_MS=15000`
   - `SESSION_TTL_MS=1800000`
   - `MAX_SESSIONS=1000`
3. Install dependencies:
   - `cd frontend && npm install`
   - `cd backend && npm install`

## Run Locally & Test

- **Backend tests (mocked Gemini provider):**
  ```bash
  cd backend && npm test
  ```
- **Backend dev server** (`http://0.0.0.0:5001`):
  ```bash
  cd backend && npm run dev
  ```
- **Backend production start (Render):**
  ```bash
  cd backend && npm start
  ```
- **Frontend dev server** (`http://localhost:5173`):
  ```bash
  cd frontend && npm run dev
  ```

## Backend API Contract (For Frontend Phase)

Base path: `/api`

- `GET /api/health`
  - Returns `{ status, service, aiConfigured, model, timestamp }`.
- `GET /api/concept`
  - Returns `{ concept: { id, title, learningObjective, learningNotes, practiceProblem: { array, target, requirements } } }`.
  - Excludes the private reference solution.
- `POST /api/session/start`
  - Creates a fresh session (`201 Created`) using the standard response contract below.
- `POST /api/tutor/message`
  - Request body: `{ "sessionId": "<uuid>", "message": "<string, empty allowed>" }`
  - Returns `200 OK` with the standard response contract.
- `POST /api/tutor/solution`
  - Request body: `{ "sessionId": "<uuid>" }`
  - Consumes 1 turn, reveals the worked solution, assigns understanding level, and ends the session (`200 OK`).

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
  "solution": {
    "target": 31,
    "finalIndex": 5,
    "inspectedElements": 3,
    "searchSuccessful": true,
    "iterations": [
      {
        "iteration": 1,
        "low": 0,
        "high": 8,
        "mid": 4,
        "midValue": 23,
        "comparison": "31 > 23",
        "decision": "Update low = mid + 1 = 5",
        "explanation": "..."
      }
    ]
  },
  "providerMode": "ai | fallback | system"
}
```

Note: `understandingLevel`, `assessmentReason`, `nextStep`, and `solution` are `null` while `status === "ACTIVE"` (and `solution` is only populated when solution disclosure is authorized).

### Error Responses

Consistent error payload: `{ "error": { "code": "...", "message": "..." } }`
- `400 VALIDATION_ERROR | INVALID_JSON | SESSION_COMPLETED`
- `403 CORS_FORBIDDEN`
- `404 SESSION_NOT_FOUND | NOT_FOUND`
- `409 SESSION_BUSY` (concurrent request on same `sessionId`)
- `410 SESSION_EXPIRED`
- `413 PAYLOAD_TOO_LARGE`
- `429 RATE_LIMIT_EXCEEDED`
- `503 AI_NOT_CONFIGURED` (in `production` if `GEMINI_API_KEY` is missing/placeholder)

## In-Memory Session Limitations

- Sessions are stored in process memory (`SessionStore`) with a bounded capacity (`MAX_SESSIONS`) and TTL (`SESSION_TTL_MS`).
- All active sessions are lost on server restart, redeploy, or crash.
- There is no multi-instance synchronization; Render deployment must run as a single instance unless an external store (e.g., Redis) is added later.

## Deployment

- **Frontend (Vercel):** Root directory `frontend`, build command `npm run build`, output directory `dist`. Set `VITE_API_URL` to your Render backend URL.
- **Backend (Render):** Root directory `backend`, build command `npm install`, start command `npm start`. Listens on `process.env.PORT` bound to `0.0.0.0`. Set `CLIENT_URL`, `GEMINI_API_KEY`, and `GEMINI_MODEL` in Render environment variables.
