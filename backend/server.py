from fastapi import FastAPI, APIRouter, HTTPException, Request, Response, Depends, Header
from fastapi.responses import JSONResponse
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
from pathlib import Path
from pydantic import BaseModel, Field
from typing import List, Optional, Dict, Any
import uuid
from datetime import datetime, timezone, timedelta
import httpx
from emergentintegrations.llm.chat import LlmChat, UserMessage
from elevenlabs.client import ElevenLabs
import base64
import io
import re

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# MongoDB connection
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

# Create the main app without a prefix
app = FastAPI()

# Create a router with the /api prefix
api_router = APIRouter(prefix="/api")

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

# ================== MODELS ==================

class User(BaseModel):
    user_id: str
    email: str
    name: str
    picture: Optional[str] = None
    role: str = "client"  # "client" or "therapist"
    therapist_id: Optional[str] = None  # For clients linked to a therapist
    created_at: datetime

class SessionDataResponse(BaseModel):
    user_id: str
    email: str
    name: str
    picture: Optional[str] = None
    session_token: str

class Therapist(BaseModel):
    user_id: str
    elevenlabs_api_key: Optional[str] = None
    voice_id: Optional[str] = None
    invite_code: str
    created_at: datetime

class Message(BaseModel):
    message_id: str
    text: str
    sender: str  # "client" or "ai"
    timestamp: datetime
    is_pending: bool = False  # Flagged for therapist review

class PsychologicalProfile(BaseModel):
    values: List[str] = []
    fears: List[str] = []
    limiting_beliefs: List[str] = []
    themes: List[str] = []
    last_updated: datetime

class Conversation(BaseModel):
    conversation_id: str
    client_id: str
    messages: List[Message] = []
    psychological_profile: PsychologicalProfile
    created_at: datetime
    updated_at: datetime

class Meditation(BaseModel):
    meditation_id: str
    client_id: str
    script: str
    audio_base64: str
    duration: Optional[float] = None
    created_at: datetime

class PendingReview(BaseModel):
    review_id: str
    client_id: str
    message_id: str
    message_text: str
    reason: str
    status: str = "pending"  # "pending", "reviewed", "responded"
    therapist_response: Optional[str] = None
    created_at: datetime
    resolved_at: Optional[datetime] = None

# ================== REQUEST/RESPONSE MODELS ==================

class ChatMessageRequest(BaseModel):
    text: str
    mode: str = "text"  # "text" or "voice"

class GenerateMeditationRequest(BaseModel):
    pass  # No params needed, uses client's psychological profile

class TherapistSettingsUpdate(BaseModel):
    elevenlabs_api_key: Optional[str] = None
    voice_id: Optional[str] = None

class TherapistResponseRequest(BaseModel):
    review_id: str
    response_text: str

# ================== AUTH HELPERS ==================

async def get_session_token(request: Request, authorization: Optional[str] = Header(None)) -> Optional[str]:
    """Extract session token from cookie or Authorization header"""
    # Try cookie first
    session_token = request.cookies.get("session_token")
    if session_token:
        return session_token
    
    # Fallback to Authorization header
    if authorization and authorization.startswith("Bearer "):
        return authorization.replace("Bearer ", "")
    
    return None

async def get_current_user(request: Request, authorization: Optional[str] = Header(None)) -> User:
    """Get current authenticated user"""
    session_token = await get_session_token(request, authorization)
    
    if not session_token:
        raise HTTPException(status_code=401, detail="Not authenticated")
    
    # Find session
    session = await db.user_sessions.find_one(
        {"session_token": session_token},
        {"_id": 0}
    )
    
    if not session:
        raise HTTPException(status_code=401, detail="Invalid session")
    
    # Check expiry with timezone-aware comparison
    expires_at = session["expires_at"]
    if expires_at.tzinfo is None:
        expires_at = expires_at.replace(tzinfo=timezone.utc)
    
    if expires_at < datetime.now(timezone.utc):
        raise HTTPException(status_code=401, detail="Session expired")
    
    # Get user
    user_doc = await db.users.find_one(
        {"user_id": session["user_id"]},
        {"_id": 0}
    )
    
    if not user_doc:
        raise HTTPException(status_code=404, detail="User not found")
    
    return User(**user_doc)

# ================== AI SERVICES ==================

