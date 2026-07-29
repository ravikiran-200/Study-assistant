# AI Study Assistant

Turns study notes into flashcards + a quiz using Groq's AI.

## How to run it (2 terminals needed)

### 1. Get a free Groq API key
Go to https://console.groq.com, sign up, and create an API key.

### 2. Terminal 1 — start the backend

```
cd study-assistant
npm install
```

Copy `.env.example` to `.env`:

```
cp .env.example .env
```

Open `.env` and paste your real Groq key in place of `your_actual_groq_api_key_here`.

Then start it:

```
npm start
```

You should see `Server running on port 5000`. Leave this terminal open.

### 3. Terminal 2 — start the frontend

```
cd study-assistant/client
npm install
npm run dev
```

This prints a link like `http://localhost:3000` — open that in your browser.

### 4. Use it
Type or paste study notes into the box and click "Generate Assistant Tools." Flip through flashcards, take the quiz, and retry only the questions you got wrong.

## Requirements
- Node.js installed (v18 or newer): https://nodejs.org
- A free Groq API key
### 5. AI used 
- Claude ,Gemini to understanding the code
### 6. Deployed Link 
- https://studyassista.netlify.app/
