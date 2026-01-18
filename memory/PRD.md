# SoulGenie - AI-Powered Psychotherapy Platform
## Product Requirements Document

### Overview
SoulGenie is an advanced AI-powered mobile psychotherapy application that replaces traditional therapy sessions with personalized, AI-generated meditation experiences. The platform connects therapists with clients and uses psychological profiling to create deeply personalized therapeutic content delivered in the therapist's cloned voice.

### Core Architecture

#### 1. TherapeuticCloud - Silent Psychological Profiling
- **Asynchronous Analysis**: All client text/voice inputs are silently analyzed without immediate responses
- **Data Extraction**: AI identifies and stores:
  - Core values (what matters to the client)
  - Fears and anxieties
  - Limiting beliefs (self-imposed barriers)
  - Recurring themes
- **Privacy-First**: All data stored securely in MongoDB with client isolation

#### 2. Dual User Roles

##### Therapist Zone Features:
- **Dashboard**: Overview of active clients, pending reviews, and statistics
- **Settings Configuration**:
  - ElevenLabs API key setup
  - Voice ID configuration (for voice cloning)
  - Unique invite code generation
- **Client Management**: View all connected clients and their profiles
- **Manual Intervention Panel**: Review and respond to flagged messages
- **Crisis Detection Monitoring**: Notifications for urgent client messages

##### Client Zone Features:
- **Chat Interface**: 
  - Text and voice input modes
  - Silent AI listening (no immediate responses)
  - Message history
- **"Generate My Meditation" Feature**:
  - Creates personalized meditation scripts
  - Converts to audio using therapist's cloned voice
  - Based on accumulated psychological profile
- **Meditation Library**: Access to all generated meditations
- **Audio Player**: Play, pause, and replay meditations

### Technology Stack

#### Backend (FastAPI + Python)
- **Framework**: FastAPI for async API endpoints
- **Database**: MongoDB for document storage
- **AI Integration**: 
  - OpenAI GPT-4o via Emergent LLM key (text generation)
  - Emergency integrations library for LLM access
- **Voice Synthesis**: ElevenLabs API for text-to-speech
- **Authentication**: Emergent Google OAuth integration

#### Frontend (Expo/React Native)
- **Framework**: Expo with React Native
- **Navigation**: Expo Router with file-based routing
- **State Management**: React Context API
- **Audio Playback**: expo-av for meditation audio
- **Storage**: AsyncStorage for session persistence
- **UI Components**: Custom components with Expo vector icons

### Key Features

#### 1. Silent AI Analysis Pipeline
```
Client Message → GPT-4o Analysis → Extract Insights → Update Profile → No Response to Client
```
- Prevents interruption of client's introspection process
- Builds comprehensive psychological profile over time
- Identifies patterns and themes across conversations

#### 2. Crisis Detection System
- **Keyword Scanning**: AI detects self-harm, suicide, severe depression mentions
- **Automatic Flagging**: Messages marked as "pending" for therapist review
- **Therapist Notification**: Real-time alerts for flagged content
- **Manual Override**: Therapist can send personalized responses

#### 3. Personalized Meditation Generation
**Process Flow**:
1. Client presses "Generate My Meditation"
2. Backend retrieves client's psychological profile
3. GPT-4o creates custom meditation script using:
   - Client's identified values
   - Specific fears and concerns
   - Limiting beliefs to address
   - Therapeutic metaphors tailored to client
