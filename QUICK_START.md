# BrainSAIT Quick Start Guide

Complete guide to get your Twilio + OpenAI voice integration running in 5 minutes.

## Prerequisites

- ✅ Node.js 18+ installed
- ✅ Python 3.11+ installed
- ✅ Twilio account (credentials provided)
- ✅ OpenAI API key
- ✅ ngrok running on port 3000

## Step 1: Install Dependencies

```bash
# Node.js dependencies
npm install

# Python dependencies (for fine-tuning)
pip install -r requirements.txt
```

## Step 2: Verify Environment Variables

Check `.env` file contains:

```bash
# OpenAI (YOUR KEY HERE)
OPENAI_API_KEY=sk-proj-your-key-here

# Twilio (Get from https://console.twilio.com)
TWILIO_ACCOUNT_SID=ACXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXX
TWILIO_AUTH_TOKEN=your-auth-token-here
TWILIO_PHONE_NUMBER=+1234567890

# Ngrok (Get from ngrok tunnel)
NGROK_URL=https://your-subdomain.ngrok-free.app
```

## Step 3: Start the Server

```bash
node src/server.js
```

You should see:
```
================================================================================
📞 BrainSAIT Twilio + OpenAI Realtime Server
================================================================================
   Twilio Account: ACdb11...
   Twilio Phone: +13204337755
   Saudi Target: +966510010991
   OpenAI Model: gpt-4o-realtime-preview-2024-10-01
   Port: 3000
================================================================================
✅ Server running on port 3000
```

## Step 4: Configure Twilio Webhook

1. Go to: https://console.twilio.com/us1/develop/phone-numbers/manage/incoming
2. Click your phone number: **+13204337755**
3. Under "Voice Configuration":
   - **A CALL COMES IN**: Webhook
   - **URL**: `https://sawfly-immortal-personally.ngrok-free.app/voice`
   - **HTTP**: POST
4. Click **Save**

## Step 5: Test!

### Test Health Endpoint

```bash
curl https://sawfly-immortal-personally.ngrok-free.app/health
```

Expected response:
```json
{
  "status": "healthy",
  "service": "BrainSAIT Twilio SIP",
  "twilio_phone": "+13204337755",
  "saudi_phone": "+966510010991",
  "active_sessions": 0
}
```

### Make a Test Call

**Call**: `+13204337755`

You should hear:
1. **Arabic greeting**: "مرحباً بك في BrainSAIT. المساعد الصحي السعودي"
2. **Beep** (WebSocket connected)
3. **Speak** and get responses in Saudi Arabic!

### Watch Server Logs

```
================================================================================
📞 Incoming Call
   Call SID: CA1234567890abcdef
   From: +966510010991
   To: +13204337755
   Time: 2025-11-16T01:45:00.000Z
================================================================================
   Using Media Stream: wss://sawfly-immortal-personally.ngrok-free.app/media-stream

🔌 WebSocket connected from Twilio
✓ Stream started: MZ1234567890abcdef
   Call SID: CA1234567890abcdef
✓ Connected to OpenAI Realtime API

📝 User: السلام عليكم
📝 Assistant: وعليكم السلام، كيف أقدر أساعدك اليوم؟
```

## Troubleshooting

### Server won't start

**Check:**
```bash
# Is port 3000 available?
lsof -i :3000

# Kill if needed
kill -9 <PID>

# Restart
node src/server.js
```

### Twilio can't reach webhook

**Check:**
1. ngrok is running: `https://sawfly-immortal-personally.ngrok-free.app`
2. Server is running on port 3000
3. Webhook URL matches ngrok URL in Twilio console

**Test:**
```bash
curl -X POST https://sawfly-immortal-personally.ngrok-free.app/voice \
  -d "CallSid=TEST" \
  -d "From=+966510010991" \
  -d "To=+13204337755"
```

### No OpenAI response

**Check:**
```bash
# Is API key set?
grep OPENAI_API_KEY .env

# Test API
curl https://api.openai.com/v1/models \
  -H "Authorization: Bearer $OPENAI_API_KEY"
```

### No audio

**Check:**
- Media stream URL is correct (WebSocket)
- Firewall allows RTP ports 10000-60000
- Audio format is G.711 μ-law

## Advanced Usage

### Fine-Tune for Saudi Dialect

```bash
# Activate Python virtual environment
source venv/bin/activate

# Run fine-tuning pipeline
python src/pipelines/fine_tune_voice.py
```

This will:
1. Load Saudi dialect data from `data/cleaned/`
2. Upload to OpenAI
3. Create fine-tuning job
4. Monitor progress

After completion, update `.env`:
```bash
OPENAI_FINE_TUNED_MODEL=ft:gpt-4o:brainsait:saudi-v1:abc123
```

### Monitor Logs

```bash
# Real-time logs
tail -f logs/*.log

# Server logs
pm2 logs

# Filter for errors
tail -f logs/*.log | grep ERROR
```

### Production Deployment

See `DEPLOYMENT_CHECKLIST.md` for:
- SSL/TLS configuration
- Load balancing
- Auto-scaling
- Monitoring setup

## Network Configuration

For production deployments, configure firewall for Twilio IPs.

See `docs/NETWORK_CONFIGURATION.md` for:
- IP allowlists (signaling + media)
- Port configuration (5060, 5061, 10000-60000)
- Regional SIP domains
- High availability setup

**Quick allowlist for Saudi Arabia:**
```bash
# Europe Frankfurt (closest to Saudi)
35.156.191.128/30

# Global media
168.86.128.0/18
```

## Architecture

```
Caller → +13204337755 → ngrok → Express Server → OpenAI → Saudi Voice
         (Twilio)        (3000)  (WebSocket)     (Realtime)
```

## Files Structure

```
openai-realtime-sip/
├── .env                     ✅ All credentials
├── src/
│   ├── server.js           ✅ Main server
│   ├── services/
│   │   └── twilio_realtime.py  ✅ Python integration
│   └── pipelines/
│       ├── pipeline_arabic_corpora.py  ✅ Data pipeline
│       └── fine_tune_voice.py          ✅ Fine-tuning
├── docs/
│   ├── NETWORK_CONFIGURATION.md  ✅ Network setup
│   ├── ARABIC_VOICE_GUIDE.md     ✅ Voice guide
│   └── PIPELINE_GUIDE.md         ✅ Pipeline docs
├── TWILIO_SETUP.md          ✅ Twilio details
├── DEPLOYMENT_CHECKLIST.md  ✅ Deploy guide
└── QUICK_START.md          ✅ This file
```

## Next Steps

1. ✅ Server running
2. ✅ Twilio configured
3. ✅ Test call successful
4. ⏳ Fine-tune for Saudi dialect
5. ⏳ Production deployment

## Support

- **Twilio Console**: https://console.twilio.com
- **OpenAI Platform**: https://platform.openai.com
- **ngrok Dashboard**: https://dashboard.ngrok.com
- **Docs**: See `docs/` folder

---

**BrainSAIT Healthcare Technology**  
Ready in 5 minutes! 🚀
