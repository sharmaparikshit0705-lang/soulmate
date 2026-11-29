# SoulMate AI

An empathetic, multilingual mental-wellness companion built with **Google Gemini** (`gemini-2.5-flash`), available as a web app, PWA, and native Android app (Capacitor).

## Key Features
- **Empathetic AI Companion (11 Indian Languages):** Chats naturally like a warm friend in English, Hinglish, Hindi, Tamil, Telugu, Kannada, Malayalam, Bengali, Marathi, Gujarati, and Punjabi with persistent in-chat language switching.
- **Voice Notes & Live Call with SoulMate:** Hands-free live voice calls with an animated orb, captions, and selectable **Female / Male** voices.
- **Live Camera Emotion Detection:** Real-time facial emotion analysis via Google Gemini Vision (with offline fallback) inside Live Call and the Mood tracker.
- **Chill Zone (Mood-Lifting Activities):** Play **Chess**, **Carrom**, **Tic-Tac-Toe**, **Stress Bubble Pop**, and **Would You Rather** with SoulMate, or **Watch Instagram Reels & YouTube Shorts Together** with live screen sharing.
- **Verified Psychiatrist Marketplace & Consent Gate:** Certificate-verified psychiatrist onboarding, appointment booking, and consent-gated pre-session mood/summary reports.
- **Built-in Crisis Safety:** Deterministic crisis & harm-to-others detection with immediate helpline resources (Tele-MANAS `14416`, KIRAN, `112`).

---

## Setup & Run Locally

### Prerequisites
- **Node.js** `>= 18` (`npm` included)
- Optional: a **Google Gemini API key** (`GEMINI_API_KEY`) for live Gemini chat, Vision emotion detection, and screen-share reactions (runs with a built-in rule engine if not set).

### 1. Clone & Install
```bash
git clone https://github.com/sharmaparikshit0705-lang/soulmate.git
cd soulmate/sm-full
npm install
```

### 2. Configure Environment (Optional)
```bash
cp .env.example .env
# Edit .env and add your GEMINI_API_KEY if desired
```

### 3. Start the Server
```bash
npm start
```
Open **http://localhost:4000** in your browser.

### 4. Run Tests
```bash
npm test
```

### Demo Accounts
| Role | Phone | Password |
| :--- | :--- | :--- |
| **User** | `9000000002` | `demo123` |
| **Psychiatrist** | `9000000001` | `demo123` |
| **Admin** | `9000000000` | `demo123` |

---

## Deploy to Google Cloud Run
```bash
gcloud run deploy soulmate-ai \
  --source . \
  --region asia-south1 \
  --allow-unauthenticated \
  --set-env-vars "GEMINI_MODEL=gemini-2.5-flash"
```

## Build Android APK
```bash
cd sm-full
npx cap sync android
cd android
./gradlew assembleDebug
```
The debug APK is generated at `sm-full/android/app/build/outputs/apk/debug/app-debug.apk`.