4. Script converted to audio via ElevenLabs (therapist's voice)
5. Audio delivered as base64 to mobile app
6. Client can play meditation anytime

#### 4. Voice Cloning Integration
- **Setup**: Therapist uploads ~30 minutes of voice samples to ElevenLabs
- **Configuration**: API key and Voice ID stored in app settings
- **Usage**: All meditations generated in therapist's voice
- **Benefits**: Maintains therapeutic relationship and trust

### Data Models

#### Users Collection
```javascript
{
  user_id: string,
  email: string,
  name: string,
  picture: string,
  role: "client" | "therapist",
  therapist_id: string (for clients),
  created_at: datetime
}
```

#### Therapists Collection
```javascript
{
  user_id: string,
  elevenlabs_api_key: string,
  voice_id: string,
  invite_code: string (unique),
  created_at: datetime
}
```

#### Conversations Collection
```javascript
{
  conversation_id: string,
  client_id: string,
  therapist_id: string,
  messages: [
    {
      message_id: string,
      text: string,
      sender: "client" | "therapist" | "ai",
      timestamp: datetime,
      is_pending: boolean
    }
  ],
  psychological_profile: {
    values: string[],
    fears: string[],
    limiting_beliefs: string[],
    themes: string[],
    last_updated: datetime
  },
  created_at: datetime,
  updated_at: datetime
}
```

#### Meditations Collection
```javascript
{
  meditation_id: string,
  client_id: string,
  script: string (full meditation text),
  audio_base64: string (audio file),
  duration: float,
  created_at: datetime
}
```

#### Pending Reviews Collection
```javascript
{
  review_id: string,
  client_id: string,
  message_id: string,
  message_text: string,
  reason: string (crisis reason),
  status: "pending" | "reviewed" | "responded",
  therapist_response: string,
  created_at: datetime,
  resolved_at: datetime
}
```

### API Endpoints

#### Authentication
- `POST /api/auth/exchange-session` - Exchange session_id for token
- `GET /api/auth/me` - Get current user
- `POST /api/auth/logout` - Logout user
- `POST /api/auth/join-therapist` - Client joins therapist via invite code

#### Therapist Endpoints
- `POST /api/therapist/register` - Register as therapist
- `GET /api/therapist/settings` - Get therapist settings
- `PUT /api/therapist/settings` - Update ElevenLabs config
- `GET /api/therapist/clients` - Get all clients
- `GET /api/therapist/pending-reviews` - Get flagged messages
- `POST /api/therapist/respond` - Send response to flagged message

#### Client/Chat Endpoints
- `POST /api/chat/message` - Send message (silent processing)
- `GET /api/chat/messages` - Get conversation history
- `POST /api/meditation/generate` - Generate personalized meditation
- `GET /api/meditation/history` - Get all meditations

### Security & Privacy

#### Data Protection
- All psychological data encrypted in MongoDB
- Client isolation enforced at database level
- Session tokens with 7-day expiry
- HTTPS-only communication

#### Crisis Protocol
1. AI detects crisis keywords
2. Message immediately flagged
3. Therapist notified
4. AI response blocked until manual review
5. Therapist provides appropriate intervention

### User Flows

#### Therapist Onboarding
1. Sign in with Google
2. Register as therapist
3. Configure ElevenLabs (API key + Voice ID)
4. Receive unique invite code
5. Share invite code with clients

#### Client Onboarding
1. Sign in with Google
2. Enter therapist's invite code
3. Connected to therapist's practice
4. Start chatting

#### Therapy Session (Client)
1. Open chat interface
2. Share thoughts/feelings via text/voice
3. AI silently analyzes and profiles
4. Continue sharing over multiple sessions
5. Press "Generate My Meditation"
6. Listen to personalized meditation in therapist's voice

#### Crisis Intervention (Therapist)
1. Receive notification of flagged message
2. Review pending message and context
3. Read crisis reason identified by AI
4. Craft appropriate therapeutic response
5. Send response to client
6. Message delivered as if from AI but contains therapist's words

### Future Enhancements
- Real-time voice input processing
- Multi-language support
- Progress tracking and analytics
- Integration with wearable devices
- Group therapy sessions
- Therapist-to-therapist consultation
- Client progress reports
- Meditation effectiveness tracking

### Technical Requirements

#### Environment Variables
**Backend (.env)**:
```
MONGO_URL=mongodb://localhost:27017
DB_NAME=test_database
EMERGENT_LLM_KEY=sk-emergent-xxxxx
```

**Frontend (.env)**:
```
EXPO_PUBLIC_BACKEND_URL=https://yourapp.preview.emergentagent.com
```

#### Required API Keys (User-Provided)
- **ElevenLabs API Key**: For voice synthesis (therapist provides)
- **ElevenLabs Voice ID**: For voice cloning (therapist provides)
- **Emergent LLM Key**: Auto-configured (system-provided)

### Testing Strategy
1. **Backend API Testing**: Test all endpoints with curl
2. **Frontend Flow Testing**: Test auth, role selection, chat, meditation generation
3. **Audio Playback Testing**: Verify audio generation and playback
4. **Crisis Detection Testing**: Test flagging mechanism
5. **Integration Testing**: End-to-end therapist-client flow

### Deployment Notes
- Mobile app runs on iOS, Android, and Web
- Backend requires Python 3.11+
- MongoDB 5.0+
- Redis for session management (future)
- CDN for audio file delivery (future optimization)

---

**Document Version**: 1.0  
**Last Updated**: 2025-01-XX  
**Status**: MVP Complete
