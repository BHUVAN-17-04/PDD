# GrammApp — Village Issue Reporting Platform

GrammApp is a professional, user-friendly civic issue reporting platform designed primarily for village residents. It enables users to report public infrastructure or public-service problems (like potholes, broken streetlights, water leaks, and hanging electric cables) using AI image analysis, automatically draft formal complaint letters, collect accurate GPS coordinates, and submit reports to the responsible local authority.

---

## 🚀 Quick Command Reference

### 🌐 1. Running the Web Application

To run the web interface on your local machine:

1. Open PowerShell or Terminal and navigate to the project root directory:
   ```bash
   cd C:\Users\varap\Desktop\grammapp
   ```

2. Install dependencies (first time setup):
   ```bash
   npm install
   ```

3. Launch the web development server:
   ```bash
   npm run web
   ```
   *Or run offline to bypass network proxies:*
   ```bash
   npx expo start --web --offline
   ```

4. Open your browser and go to:
   👉 **[http://localhost:8081](http://localhost:8081)**

---

### 🐍 2. Running the Python FastAPI AI Backend

To run the AI processing backend server:

1. Open a new terminal window and navigate to the `backend` directory:
   ```bash
   cd C:\Users\varap\Desktop\grammapp\backend
   ```

2. Create a virtual environment (first time setup):
   ```bash
   python -m venv venv
   ```

3. Activate the virtual environment & install requirements:
   - **Windows (PowerShell):**
     ```powershell
c     .\venv\Scripts\activate
     pip install -r requirements.txt
     ```
   - **macOS / Linux:**
     ```bash
     source venv/bin/activate
     pip install -r requirements.txt
     ```

4. *(Optional)* Set your Google Gemini API Key:
   - **Windows (PowerShell):**
     ```powershell
     $env:GEMINI_API_KEY="AIzaSyYourGeminiApiKey"
     ```
   - **macOS / Linux:**
     ```bash
     export GEMINI_API_KEY="AIzaSyYourGeminiApiKey"
     ```
   *(If not set, the backend will automatically use the built-in mock AI classifier)*

5. Start the FastAPI backend server using **uvicorn** (recommended):
   - **Windows (PowerShell):**
     ```powershell
     .\venv\Scripts\uvicorn main:app --reload --host 0.0.0.0 --port 8000
     ```
   - **macOS / Linux:**
     ```bash
    
     ```
   *Or alternatively using `python main.py`:*
   ```bash uvicorn main:app --reload --host 0.0.0.0 --port 8000
   python main.py
   ```

6. The backend server will be live at:
   👉 **[http://localhost:8000](http://localhost:8000)** (Health check: `http://localhost:8000/health`)

---

## 🛠 Technology Stack

### Frontend Application
- **Framework:** React Native with Expo (SDK 57)
- **Routing:** Expo Router (file-based navigation stack)
- **Language:** TypeScript
- **Web Build:** React Native Web (fully responsive desktop/tablet splits)
- **Permissions & Sensors:** Expo Camera, Expo Location, Expo Image Picker
- **Storage:** Expo Secure Store (auth sessions) & AsyncStorage (offline drafts)
- **PDF Generation:** Expo Print & Expo Sharing
- **Mapping:** `react-native-maps` (Mobile) and `Leaflet.js + OpenStreetMap` (Web iframe)
- **Forms:** React Hook Form & Zod

### Supabase Backend (Auth, Database & Real-time)
- **Authentication:** Passwordless Mobile OTP sign-in
- **Database:** PostgreSQL with Row Level Security (RLS) policies
- **Real-time:** Real-time table updates for complaint tracking
- **Storage:** Storage buckets for profile photos and complaint media

### AI Image Analysis Backend
- **Framework:** Python FastAPI
- **Model:** Google Gemini 1.5 Flash (structured JSON output schema)
- **Image Processing:** PIL (Pillow)

---

## 📂 Project Directory Structure

```text
grammapp/
├── app/                  # Expo Router Page Stack
│   ├── _layout.tsx       # Root layout wrapping AppProvider context
│   ├── index.tsx         # Core entry guard checking session & onboarding
│   ├── onboarding/
│   │   └── index.tsx     # Three-slide onboarding slider
│   ├── auth/
│   │   ├── login.tsx     # Mobile number login page
│   │   └── verify.tsx    # 6-digit OTP verification page
│   ├── profile-setup/
│   │   └── index.tsx     # User registration address capture
│   ├── (tabs)/           # Main Application Tab Routes
│   │   ├── _layout.tsx   # Responsive bottom tab & sidebar shell
│   │   ├── home.tsx      # Dashboard with stats, shortcuts, & instructions
│   │   ├── report.tsx    # Multi-step Report Issue wizard
│   │   ├── map.tsx       # Nearby village issue markers map
│   │   ├── complaints.tsx# Active complaints & offline drafts lists
│   │   └── profile.tsx   # User details and language configuration
│   ├── complaint/
│   │   └── [id].tsx      # Complaint details and history timeline
│   ├── notifications/
│   │   └── index.tsx     # Inbox for progress notification lists
│   └── emergency/
│       └── index.tsx     # Emergency contact calling shortcuts
├── components/           # Reusable Components
│   ├── ui/
│   │   ├── Button.tsx    # Premium styled buttons
│   │   ├── InputField.tsx# Input fields with errors and icons
│   │   ├── Badge.tsx     # Severity and status labels
│   │   └── VoiceButton.tsx# Voice speech-to-text recording modal
│   └── maps/
│       ├── MapComponent.tsx    # React Native Maps (iOS/Android)
│       └── MapComponent.web.tsx# OpenStreetMap Leaflet iframe (Web)
├── services/             # Core Helper Integrations
│   ├── supabase.ts       # Supabase Client config with SecureStore token cache
│   ├── authService.ts    # Authentication handlers with simulated fallback
│   ├── complaintService.ts# Complaints DB sync and local draft stores
│   ├── aiService.ts      # Endpoint calling and simulated rule-based engines
│   ├── locationService.ts # GPS coordinate fetching and reverse geocoding
│   └── pdfService.ts     # HTML to PDF letter compiler and share trigger
├── utils/
│   └── voiceAssistant.ts # TTS Speech Synthesis and STT recognition
├── translations/         # Multi-language JSON bundles
│   ├── en.json           # English strings
│   ├── te.json           # Telugu strings
│   ├── hi.json           # Hindi strings
│   └── ta.json           # Tamil strings
├── supabase/             # Database Setup assets
│   ├── migrations/
│   │   └── 20260805000000_init.sql # Database DDL, Views, and RLS policies
│   └── seed.sql          # Seed data containing AP Gram Panchayats
└── backend/              # Python FastAPI AI processing code
    ├── main.py           # FastAPI server script
    └── requirements.txt  # Python pip dependencies
```

---

## 🔒 Security & Row Level Security (RLS)

GrammApp enforces high data privacy and security checks:
- **Profiles Table:** Users can only view and update records matching their own authenticated `auth.uid()`.
- **Complaints Table:** Anyone can fetch list details for non-draft complaints in order to display markers on the map, but only the original reporter holds update privileges.
- **Privacy-Safe View:** To hide user contact numbers and house numbers, the map loads from the `privacy_safe_complaints` view, hiding the reporter's phone number, address line, and email.
- **AI Rate Limits:** Processing is secured behind the backend uvicorn server, isolating AI API keys away from public mobile bundles.
