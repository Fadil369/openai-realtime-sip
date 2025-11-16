# BrainSAIT Twilio + OpenAI Integration Setup

## ✅ Configuration Complete

### Twilio Credentials
- **Account SID**: `ACXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXX`
- **Auth Token**: `your-auth-token-here`
- **Twilio Phone**: `+1234567890`
- **Target Saudi Phone**: `+966XXXXXXXXX`

### Integration Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                    Caller (Saudi Arabia)                     │
│                   +966510010991 or any phone                 │
└─────────────────────────────────────────────────────────────┘
                              │
                              ▼ SIP Call
┌─────────────────────────────────────────────────────────────┐
│                  Twilio Phone Number                         │
│                    +13204337755                              │
│  - Receives incoming calls                                   │
│  - Sends TwiML response                                      │
│  - Opens WebSocket stream                                    │
└─────────────────────────────────────────────────────────────┘
                              │ WebSocket
                              ▼
┌─────────────────────────────────────────────────────────────┐
│            BrainSAIT Express Server (this app)               │
│  - Receives Twilio media stream                              │
│  - Bridges to OpenAI Realtime API                           │
│  - Processes Saudi Arabic voice                              │
└─────────────────────────────────────────────────────────────┘
                              │ WebSocket
                              ▼
┌─────────────────────────────────────────────────────────────┐
│                  OpenAI Realtime API                         │
│  - gpt-4o-realtime-preview-2024-10-01                       │
│  - Saudi Arabic dialect processing                           │
│  - Real-time voice synthesis                                │
└─────────────────────────────────────────────────────────────┘
```

## Quick Start

### 1. Start the Server

```bash
# Development mode
npm run dev

# Or directly
node src/server.js
```

### 2. Expose to Internet (for Twilio webhooks)

Using ngrok:
```bash
ngrok http 3000
```

You'll get a URL like: `https://abc123.ngrok.io`

### 3. Configure Twilio Webhook

1. Go to [Twilio Console](https://console.twilio.com)
2. Navigate to Phone Numbers → Manage → Active Numbers
3. Click on `+13204337755`
4. Under "Voice & Fax":
   - **A CALL COMES IN**: Webhook
   - **URL**: `https://abc123.ngrok.io/voice`
   - **HTTP**: POST
5. Save

### 4. Test the Integration

Call the Twilio number from any phone:
```
📞 Call: +13204337755
```

You should hear:
- Arabic greeting: "مرحباً بك في BrainSAIT. المساعد الصحي السعودي"
- Connection to OpenAI Realtime API
- Saudi dialect voice responses

## Server Endpoints

### POST /voice
Twilio webhook for incoming calls
- Receives: `CallSid`, `From`, `To`
- Returns: TwiML with WebSocket stream

### WebSocket /media-stream
Media stream from Twilio
- Receives: Audio chunks (G.711 μ-law)
- Forwards to: OpenAI Realtime API
- Returns: AI-generated audio responses

### GET /health
Health check endpoint
```bash
curl http://localhost:3000/health
```

Response:
```json
{
  "status": "healthy",
  "service": "BrainSAIT Twilio SIP",
  "twilio_phone": "+13204337755",
  "saudi_phone": "+966510010991",
  "active_sessions": 0,
  "timestamp": "2025-11-16T01:30:00.000Z"
}
```

## Environment Variables

Current configuration (`.env`):
```bash
# OpenAI
OPENAI_API_KEY=your_openai_api_key_here

# Twilio
TWILIO_ACCOUNT_SID=ACXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXX
TWILIO_AUTH_TOKEN=your-auth-token-here
TWILIO_PHONE_NUMBER=+1234567890

# Saudi Arabia
SAUDI_PHONE_NUMBER=+966XXXXXXXXX
DEFAULT_LANGUAGE=ar-SA

# Server
PORT=3000
NODE_ENV=development
```

## Testing Workflow

### 1. Local Testing

```bash
# Start server
node src/server.js

# Check health
curl http://localhost:3000/health

# Start ngrok in another terminal
ngrok http 3000
```

### 2. Update Twilio Webhook

Copy ngrok URL (e.g., `https://abc123.ngrok.io`) and update Twilio webhook to:
```
https://abc123.ngrok.io/voice
```

### 3. Make Test Call

Call `+13204337755` from any phone:
- From Saudi Arabia: Direct call
- From anywhere: International call

### 4. Monitor Logs

Watch server console for:
```
📞 Incoming Call
   Call SID: CA...
   From: +966510010991
   To: +13204337755

🔌 WebSocket connected from Twilio
✓ Stream started: MZ...
✓ Connected to OpenAI Realtime API

📝 User: [Arabic transcription]
📝 Assistant: [Arabic response]
```

## Voice Fine-Tuning (Optional)

To fine-tune OpenAI model for Saudi dialect:

```bash
# Prepare training data from cleaned corpora
./venv/bin/python src/pipelines/fine_tune_voice.py

# This will:
# 1. Load cleaned Saudi dialect data
# 2. Convert to OpenAI format
# 3. Upload to OpenAI
# 4. Create fine-tuning job
# 5. Monitor progress

# After completion, update .env:
OPENAI_FINE_TUNED_MODEL=ft:gpt-4o:brainsait:saudi-v1:abc123
```

## Troubleshooting

### "Connection refused" from Twilio
- Check ngrok is running
- Verify webhook URL in Twilio console
- Ensure server is listening on correct port

### "OpenAI WebSocket error"
- Verify OPENAI_API_KEY is set in `.env`
- Check API key has Realtime API access
- Review OpenAI quota/limits

### No audio response
- Check audio format (G.711 μ-law)
- Verify turn detection settings
- Review OpenAI session configuration

### Arabic greeting not playing
- Check TwiML voice: `Polly.Zeina`
- Verify language: `ar-SA`
- Test with simple English greeting first

## Production Deployment

### Requirements
- Public HTTPS endpoint (not ngrok)
- SSL certificate
- Load balancer (for scaling)
- Redis (for session management)

### Recommended Stack
- **Hosting**: AWS EC2 / Google Cloud Run
- **Load Balancer**: AWS ALB / nginx
- **Domain**: Custom domain with SSL
- **Monitoring**: CloudWatch / Datadog
- **Logging**: ELK stack / Splunk

### Security
- ✅ Validate Twilio webhook signatures
- ✅ Rate limiting per phone number
- ✅ HIPAA compliance (encrypt all data)
- ✅ Audit logging for all calls
- ✅ No recording by default (privacy)

## Next Steps

1. **Add OPENAI_API_KEY** to `.env`
2. **Start server**: `node src/server.js`
3. **Start ngrok**: `ngrok http 3000`
4. **Update Twilio webhook** with ngrok URL
5. **Test call**: Dial `+13204337755`
6. **Fine-tune model** with Saudi dialect data (optional)

## Support

- **Twilio Console**: https://console.twilio.com
- **OpenAI Platform**: https://platform.openai.com
- **BrainSAIT Docs**: See `docs/` folder

---

**BrainSAIT Healthcare Technology**  
Saudi Arabic Voice AI Platform  
OID: `1.3.6.1.4.1.61026`
