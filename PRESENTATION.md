# LinguaCoach – Project Presentation Guide (Hinglish)

Ye guide **final code** ke basis par banayi gayi hai, taaki panel demo aur viva me sab kuch honestly aur clearly explain kar sako.

---

## 1. Problem Statement
Aajkal language learning apps me ya to sirf word lists hoti hain, ya sirf chat — learners apni galtiyon ka clear reason aur consistent review schedule miss kar dete hain. **LinguaCoach** ek single workspace me AI chat feedback, grammar mistake log, photo translation, structured lessons, quizzes aur server-side SM-2 flashcards provide karta hai.

---

## 2. Main Features
- **AI Coach (`/ai-coach`)**: Last 10 messages ki history yaad rakhta hai, structured JSON feedback (reply, correction, explanation, natural phrasing, tip, scores) deta hai, 3 personalities (`Friendly Buddy`, `Strict Teacher`, `Cyberpunk Mentor`), image upload (real MIME type), aur browser voice input/output.
- **Photo Translator (`/object-detection`)**: Camera capture, photo upload ya sketch draw karke object ka naam, pronunciation, example sentence aur interactive quiz deta hai. Tab ya page chhodne par camera tracks automatically stop ho jaate hain.
- **Learn (`/learn`)**: Word of the day, grammar tip, practice dialogue, vocabulary list, quick check, aur one-time lesson completion (+20 XP).
- **Flashcards (`/flashcards`)**: Flip cards with keyboard shortcuts (`Space`, `1/2/3`, arrow keys) aur **server-side SM-2** scheduling.
- **Quiz (`/quiz`)**: Multiple-choice quiz backend par grade hota hai aur real score, XP aur streak save karta hai.
- **Progress (`/progress`)**: MongoDB se real XP, level, IST streak, activity counts, skill breakdown, grammar mistake log aur PDF export.
- **Leaderboard (`/leaderboard`)**: Total XP ke hisaab se ranking.
- **Waitlist (`/join-beta`)**: Entries DB me save hoti hain (koi fake email claim nahi).

---

## 3. Architecture
```
React 19 + Vite + Tailwind v4  (Frontend)
        │  REST API + Bearer JWT
        ▼
Express 5 API  (Backend)
  ├── Auth + Validation + Rate Limit + CORS
  ├── Gemini Service (@google/genai + GEMINI_MODEL)
  ├── SM-2 & IST Streak Utils
  └── Progress Helper (single source of truth for XP/streak)
        │
        ▼
MongoDB (Mongoose ODM)
```

---

## 4. Ek Chat Message ka Data Flow
1. User `AIChat.jsx` me message (aur optional image/voice) bhejta hai.
2. Frontend `POST /api/ai/chat` ko `prompt`, `imageBase64`, **real `imageMimeType`**, `language`, `personality`, `mode` aur **last 10 messages** `history` ke saath Bearer JWT header me bhejta hai.
3. `verifyToken` middleware JWT check karta hai aur `aiLimiter` rate limit apply karta hai.
4. `aiController.js` user profile aur `Progress` (recent 3 mistakes) MongoDB se fetch karta hai.
5. `geminiService.js` `@google/genai` SDK aur `process.env.GEMINI_MODEL` (`gemini-3.1-flash-lite`) se **strict JSON** output maangta hai.
6. Response parse karke `recordLearningActivity()` **single source of truth** `Progress` doc update karta hai: XP (+10), IST streak, skill rolling average, aur agar `hasCorrection: true` ho to mistake log. Fir `User` me XP/streak mirror karta hai leaderboard ke liye.
7. Frontend structured reply, correction card, natural phrasing, tip, scores aur retryable error state render karta hai.

---

## 5. Database Models (`backend/models/`)
- **User**: `name`, `email`, `password` (bcrypt hashed), `nativeLanguage`, `targetLanguage`, `proficiencyLevel`, `role` (`user`/`admin`), mirrored `totalXP`, `streak`, `lastActiveDate`.
- **Progress**: Single source of truth — `user`, `targetLanguage`, `totalXP`, `level`, `currentStreak`, `longestStreak`, `lastStudyDate`, `stats`, `averageScores`, `skills`, `pastMistakes`, `activityLog`.
- **Lesson & UserLessonProgress**: Daily lesson content (`wordOfTheDay`, `grammarTip`, `practiceDialogue`, `miniQuiz`, `vocabulary`) aur user completion tracking.
- **Flashcard & UserFlashcardProgress**: Cards aur per-user SM-2 state (`repetitions`, `easeFactor`, `interval`, `nextReviewDate`, `status`).
- **Quiz & UserQuizResult**: Quiz questions aur graded attempts.
- **Registration (`joinwait.js`)**: Waitlist entries (`firstName`, `lastName`, `age`, `grade`).

---

## 6. SM-2 Algorithm Kaise Kaam Karta Hai? (`backend/utils/sm2.js`)
- Frontend sirf `{ cardId, quality }` bhejta hai (`0–5` integer, e.g. Hard=1, Good=3, Easy=5).
- Server validate karta hai aur next schedule calculate karta hai:
  - Agar `quality >= 3` (yaad raha):
    - Rep 0 → `interval = 1 day`
    - Rep 1 → `interval = 6 days`
    - Rep >= 2 → `interval = round(previousInterval * easeFactor)`
    - `repetitions += 1`
  - Agar `quality < 3` (bhool gaye):
    - `repetitions = 0`, `interval = 1 day`
  - `easeFactor` update hota hai (minimum `1.3`).
  - `nextReviewDate = today + interval days`.

