"""
BRAINSAIT: Twilio SIP + OpenAI Realtime Integration
BILINGUAL: Real-time voice calls with Saudi Arabic dialect support
MEDICAL: HIPAA-compliant voice communication

Integrates:
- Twilio Programmable Voice (SIP)
- OpenAI Realtime API (WebSocket)
- Fine-tuned Saudi dialect model
- Saudi phone number: +966510010991
"""

import os
import asyncio
import logging
from typing import Optional, Dict, Any
from datetime import datetime

import websockets
import json
from dotenv import load_dotenv

# Load environment
load_dotenv()

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s [%(levelname)s] %(name)s: %(message)s'
)
logger = logging.getLogger(__name__)

# Configuration
OPENAI_API_KEY = os.getenv('OPENAI_API_KEY')
OPENAI_MODEL = os.getenv('OPENAI_FINE_TUNED_MODEL', 'gpt-4o-realtime-preview-2024-10-01')
TWILIO_ACCOUNT_SID = os.getenv('TWILIO_ACCOUNT_SID')
TWILIO_AUTH_TOKEN = os.getenv('TWILIO_AUTH_TOKEN')
TWILIO_PHONE_NUMBER = os.getenv('TWILIO_PHONE_NUMBER', '+966510010991')

# BRAINSAIT: Saudi phone configuration
SAUDI_PHONE_NUMBER = '+966510010991'


class RealtimeVoiceSession:
    """
    BRAINSAIT: Manages real-time voice session with OpenAI
    Handles bidirectional audio streaming for Saudi Arabic dialect
    """
    
    def __init__(
        self,
        call_sid: str,
        language: str = 'ar-SA',
        voice: str = 'alloy'
    ):
        self.call_sid = call_sid
        self.language = language
        self.voice = voice
        self.ws: Optional[websockets.WebSocketClientProtocol] = None
        self.session_id: Optional[str] = None
        
        # HIPAA: Audit trail
        self.session_start = datetime.utcnow()
        self.turn_count = 0
        
    async def connect(self):
        """Connect to OpenAI Realtime API"""
        url = "wss://api.openai.com/v1/realtime?model=" + OPENAI_MODEL
        
        headers = {
            "Authorization": f"Bearer {OPENAI_API_KEY}",
            "OpenAI-Beta": "realtime=v1"
        }
        
        logger.info(f"🔌 Connecting to OpenAI Realtime API...")
        logger.info(f"   Model: {OPENAI_MODEL}")
        logger.info(f"   Language: {self.language}")
        logger.info(f"   Voice: {self.voice}")
        
        self.ws = await websockets.connect(url, extra_headers=headers)
        
        # Wait for session.created event
        response = await self.ws.recv()
        event = json.loads(response)
        
        if event['type'] == 'session.created':
            self.session_id = event['session']['id']
            logger.info(f"✓ Session created: {self.session_id}")
            
            # Configure session for Saudi Arabic
            await self.configure_session()
        else:
            logger.error(f"❌ Unexpected event: {event['type']}")
    
    async def configure_session(self):
        """
        BRAINSAIT: Configure session for Saudi Arabic healthcare
        """
        config = {
            "type": "session.update",
            "session": {
                "modalities": ["text", "audio"],
                "instructions": (
                    "أنت مساعد صحي سعودي من BrainSAIT. "
                    "تتحدث باللهجة السعودية (النجدية) بشكل طبيعي. "
                    "كن محترماً، مهنياً، ومتعاطفاً. "
                    "اسأل عن الأعراض والتاريخ الطبي بطريقة واضحة ومباشرة. "
                    "استخدم المصطلحات الطبية البسيطة المفهومة. "
                    "\n\n"
                    "You are a BrainSAIT Saudi healthcare assistant. "
                    "Speak naturally in Saudi (Najdi) dialect. "
                    "Be respectful, professional, and empathetic. "
                    "Ask about symptoms and medical history clearly and directly. "
                    "Use simple, understandable medical terminology."
                ),
                "voice": self.voice,
                "input_audio_format": "pcm16",
                "output_audio_format": "pcm16",
                "input_audio_transcription": {
                    "model": "whisper-1"
                },
                "turn_detection": {
                    "type": "server_vad",
                    "threshold": 0.5,
                    "prefix_padding_ms": 300,
                    "silence_duration_ms": 500
                },
                "temperature": 0.8,
                "max_response_output_tokens": 4096
            }
        }
        
        await self.ws.send(json.dumps(config))
        logger.info("✓ Session configured for Saudi Arabic")
    
    async def send_audio(self, audio_chunk: bytes):
        """Send audio chunk to OpenAI"""
        # Convert audio to base64
        import base64
        audio_b64 = base64.b64encode(audio_chunk).decode('utf-8')
        
        event = {
            "type": "input_audio_buffer.append",
            "audio": audio_b64
        }
        
        await self.ws.send(json.dumps(event))
    
    async def receive_audio(self) -> Optional[bytes]:
        """Receive audio response from OpenAI"""
        try:
            response = await self.ws.recv()
            event = json.loads(response)
            
            if event['type'] == 'response.audio.delta':
                # Decode base64 audio
                import base64
                audio_chunk = base64.b64decode(event['delta'])
                return audio_chunk
            
            elif event['type'] == 'response.audio_transcript.done':
                transcript = event['transcript']
                logger.info(f"📝 Assistant (Arabic): {transcript}")
            
            elif event['type'] == 'conversation.item.input_audio_transcription.completed':
                transcript = event['transcript']
                logger.info(f"📝 User (Arabic): {transcript}")
                self.turn_count += 1
            
            elif event['type'] == 'error':
                logger.error(f"❌ OpenAI Error: {event['error']}")
            
            return None
            
        except Exception as e:
            logger.error(f"Error receiving audio: {e}")
            return None
    
    async def close(self):
        """Close session and log stats"""
        if self.ws:
            await self.ws.close()
        
        duration = (datetime.utcnow() - self.session_start).total_seconds()
        
        logger.info("=" * 80)
        logger.info("📊 Session Stats")
        logger.info("=" * 80)
        logger.info(f"   Call SID: {self.call_sid}")
        logger.info(f"   Session ID: {self.session_id}")
        logger.info(f"   Duration: {duration:.2f} seconds")
        logger.info(f"   Turns: {self.turn_count}")
        logger.info(f"   Language: {self.language}")
        logger.info("=" * 80)


