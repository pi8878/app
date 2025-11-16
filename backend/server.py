from fastapi import FastAPI, APIRouter, HTTPException
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
from pathlib import Path
from pydantic import BaseModel, Field, ConfigDict
from typing import List, Optional
import uuid
from datetime import datetime, timezone
import base64
from emergentintegrations.llm.chat import LlmChat, UserMessage
from emergentintegrations.llm.openai import OpenAITextToSpeech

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

# Initialize AI services
api_key = os.getenv('EMERGENT_LLM_KEY')

# Define Models
class SongCreate(BaseModel):
    notes: str = Field(..., min_length=10, max_length=5000)
    genre: str = Field(..., min_length=2)
    title: Optional[str] = None

class Song(BaseModel):
    model_config = ConfigDict(extra="ignore")
    
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    title: str
    notes: str
    genre: str
    lyrics: str
    audio_base64: str
    duration: int  # in seconds
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

# Routes
@api_router.get("/")
async def root():
    return {"message": "MemoryTunes API - Transform Notes into Music"}

@api_router.post("/songs/generate", response_model=Song)
async def generate_song(input_data: SongCreate):
    try:
        # Step 1: Generate song lyrics using Claude Sonnet 4
        chat = LlmChat(
            api_key=api_key,
            session_id=str(uuid.uuid4()),
            system_message=f"""You are a skilled songwriter who creates educational songs. 
            Your task is to transform study notes into catchy, memorable song lyrics in the {input_data.genre} genre.
            
            Guidelines:
            - Create structured lyrics with verses and a memorable chorus
            - Make the chorus repeat key facts for memorization
            - Keep each verse under 4 lines
            - Ensure lyrics rhyme naturally
            - Maximum song length: 15 minutes worth of content
            - Include natural breaks between sections
            - Make it fun, educational, and easy to remember
            
            Format:
            [Verse 1]
            <lyrics>
            
            [Chorus]
            <lyrics>
            
            [Verse 2]
            <lyrics>
            
            [Chorus]
            <lyrics>
            
            Only return the formatted lyrics, nothing else."""
        ).with_model("anthropic", "claude-3-7-sonnet-20250219")
        
        user_message = UserMessage(
            text=f"Transform these notes into a {input_data.genre} song:\n\n{input_data.notes}"
        )
        
        lyrics_response = await chat.send_message(user_message)
        lyrics = lyrics_response.strip()
        
        # Step 2: Generate audio using OpenAI TTS
        tts = OpenAITextToSpeech(api_key=api_key)
        
        # Split lyrics if too long (TTS has 4096 char limit)
        max_chunk_size = 4000
        lyrics_chunks = []
        if len(lyrics) > max_chunk_size:
            # Split by sections
            sections = lyrics.split('\n\n')
            current_chunk = ""
            for section in sections:
                if len(current_chunk) + len(section) < max_chunk_size:
                    current_chunk += section + "\n\n"
                else:
                    if current_chunk:
                        lyrics_chunks.append(current_chunk)
                    current_chunk = section + "\n\n"
            if current_chunk:
                lyrics_chunks.append(current_chunk)
        else:
            lyrics_chunks = [lyrics]
        
        # Generate audio for each chunk
        audio_segments = []
        for chunk in lyrics_chunks:
            audio_bytes = await tts.generate_speech(
                text=chunk,
                model="tts-1",
                voice="nova",  # Energetic voice for educational content
                speed=0.95  # Slightly slower for clarity
            )
            audio_segments.append(audio_bytes)
        
        # Combine all audio segments
        combined_audio = b''.join(audio_segments)
        audio_base64 = base64.b64encode(combined_audio).decode('utf-8')
        
        # Estimate duration (rough approximation: ~150 words per minute speaking)
        word_count = len(lyrics.split())
        duration_seconds = int((word_count / 150) * 60)
        
        # Create song object
        song_title = input_data.title or f"{input_data.genre.capitalize()} Study Song - {datetime.now().strftime('%b %d')}"
        song = Song(
            title=song_title,
            notes=input_data.notes,
            genre=input_data.genre,
            lyrics=lyrics,
            audio_base64=audio_base64,
            duration=duration_seconds
        )
        
        # Save to database
        doc = song.model_dump()
        doc['created_at'] = doc['created_at'].isoformat()
        await db.songs.insert_one(doc)
        
        return song
        
    except Exception as e:
        logging.error(f"Error generating song: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Failed to generate song: {str(e)}")

@api_router.get("/songs", response_model=List[Song])
async def get_songs(limit: int = 50):
    try:
        songs = await db.songs.find({}, {"_id": 0}).sort("created_at", -1).to_list(limit)
        
        # Convert ISO string timestamps back to datetime objects
        for song in songs:
            if isinstance(song['created_at'], str):
                song['created_at'] = datetime.fromisoformat(song['created_at'])
        
        return songs
    except Exception as e:
        logging.error(f"Error fetching songs: {str(e)}")
        raise HTTPException(status_code=500, detail="Failed to fetch songs")

@api_router.get("/songs/{song_id}", response_model=Song)
async def get_song(song_id: str):
    try:
        song = await db.songs.find_one({"id": song_id}, {"_id": 0})
        
        if not song:
            raise HTTPException(status_code=404, detail="Song not found")
        
        if isinstance(song['created_at'], str):
            song['created_at'] = datetime.fromisoformat(song['created_at'])
        
        return song
    except HTTPException:
        raise
    except Exception as e:
        logging.error(f"Error fetching song: {str(e)}")
        raise HTTPException(status_code=500, detail="Failed to fetch song")

@api_router.delete("/songs/{song_id}")
async def delete_song(song_id: str):
    try:
        result = await db.songs.delete_one({"id": song_id})
        
        if result.deleted_count == 0:
            raise HTTPException(status_code=404, detail="Song not found")
        
        return {"message": "Song deleted successfully"}
    except HTTPException:
        raise
    except Exception as e:
        logging.error(f"Error deleting song: {str(e)}")
        raise HTTPException(status_code=500, detail="Failed to delete song")

# Include the router in the main app
app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get('CORS_ORIGINS', '*').split(','),
    allow_methods=["*"],
    allow_headers=["*"],
)

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()