---

## 7. 3-Minute Demo Script
1. **0:00–0:30 (Home & Signup/Login)**: Clean UI dikhao, no fake claims. Login ya signup karke target language select karo.
2. **0:30–1:15 (AI Coach)**: Ek galti wala sentence bhejo (e.g. `"I goes to school yesterday"`). Correction card, explanation, tip aur scores dikhao. Personality switch karke `Cyberpunk Mentor` dikhao.
3. **1:15–1:45 (Photo Translator)**: Sketch tab me simple drawing (e.g. apple/house) draw karke analyze karo — translation, example aur quick quiz dikhao. Note karo ki tab switch pe camera off ho jaata hai.
4. **1:45–2:20 (Flashcards + Quiz)**: Flashcard keyboard `Space` se flip karo, `3` (Easy) dabao aur next review interval dikhao. Quiz attempt submit karo.
5. **2:20–3:00 (Progress + Leaderboard + Security)**: Progress page me real XP, IST streak, aur AI Coach se aayi grammar mistake dikhao. PDF export karo. Security summary batao (admin-only refresh/registrations, rate limits, server SM-2).

---

## 8. 15 Viva Questions with Answers

1. **Aapne kaunsa stack use kiya hai?**  
   React 19 + Vite + Tailwind v4 frontend, Express 5 + Mongoose (MongoDB) backend, JWT auth, aur Google Gemini API (`@google/genai`).
2. **Retired Gemini model ka issue kaise fix kiya?**  
   Purana `@google/generative-ai` SDK hata kar `@google/genai` pe migrate kiya aur ek shared `geminiService.js` banaya jo `GEMINI_MODEL` env variable (`gemini-3.1-flash-lite`) read karta hai.
3. **AI se plain text ki jagah JSON kyu maanga?**  
   Emoji regex parsing fragile hoti hai. `responseMimeType: 'application/json'` ke saath structured fields (`reply`, `correction`, `explanation`, `scores`) reliably parse aur save hote hain.
4. **Chat me roleplay memory kaise kaam karti hai?**  
   Frontend last 10 messages `history` array me bhejta hai jo Gemini ke multi-turn `contents` format (`user`/`model`) me convert hote hain.
5. **XP drift problem kaise solve kiya?**  
   `Progress` collection ko single source of truth banaya (`recordLearningActivity`). `User` par `totalXP` aur `streak` sirf mirror hote hain leaderboard reads ke liye.
6. **Streak timezone problem kaise handle kiya?**  
   `Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata' })` se IST calendar date (`YYYY-MM-DD`) nikal kar exact day gap (`0`, `1`, `>1`) calculate hota hai.
7. **SM-2 server par kyu shift kiya?**  
   Taaki client manipulated `easeFactor`, `interval` ya fake review dates submit na kar sake. Server sirf `quality` (`0–5`) validate karke schedule compute karta hai.
8. **Paid AI routes ko abuse se kaise bachaya?**  
   `verifyToken` auth middleware + `express-rate-limit` (15 min window me 60 AI requests, 30 auth requests) + strict CORS aur 5MB body limit.
9. **Admin-only routes kaunse hain?**  
   `DELETE /api/features/refresh` aur `GET /api/registrations` — dono `verifyToken` + `requireAdmin` (`user.role === 'admin'`) se protected hain.
10. **API key ko kaise protect kiya?**  
    Keys `.env` me rehti hain (`.gitignore` me ignored), `.env.example` me sirf placeholders hain, aur koi partial key bhi console logs me print nahi hoti.
11. **Agar Gemini API fail ho ya quota khatam ho to kya hota hai?**  
    Fallback/placeholder data DB me **save nahi hota**. Backend clear error code/message (`429`, `502`, `503`, `504`) bhejta hai aur UI Retry button dikhata hai.
12. **Password security kaise ki?**  
    Minimum 8 characters backend aur frontend dono par validate hota hai, aur `bcryptjs` salt hash ke saath User pre-save hook me store hota hai.
13. **Bundle size kaise reduce kiya?**  
    `App.jsx` me saare page routes ko `React.lazy` aur `Suspense` ke through code-split kiya gaya hai.
14. **Accessibility ke liye kya kiya?**  
    Proper `<label htmlFor>`, icon buttons pe `aria-label`, minimum 14px readable contrast text, ErrorBoundary, aur flashcards pe full keyboard support.
15. **Testing kaise verify ki?**  
    `backend/tests/core.test.js` me `node --test` se auth validation, SM-2 calculation aur IST streak boundary tests likhe hain; plus frontend `npm run lint` aur `npm run build` zero errors ke saath verify kiye gaye hain.

---

## 9. Honest Limitations
- Live AI responses ke liye valid `GEMINI_API_KEY` aur active internet zaroori hai.
- Voice input/output browser ke Web Speech API support par depend karta hai.
- Waitlist sirf MongoDB me entry save karta hai; automated email service integrated nahi hai.
- Admin role ko MongoDB me manually `role: "admin"` set karna padta hai (public admin signup nahi hai).