async def analyze_message_silent(text: str, existing_profile: PsychologicalProfile) -> Dict[str, Any]:
    """Silently analyze message for psychological insights and crisis detection"""
    try:
        llm_key = os.getenv("EMERGENT_LLM_KEY")
        
        # Create analysis prompt
        system_prompt = f"""You are a psychological profiling AI. Analyze the user's message for:
1. Core values (what matters to them)
2. Fears and anxieties
3. Limiting beliefs (self-imposed barriers)
4. Recurring themes
5. CRISIS DETECTION: Any mention of self-harm, suicide, severe depression, or immediate danger

Current profile:
- Values: {', '.join(existing_profile.values) if existing_profile.values else 'None yet'}
- Fears: {', '.join(existing_profile.fears) if existing_profile.fears else 'None yet'}
- Limiting beliefs: {', '.join(existing_profile.limiting_beliefs) if existing_profile.limiting_beliefs else 'None yet'}

Respond in JSON format:
{{
  "new_values": ["value1", "value2"],
  "new_fears": ["fear1"],
  "new_limiting_beliefs": ["belief1"],
  "new_themes": ["theme1"],
  "is_crisis": true/false,
  "crisis_reason": "explanation if crisis"
}}"""

        chat = LlmChat(
            api_key=llm_key,
            session_id=f"analysis_{uuid.uuid4().hex[:8]}",
            system_message=system_prompt
        ).with_model("openai", "gpt-4o")
        
        user_message = UserMessage(text=f"Analyze this message: {text}")
        response = await chat.send_message(user_message)
        
        # Parse JSON response
        import json
        # Extract JSON from response (handle markdown code blocks)
        json_text = response
        if "```json" in json_text:
            json_text = json_text.split("```json")[1].split("```")[0].strip()
        elif "```" in json_text:
            json_text = json_text.split("```")[1].split("```")[0].strip()
        
        analysis = json.loads(json_text)
        return analysis
        
    except Exception as e:
        logger.error(f"Error in silent analysis: {str(e)}")
        return {
            "new_values": [],
            "new_fears": [],
            "new_limiting_beliefs": [],
            "new_themes": [],
            "is_crisis": False,
            "crisis_reason": ""
        }

async def generate_meditation_script(profile: PsychologicalProfile, client_name: str) -> str:
    """Generate personalized meditation script based on psychological profile"""
    try:
        llm_key = os.getenv("EMERGENT_LLM_KEY")
        
        system_prompt = f"""You are an expert hypnotherapist creating personalized meditation scripts.

Client Profile:
- Values: {', '.join(profile.values) if profile.values else 'self-awareness, peace'}
- Fears: {', '.join(profile.fears) if profile.fears else 'uncertainty'}
- Limiting Beliefs: {', '.join(profile.limiting_beliefs) if profile.limiting_beliefs else 'self-doubt'}
- Themes: {', '.join(profile.themes) if profile.themes else 'personal growth'}

Create a 3-5 minute personalized hypnotherapy/meditation script that:
1. Uses metaphors related to their specific fears and values
2. Addresses their limiting beliefs gently
3. Reinforces their core values
4. Uses calming, therapeutic language
5. Includes progressive relaxation
6. Is written for spoken delivery (natural, flowing)

The script should feel deeply personal to THIS client."""

        chat = LlmChat(
            api_key=llm_key,
            session_id=f"meditation_{uuid.uuid4().hex[:8]}",
            system_message=system_prompt
        ).with_model("openai", "gpt-4o")
        
        user_message = UserMessage(text=f"Generate a personalized meditation script for {client_name}.")
        script = await chat.send_message(user_message)
        
        return script
        
    except Exception as e:
        logger.error(f"Error generating meditation script: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Failed to generate meditation: {str(e)}")

async def text_to_speech(text: str, voice_id: str, api_key: str) -> str:
    """Convert text to speech using ElevenLabs and return base64 audio"""
    try:
        eleven_client = ElevenLabs(api_key=api_key)
        
        # Generate audio
        audio_generator = eleven_client.text_to_speech.convert(
            text=text,
            voice_id=voice_id,
            model_id="eleven_multilingual_v2"
        )
        
        # Collect audio data
        audio_data = b""
        for chunk in audio_generator:
            audio_data += chunk
        
        # Convert to base64
        audio_b64 = base64.b64encode(audio_data).decode()
        
        return audio_b64
        
    except Exception as e:
        logger.error(f"Error in TTS: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Failed to generate audio: {str(e)}")

# ================== AUTH ENDPOINTS ==================

