# LinguaCoach – AI Language Learning Coach

A full-stack college mini-project for practicing languages with AI conversation coaching, grammar corrections, photo translation, lessons, quizzes, and server-side SM-2 spaced repetition flashcards.

## Features

- **AI Coach (`/ai-coach`)**: Chat with conversation history (last 10 messages), structured JSON grammar corrections & explanations, 3 distinct personalities (`Friendly Buddy`, `Strict Teacher`, `Cyberpunk Mentor`), image attachments with real MIME type validation, and browser voice input/output.
- **Photo Translator (`/object-detection`)**: Capture via camera, upload a photo, or draw a sketch to learn vocabulary, pronunciation, example sentences, and an interactive quick quiz. Stops the camera stream automatically when leaving the tab or page.
- **Learn (`/learn`)**: Structured daily lesson with word of the day, grammar tip, practice dialogue, key vocabulary, and check questions.
- **Flashcards (`/flashcards`)**: Flip cards with keyboard shortcuts (`Space`, `1/2/3`, arrow keys) and **server-side SuperMemo SM-2** scheduling.
- **Quiz (`/quiz`)**: Multiple-choice quizzes graded and saved on the backend with XP and streak updates.
- **Progress (`/progress`)**: Real MongoDB stats (XP, level, IST daily streak, activity counts, skill averages, grammar mistake log) plus PDF export.
- **Leaderboard (`/leaderboard`)**: Learners ranked by canonical XP.
- **Auth & Profile**: JWT auth with 8+ character password validation, rate limiting, restricted CORS, and unified language preferences synced across all pages.

## Architecture

```mermaid
flowchart LR
    UI["React 19 + Vite + Tailwind v4"] -->|"REST + Bearer JWT"| API["Express 5 API"]
    API -->|"Mongoose ODM"| DB[("MongoDB")]
    API -->|"@google/genai SDK"| Gemini["Google Gemini API (GEMINI_MODEL)"]
```

## Setup Steps

### 1. Backend
```bash
cd backend
npm install
cp .env.example .env
# Edit backend/.env with your MONGO_URI, JWT_SECRET, FRONTEND_URL, GEMINI_API_KEY, GEMINI_MODEL
npm run dev
```

### 2. Frontend
```bash
cd frontend
npm install
cp .env.example .env
# Set VITE_BACKEND_URL=http://localhost:5000
npm run dev
```

### 3. Tests, Lint, and Build
```bash
# Backend unit tests (auth validation, SM-2, IST streak)
cd backend && npm test

# Frontend lint & production build
cd frontend && npm run lint && npm run build
```

## API Endpoints

| Method | Path | Auth | Description |
| --- | --- | --- | --- |
| `GET` | `/api/health` | Public | Health check |
| `POST` | `/api/auth/register` | Public (rate-limited) | Create account (min 8-char password) |
| `POST` | `/api/auth/login` | Public (rate-limited) | Log in and receive JWT |
| `GET` | `/api/auth/profile` | User JWT | Get user profile + canonical XP/streak |
| `PUT` | `/api/auth/profile` | User JWT | Update profile / languages / password |
| `POST` | `/api/ai/chat` | User JWT (rate-limited) | Structured JSON chat with last 10 messages |
| `POST` | `/api/object-detection/detect` | User JWT (rate-limited) | Identify objects from photo + quiz |
| `POST` | `/api/object-detection/analyze-drawing` | User JWT (rate-limited) | Guess sketch + vocabulary + quiz |
| `GET` | `/api/features/lesson?lang=...` | User JWT (rate-limited) | Fetch or generate daily lesson |
| `POST` | `/api/features/lessons/complete` | User JWT | Mark lesson complete (+20 XP once) |
| `GET` | `/api/features/flashcards?lang=...` | User JWT (rate-limited) | Fetch or generate flashcards |
| `POST` | `/api/features/flashcards/review` | User JWT | Server-side SM-2 review + XP/streak |
| `GET` | `/api/features/quiz?lang=...` | User JWT (rate-limited) | Fetch or generate quiz |
| `POST` | `/api/features/quiz/submit` | User JWT | Grade and record quiz attempt |
| `GET` | `/api/features/progress?lang=...` | User JWT | Fetch canonical user progress |
| `GET` | `/api/features/leaderboard` | Public | Top learners ranked by XP |
| `DELETE` | `/api/features/refresh?lang=...` | Admin JWT | Clear cached content for a language |
| `POST` | `/api/preregister` | Public | Join waitlist (stored in MongoDB) |
| `GET` | `/api/registrations` | Admin JWT | View all waitlist entries |

## Honest Limitations

- AI features (chat, photo translation, fresh lessons/quizzes/flashcards) require a valid `GEMINI_API_KEY` and internet access; quota exhaustion returns a clear error with Retry instead of saving placeholder data.
- Voice input/output relies on browser Web Speech API support (works best in Chrome/Edge).
- Waitlist signup stores entries in MongoDB only; no automated confirmation emails are sent.
- Admin role (`role: 'admin'`) must be assigned directly in MongoDB (no public admin signup).
- PDF export includes real stored stats and activity counts, not AI-predicted CEFR certifications.