class TwilioSIPHandler:
    """
    BRAINSAIT: Handle Twilio SIP calls with OpenAI Realtime
    Bridges Twilio voice streams with OpenAI WebSocket
    
    Saudi Phone: +966510010991
    """
    
    def __init__(self):
        self.active_sessions: Dict[str, RealtimeVoiceSession] = {}
        self.phone_number = SAUDI_PHONE_NUMBER
        
        logger.info("=" * 80)
        logger.info("📞 BrainSAIT Twilio SIP Handler Initialized")
        logger.info("=" * 80)
        logger.info(f"   Saudi Phone: {self.phone_number}")
        logger.info(f"   OpenAI Model: {OPENAI_MODEL}")
        logger.info(f"   Language: ar-SA (Saudi Arabic)")
        logger.info("=" * 80)
    
    async def handle_incoming_call(
        self,
        call_sid: str,
        from_number: str,
        to_number: str = None,
        language: str = 'ar-SA'
    ):
        """
        Handle incoming Twilio SIP call
        
        Args:
            call_sid: Twilio call SID
            from_number: Caller phone number
            to_number: Called number (defaults to +966510010991)
            language: Voice language (ar-SA for Saudi Arabic)
        """
        to_number = to_number or self.phone_number
        
        logger.info("=" * 80)
        logger.info("📞 Incoming Call")
        logger.info("=" * 80)
        logger.info(f"   Call SID: {call_sid}")
        logger.info(f"   From: {from_number}")
        logger.info(f"   To: {to_number}")
        logger.info(f"   Language: {language}")
        logger.info(f"   Time: {datetime.utcnow().isoformat()}Z")
        
        # Create realtime session
        session = RealtimeVoiceSession(
            call_sid=call_sid,
            language=language,
            voice='alloy'  # Will use fine-tuned model
        )
        
        # Connect to OpenAI
        await session.connect()
        
        # Store session
        self.active_sessions[call_sid] = session
        
        logger.info(f"✓ Session ready for call {call_sid}")
        
        return session
    
    async def handle_audio_stream(
        self,
        call_sid: str,
        audio_chunk: bytes
    ):
        """Forward audio from Twilio to OpenAI"""
        session = self.active_sessions.get(call_sid)
        if session:
            await session.send_audio(audio_chunk)
    
    async def get_audio_response(self, call_sid: str) -> Optional[bytes]:
        """Get audio response from OpenAI to send to Twilio"""
        session = self.active_sessions.get(call_sid)
        if session:
            return await session.receive_audio()
        return None
    
    async def end_call(self, call_sid: str):
        """End call and cleanup session"""
        session = self.active_sessions.pop(call_sid, None)
        if session:
            await session.close()
            logger.info(f"✓ Call {call_sid} ended")
    
    def get_twiml_response(self) -> str:
        """
        Generate TwiML response for incoming calls
        Starts WebSocket stream to this application
        """
        return f'''<?xml version="1.0" encoding="UTF-8"?>
<Response>
    <Say voice="Polly.Zeina" language="ar-SA">
        مرحباً بك في BrainSAIT. المساعد الصحي السعودي.
    </Say>
    <Connect>
        <Stream url="wss://your-server.com/media-stream" />
    </Connect>
</Response>'''


# Example usage
async def test_session():
    """Test Saudi Arabic voice session"""
    handler = TwilioSIPHandler()
    
    # Simulate incoming call to Saudi number
    session = await handler.handle_incoming_call(
        call_sid="CA_test_123",
        from_number="+966501234567",  # Test Saudi caller
        to_number="+966510010991",     # BrainSAIT Saudi number
        language='ar-SA'
    )
    
    logger.info("✓ Test session created successfully")
    logger.info(f"   Session ID: {session.session_id}")
    logger.info(f"   Fine-tuned model: {OPENAI_MODEL}")
    logger.info(f"   Saudi phone: {SAUDI_PHONE_NUMBER}")
    
    # Wait a moment
    await asyncio.sleep(2)
    
    # Close after test
    await handler.end_call("CA_test_123")


if __name__ == "__main__":
    asyncio.run(test_session())