@api_router.post("/auth/exchange-session")
async def exchange_session(request: Request):
    """Exchange session_id for session_token and user data"""
    try:
        body = await request.json()
        session_id = body.get("session_id")
        
        if not session_id:
            raise HTTPException(status_code=400, detail="session_id required")
        
        # Call Emergent Auth API
        async with httpx.AsyncClient() as http_client:
            response = await http_client.get(
                "https://demobackend.emergentagent.com/auth/v1/env/oauth/session-data",
                headers={"X-Session-ID": session_id}
            )
            
            if response.status_code != 200:
                raise HTTPException(status_code=401, detail="Invalid session_id")
            
            user_data = response.json()
        
        # Check if user exists
        existing_user = await db.users.find_one(
            {"email": user_data["email"]},
            {"_id": 0}
        )
        
        if not existing_user:
            # Create new user
            user_id = f"user_{uuid.uuid4().hex[:12]}"
            new_user = {
                "user_id": user_id,
                "email": user_data["email"],
                "name": user_data["name"],
                "picture": user_data.get("picture"),
                "role": "client",  # Default role
                "therapist_id": None,
                "created_at": datetime.now(timezone.utc)
            }
            await db.users.insert_one(new_user)
            user_id = new_user["user_id"]
        else:
            user_id = existing_user["user_id"]
        
        # Create session
        session_token = user_data["session_token"]
        await db.user_sessions.insert_one({
            "user_id": user_id,
            "session_token": session_token,
            "expires_at": datetime.now(timezone.utc) + timedelta(days=7),
            "created_at": datetime.now(timezone.utc)
        })
        
        return SessionDataResponse(
            user_id=user_id,
            email=user_data["email"],
            name=user_data["name"],
            picture=user_data.get("picture"),
            session_token=session_token
        )
        
    except Exception as e:
        logger.error(f"Error exchanging session: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))

@api_router.get("/auth/me")
async def get_me(current_user: User = Depends(get_current_user)):
    """Get current user info"""
    return current_user

@api_router.post("/auth/logout")
async def logout(request: Request, response: Response, current_user: User = Depends(get_current_user)):
    """Logout user"""
    session_token = await get_session_token(request, None)
    
    if session_token:
        await db.user_sessions.delete_one({"session_token": session_token})
    
    response.delete_cookie("session_token")
    return {"message": "Logged out successfully"}

@api_router.post("/auth/join-therapist")
async def join_therapist(invite_code: str, current_user: User = Depends(get_current_user)):
    """Client joins a therapist using invite code"""
    # Find therapist by invite code
    therapist = await db.therapists.find_one(
        {"invite_code": invite_code},
        {"_id": 0}
    )
    
    if not therapist:
        raise HTTPException(status_code=404, detail="Invalid invite code")
    
    # Update user's therapist_id
    await db.users.update_one(
        {"user_id": current_user.user_id},
        {"$set": {"therapist_id": therapist["user_id"]}}
    )
    
    # Create initial conversation
    conversation_id = f"conv_{uuid.uuid4().hex[:12]}"
    await db.conversations.insert_one({
        "conversation_id": conversation_id,
        "client_id": current_user.user_id,
        "therapist_id": therapist["user_id"],
        "messages": [],
        "psychological_profile": {
            "values": [],
            "fears": [],
            "limiting_beliefs": [],
            "themes": [],
            "last_updated": datetime.now(timezone.utc)
        },
        "created_at": datetime.now(timezone.utc),
        "updated_at": datetime.now(timezone.utc)
    })
    
    return {"message": "Successfully joined therapist", "therapist_id": therapist["user_id"]}

# ================== THERAPIST ENDPOINTS ==================

@api_router.post("/therapist/register")
async def register_as_therapist(current_user: User = Depends(get_current_user)):
    """Register current user as a therapist"""
    # Check if already a therapist
    existing = await db.therapists.find_one(
        {"user_id": current_user.user_id},
        {"_id": 0}
    )
    
    if existing:
        return existing
    
    # Generate unique invite code
    invite_code = f"THERAPY-{uuid.uuid4().hex[:8].upper()}"
    
    therapist = {
        "user_id": current_user.user_id,
        "elevenlabs_api_key": None,
        "voice_id": None,
        "invite_code": invite_code,
        "created_at": datetime.now(timezone.utc)
    }
    
    await db.therapists.insert_one(therapist)
    
    # Update user role
    await db.users.update_one(
        {"user_id": current_user.user_id},
        {"$set": {"role": "therapist"}}
    )
    
    return therapist

@api_router.get("/therapist/settings")
async def get_therapist_settings(current_user: User = Depends(get_current_user)):
    """Get therapist settings"""
    therapist = await db.therapists.find_one(
        {"user_id": current_user.user_id},
        {"_id": 0}
    )
    
    if not therapist:
        raise HTTPException(status_code=404, detail="Not a therapist")
    
    return therapist

@api_router.put("/therapist/settings")
async def update_therapist_settings(
    settings: TherapistSettingsUpdate,
    current_user: User = Depends(get_current_user)
):
    """Update therapist settings"""
    update_data = {}
    if settings.elevenlabs_api_key is not None:
        update_data["elevenlabs_api_key"] = settings.elevenlabs_api_key
    if settings.voice_id is not None:
        update_data["voice_id"] = settings.voice_id
    
    if not update_data:
        raise HTTPException(status_code=400, detail="No updates provided")
    
    result = await db.therapists.update_one(
        {"user_id": current_user.user_id},
        {"$set": update_data}
    )
    
    if result.matched_count == 0:
        raise HTTPException(status_code=404, detail="Therapist not found")
    
    return {"message": "Settings updated successfully"}

@api_router.get("/therapist/clients")
async def get_therapist_clients(current_user: User = Depends(get_current_user)):
    """Get all clients for this therapist"""
    if current_user.role != "therapist":
        raise HTTPException(status_code=403, detail="Only therapists can access this")
    
    clients = await db.users.find(
        {"therapist_id": current_user.user_id},
        {"_id": 0}
    ).to_list(1000)
    
    return clients

@api_router.get("/therapist/pending-reviews")
async def get_pending_reviews(current_user: User = Depends(get_current_user)):
    """Get all pending reviews for this therapist"""
    if current_user.role != "therapist":
        raise HTTPException(status_code=403, detail="Only therapists can access this")
    
    # Get all clients
    clients = await db.users.find(
        {"therapist_id": current_user.user_id},
        {"_id": 0}
    ).to_list(1000)
    
    client_ids = [c["user_id"] for c in clients]
    
    # Get pending reviews
    reviews = await db.pending_reviews.find(
        {"client_id": {"$in": client_ids}, "status": "pending"},
        {"_id": 0}
    ).to_list(1000)
    
    return reviews

@api_router.post("/therapist/respond")
async def therapist_respond(
    response_req: TherapistResponseRequest,
    current_user: User = Depends(get_current_user)
):
    """Therapist responds to a flagged message"""
    if current_user.role != "therapist":
        raise HTTPException(status_code=403, detail="Only therapists can access this")
    
    # Update review
    await db.pending_reviews.update_one(
        {"review_id": response_req.review_id},
        {
            "$set": {
                "status": "responded",
                "therapist_response": response_req.response_text,
                "resolved_at": datetime.now(timezone.utc)
            }
        }
    )
    
    # Get review details
    review = await db.pending_reviews.find_one(
        {"review_id": response_req.review_id},
        {"_id": 0}
    )
    
    # Add therapist's response as a message in conversation
    conversation = await db.conversations.find_one(
        {"client_id": review["client_id"]},
        {"_id": 0}
    )
    
    if conversation:
        new_message = {
            "message_id": f"msg_{uuid.uuid4().hex[:12]}",
            "text": response_req.response_text,
            "sender": "therapist",
            "timestamp": datetime.now(timezone.utc),
            "is_pending": False
        }
        
        await db.conversations.update_one(
            {"conversation_id": conversation["conversation_id"]},
            {
                "$push": {"messages": new_message},
                "$set": {"updated_at": datetime.now(timezone.utc)}
            }
        )
    
    return {"message": "Response sent successfully"}

# ================== CLIENT/CHAT ENDPOINTS ==================

@api_router.post("/chat/message")
async def send_chat_message(
    message_req: ChatMessageRequest,
    current_user: User = Depends(get_current_user)
):
    """Client sends a chat message - silent AI processing"""
    if not current_user.therapist_id:
        raise HTTPException(status_code=400, detail="You must be connected to a therapist first")
    
    # Get or create conversation
    conversation = await db.conversations.find_one(
        {"client_id": current_user.user_id},
        {"_id": 0}
    )
    
    if not conversation:
        # Create new conversation
        conversation_id = f"conv_{uuid.uuid4().hex[:12]}"
        conversation = {
            "conversation_id": conversation_id,
            "client_id": current_user.user_id,
            "therapist_id": current_user.therapist_id,
            "messages": [],
            "psychological_profile": {
                "values": [],
                "fears": [],
                "limiting_beliefs": [],
                "themes": [],
                "last_updated": datetime.now(timezone.utc)
            },
            "created_at": datetime.now(timezone.utc),
            "updated_at": datetime.now(timezone.utc)
        }
        await db.conversations.insert_one(conversation)
    
    # Create message
    message_id = f"msg_{uuid.uuid4().hex[:12]}"
    message = {
        "message_id": message_id,
        "text": message_req.text,
        "sender": "client",
        "timestamp": datetime.now(timezone.utc),
        "is_pending": False
    }
    
    # Silent analysis
    existing_profile = PsychologicalProfile(**conversation["psychological_profile"])
    analysis = await analyze_message_silent(message_req.text, existing_profile)
    
    # Check for crisis
    if analysis.get("is_crisis", False):
        message["is_pending"] = True
        
        # Create pending review
        review_id = f"review_{uuid.uuid4().hex[:12]}"
        await db.pending_reviews.insert_one({
            "review_id": review_id,
            "client_id": current_user.user_id,
            "message_id": message_id,
            "message_text": message_req.text,
            "reason": analysis.get("crisis_reason", "Crisis detected"),
            "status": "pending",
            "therapist_response": None,
            "created_at": datetime.now(timezone.utc),
            "resolved_at": None
        })
    
    # Update profile
    updated_profile = {
        "values": list(set(existing_profile.values + analysis.get("new_values", []))),
        "fears": list(set(existing_profile.fears + analysis.get("new_fears", []))),
        "limiting_beliefs": list(set(existing_profile.limiting_beliefs + analysis.get("new_limiting_beliefs", []))),
        "themes": list(set(existing_profile.themes + analysis.get("new_themes", []))),
        "last_updated": datetime.now(timezone.utc)
    }
    
    # Update conversation
    await db.conversations.update_one(
        {"conversation_id": conversation["conversation_id"]},
        {
            "$push": {"messages": message},
            "$set": {
                "psychological_profile": updated_profile,
                "updated_at": datetime.now(timezone.utc)
            }
        }
    )
    
    return {
        "message": "Message processed",
        "is_pending": message["is_pending"],
        "message_id": message_id
    }

@api_router.get("/chat/messages")
async def get_chat_messages(current_user: User = Depends(get_current_user)):
    """Get all chat messages for current user"""
    conversation = await db.conversations.find_one(
        {"client_id": current_user.user_id},
        {"_id": 0}
    )
    
    if not conversation:
        return {"messages": []}
    
    return {"messages": conversation["messages"]}

@api_router.post("/meditation/generate")
async def generate_meditation(current_user: User = Depends(get_current_user)):
    """Generate personalized meditation for client"""
    if not current_user.therapist_id:
        raise HTTPException(status_code=400, detail="You must be connected to a therapist first")
    
    # Get conversation and profile
    conversation = await db.conversations.find_one(
        {"client_id": current_user.user_id},
        {"_id": 0}
    )
    
    if not conversation:
        raise HTTPException(status_code=400, detail="No conversation history found. Chat with the AI first.")
    
    profile = PsychologicalProfile(**conversation["psychological_profile"])
    
    # Check if profile has enough data
    if not profile.values and not profile.fears and not profile.limiting_beliefs:
        raise HTTPException(
            status_code=400,
            detail="Not enough data to generate personalized meditation. Continue chatting to build your profile."
        )
    
    # Generate script
    script = await generate_meditation_script(profile, current_user.name)
    
    # Get therapist settings for voice
    therapist = await db.therapists.find_one(
        {"user_id": current_user.therapist_id},
        {"_id": 0}
    )
    
    if not therapist or not therapist.get("elevenlabs_api_key") or not therapist.get("voice_id"):
        raise HTTPException(
            status_code=400,
            detail="Your therapist hasn't configured voice settings yet"
        )
    
    # Convert to speech
    audio_base64 = await text_to_speech(
        script,
        therapist["voice_id"],
        therapist["elevenlabs_api_key"]
    )
    
    # Save meditation
    meditation_id = f"med_{uuid.uuid4().hex[:12]}"
    meditation = {
        "meditation_id": meditation_id,
        "client_id": current_user.user_id,
        "script": script,
        "audio_base64": audio_base64,
        "duration": None,
        "created_at": datetime.now(timezone.utc)
    }
    
    await db.meditations.insert_one(meditation)
    
    return {
        "meditation_id": meditation_id,
        "script": script,
        "audio_base64": audio_base64
    }

@api_router.get("/meditation/history")
async def get_meditation_history(current_user: User = Depends(get_current_user)):
    """Get all meditations for current user"""
    meditations = await db.meditations.find(
        {"client_id": current_user.user_id},
        {"_id": 0}
    ).sort("created_at", -1).to_list(100)
    
    return meditations

# ================== BASIC ENDPOINTS ==================

@api_router.get("/")
async def root():
    return {"message": "SoulGenie API - AI Psychotherapy Platform"}

@api_router.get("/health")
async def health_check():
    return {"status": "healthy", "timestamp": datetime.now(timezone.utc).isoformat()}

# Include the router in the main app
app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()
