# SoulGenie - AI-Powered Psychotherapy Platform

## Overview
SoulGenie is a sophisticated mobile application that revolutionizes psychotherapy by combining AI-powered psychological analysis with personalized meditation generation, delivered in the therapist's cloned voice.

## 🎯 Key Features

### For Therapists
- **Voice Cloning Integration**: Configure ElevenLabs to use your own voice
- **Client Management**: Track all clients connected to your practice
- **Crisis Detection**: Automatic flagging of concerning messages
- **Manual Intervention**: Review and respond to flagged client messages
- **Unique Invite Codes**: Securely onboard clients
- **Dashboard Analytics**: Overview of practice statistics

### For Clients
- **Silent AI Listening**: Share thoughts without immediate responses
- **Psychological Profiling**: AI builds your therapeutic profile over time
- **Personalized Meditations**: Generate meditations based on your unique profile
- **Therapist's Voice**: Hear meditations in your therapist's actual voice
- **Message History**: Access past conversations
- **Meditation Library**: Replay any generated meditation

## 🏗️ Architecture

### TherapeuticCloud System
- Silently analyzes every client message
- Extracts: values, fears, limiting beliefs, themes
- No immediate responses to preserve introspection
- Builds comprehensive psychological profile

### Crisis Detection
- AI scans for self-harm, suicide, depression keywords
- Automatically flags concerning messages
- Notifies therapist for manual review
- Blocks AI responses until human intervention

### Meditation Generation Pipeline
1. Client presses "Generate My Meditation"
2. AI retrieves psychological profile
3. GPT-4o creates personalized script
4. ElevenLabs converts to audio (therapist's voice)
5. Delivered to client's device

## 🚀 Quick Start

### Prerequisites
- ElevenLabs Account (for therapists)
- ElevenLabs API Key
- Voice ID from voice cloning

### Therapist Setup
1. Sign in with Google
2. Register as therapist
3. Navigate to Settings
4. Enter ElevenLabs API Key
5. Enter Voice ID
6. Share your unique invite code with clients

### Client Setup
1. Sign in with Google
2. Enter therapist's invite code
3. Start chatting
4. Generate meditations after building profile

## 💻 Technology Stack

### Backend
- **Framework**: FastAPI (Python)
- **Database**: MongoDB
- **AI**: OpenAI GPT-4o (via Emergent LLM key)
- **Voice**: ElevenLabs API
- **Auth**: Emergent Google OAuth

### Frontend
- **Framework**: Expo/React Native
- **Navigation**: Expo Router
- **Audio**: expo-av
- **State**: React Context API

## 📱 Screens

### Auth Flow
- Login with Google
- Role selection (Therapist/Client)
- Therapist registration
- Client invite code entry

### Therapist Zone
- Dashboard with stats
- Settings (ElevenLabs config)
- Client list
- Pending reviews

### Client Zone
- Chat interface
- Meditation generator
- Meditation history
- Profile/settings

## 🔐 Security & Privacy
- All data encrypted in MongoDB
- Client isolation at database level
- Session-based authentication (7-day expiry)
- HTTPS-only communication
- Crisis detection with human oversight

## 📦 API Endpoints

### Authentication
- `POST /api/auth/exchange-session`
- `GET /api/auth/me`
- `POST /api/auth/logout`
- `POST /api/auth/join-therapist`

### Therapist
- `POST /api/therapist/register`
- `GET /api/therapist/settings`
- `PUT /api/therapist/settings`
- `GET /api/therapist/clients`
- `GET /api/therapist/pending-reviews`
- `POST /api/therapist/respond`

### Client
- `POST /api/chat/message`
- `GET /api/chat/messages`
- `POST /api/meditation/generate`
- `GET /api/meditation/history`

## 🎨 Design Philosophy
- **Dark Theme**: Calming, therapeutic aesthetic
- **Minimal UI**: Focus on content, not chrome
- **Touch-Friendly**: Large touch targets (44px+)
- **Gesture-Based**: Natural mobile interactions
- **Accessible**: High contrast, clear typography

## 📊 Data Models

### Users
- user_id, email, name, picture
- role (therapist/client)
- therapist_id (for clients)

### Conversations
- messages array
- psychological_profile object
  - values, fears, limiting_beliefs, themes

### Meditations
- script (full text)
- audio_base64
- client_id

### Pending Reviews
- message_text
- reason (crisis type)
- status (pending/responded)
- therapist_response

## 🌐 URLs
- **App**: https://soulgenie.preview.emergentagent.com
- **API**: https://soulgenie.preview.emergentagent.com/api

## 🛠️ Development

### Backend
```bash
cd /app/backend
pip install -r requirements.txt
uvicorn server:app --reload --host 0.0.0.0 --port 8001
```

### Frontend
```bash
cd /app/frontend
yarn install
yarn start
```

## 📝 Environment Variables

### Backend (.env)
```
MONGO_URL=mongodb://localhost:27017
DB_NAME=test_database
EMERGENT_LLM_KEY=sk-emergent-xxxxx
```

### Frontend (.env)
```
EXPO_PUBLIC_BACKEND_URL=https://soulgenie.preview.emergentagent.com
```

## 🎯 Next Steps

### To Use the App
1. **Therapist**: Get ElevenLabs account, create voice clone, configure in app
2. **Client**: Get invite code from therapist, start chatting
3. **Generate**: After several chat sessions, generate first meditation

### Future Enhancements
- Real-time voice input
- Multi-language support
- Progress tracking
- Wearable device integration
- Group therapy sessions
- Analytics dashboard

## 📖 Documentation
See `/app/memory/PRD.md` for complete product requirements documentation.

## 🤝 Support
For technical issues or questions, please refer to the PRD or contact support.

---

**Built with ❤️ using Expo, FastAPI, OpenAI GPT-4o, and ElevenLabs**
