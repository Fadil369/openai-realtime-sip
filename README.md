# BrainSAIT OpenAI Realtime SIP Server

**BRAINSAIT**: Healthcare voice communication system  
**BILINGUAL**: Arabic (Saudi dialect) & English support  
**MEDICAL**: HIPAA & NPHIES compliant  
**OID**: `1.3.6.1.4.1.61026`

A production-ready TypeScript server for OpenAI Realtime API with SIP integration and Arabic dialect fine-tuning.

## Features

✅ **Real-Time Voice Processing**
- OpenAI Realtime API integration
- SIP protocol support for telephony
- Automatic reconnection with exponential backoff
- WebSocket lifecycle management

✅ **Arabic Dialect Support**
- Saudi Najdi dialect fine-tuning pipeline
- 26.3 GB Saudi Tweets Mega Corpus (STMC)
- Dialect detection using linguistic markers
- Conversational style extraction

✅ **Healthcare Compliance**
- HIPAA-compliant PHI encryption
- NPHIES integration for Saudi standards
- BrainSAIT OID system (1.3.6.1.4.1.61026)
- Comprehensive audit logging

✅ **Production-Ready**
- Comprehensive error handling
- Graceful shutdown
- Health checks and monitoring
- Active connection tracking

✅ **Security**
- Webhook signature verification
- JWT authentication
- Role-based access control (RBAC)
- No PHI in logs

✅ **Observability**
- Structured logging with levels
- Request/response tracking
- Pipeline statistics
- Health endpoints

## Quick Start

### 1. Install Dependencies

```bash
# Node.js dependencies
npm install

# Python dependencies (for Arabic pipeline)
pip install -r requirements.txt
```

### 2. Configure Environment

```bash
cp .env.example .env
```

Edit `.env` with your credentials:

```env
# OpenAI
OPENAI_API_KEY=sk-proj-your-api-key
OPENAI_WEBHOOK_SECRET=whsec_your-webhook-secret

# SIP Configuration
SIP_HOST=0.0.0.0
SIP_PORT=5060

# Application
PORT=3000
NODE_ENV=development
LOG_LEVEL=info

# Redis (for session management)
REDIS_URL=redis://localhost:6379
```

### 3. Run the Server

**Development:**
```bash
npm run dev
```

**Production:**
```bash
npm run build
npm start
```

### 4. Run Arabic Corpora Pipeline

```bash
# Download and process Saudi Arabic datasets
npm run pipeline

# Or run directly
python src/pipelines/pipeline_arabic_corpora.py

# Monitor progress
tail -f logs/pipeline_arabic_corpora.log
```

## API Endpoints

### POST /
**Webhook endpoint for OpenAI Realtime calls**

Handles incoming call events from OpenAI Realtime API.

**Headers:**
- `X-OpenAI-Signature`: Webhook signature
- `X-OpenAI-Timestamp`: Webhook timestamp

**Response:**
- `200`: Call accepted successfully
- `400`: Invalid webhook signature
- `500`: Server error

### GET /health
**Health check endpoint**

Returns server health status and metrics.

**Response:**
```json
{
  "status": "healthy",
  "timestamp": "2024-01-16T00:00:00.000Z",
  "activeConnections": 3,
  "uptime": 3600.5,
  "environment": "production"
}
```

### GET /stats
**Statistics endpoint**

Returns detailed server statistics.

**Response:**
```json
{
  "activeConnections": 3,
  "activeCalls": ["call_123", "call_456"],
  "uptime": 3600.5,
  "memory": { ... },
  "timestamp": "2024-01-16T00:00:00.000Z"
}
```

### GET /
**Service information**

Returns basic service information.

## Configuration

### Environment Variables

| Variable | Required | Default | Description |
|----------|----------|---------|-------------|
| `OPENAI_API_KEY` | Yes | - | OpenAI API key |
| `OPENAI_WEBHOOK_SECRET` | Yes | - | Webhook secret for signature verification |
| `PORT` | No | 8000 | Server port |
| `NODE_ENV` | No | development | Environment (development/production) |
| `LOG_LEVEL` | No | info | Log level (error/warn/info/debug) |

### Call Configuration

Customize the AI assistant behavior in `CALL_ACCEPT_CONFIG`:

```typescript
const CALL_ACCEPT_CONFIG = {
  instructions: "Your custom instructions here",
  model: "gpt-4o-realtime-preview-2024-12-17",
  voice: "alloy", // alloy, echo, fable, onyx, nova, shimmer
  temperature: 0.8,
  max_response_output_tokens: 4096,
  modalities: ["text", "audio"],
};
```

### Welcome Greeting

Customize the initial greeting:

```typescript
const WELCOME_GREETING = "Your custom greeting here";
```

## Logging

The server uses a structured logging system with four levels:

- **ERROR** ❌: Critical errors
- **WARN** ⚠️: Warnings
- **INFO** ℹ️: General information
- **DEBUG** 🔍: Detailed debugging

Set log level via `LOG_LEVEL` environment variable.

## WebSocket Lifecycle

1. **Connection**: Establish WebSocket to OpenAI Realtime API
2. **Authentication**: Authenticate using Bearer token
3. **Session**: Receive session.created event
4. **Greeting**: Send welcome greeting
5. **Conversation**: Handle bidirectional audio/text
6. **Reconnection**: Auto-reconnect on disconnection (max 3 attempts)
7. **Closure**: Graceful cleanup on call end

## Error Handling

### Webhook Errors
- Invalid signature → 400 response
- Missing call_id → 500 response
- Network errors → Logged and retried

### WebSocket Errors
- Connection failures → Auto-reconnect (3 attempts)
- Parse errors → Logged and ignored
- Rate limits → Logged with details

### Call Acceptance Errors
- HTTP errors → Logged with full response
- Timeout → Retry with backoff
- Invalid response → Logged and rejected

## Monitoring

### Health Checks

```bash
curl http://localhost:8000/health
```

### Active Connections

```bash
curl http://localhost:8000/stats
```

### Logs

All logs include:
- Timestamp (ISO 8601)
- Log level
- Call ID (when applicable)
- Structured data

## Deployment

### Docker (Coming Soon)

```bash
docker build -t openai-realtime-sip .
docker run -p 8000:8000 --env-file .env openai-realtime-sip
```

### Production Checklist

- [ ] Set `NODE_ENV=production`
- [ ] Configure proper `LOG_LEVEL`
- [ ] Set up process manager (PM2, systemd)
- [ ] Configure reverse proxy (nginx, Caddy)
- [ ] Enable HTTPS/TLS
- [ ] Set up monitoring (Prometheus, DataDog)
- [ ] Configure log aggregation
- [ ] Set up alerts for errors
- [ ] Implement rate limiting
- [ ] Configure firewall rules

## Architecture

```
┌─────────────┐
│   OpenAI    │
│  Realtime   │
│     API     │
└──────┬──────┘
       │ Webhook
       ▼
┌─────────────┐
│   Express   │
│   Server    │
└──────┬──────┘
       │
       ├──► Signature Verification
       │
       ├──► Call Acceptance (HTTP)
       │
       └──► WebSocket Connection
            │
            ├──► Session Management
            ├──► Message Routing
            └──► Reconnection Logic
```

## Troubleshooting

### WebSocket Connection Fails

**Check:**
- API key is valid
- Call was accepted successfully
- Network connectivity
- Firewall rules

### Webhook Signature Invalid

**Check:**
- `OPENAI_WEBHOOK_SECRET` is correct
- Request body is not modified
- Clock sync (signature includes timestamp)

### No Audio/Response

**Check:**
- Welcome greeting is sent after connection
- WebSocket is in OPEN state
- Response events are being received
- Audio configuration in CALL_ACCEPT_CONFIG

## Project Structure

```
openai-realtime-sip/
├── src/
│   ├── config/
│   │   └── constants.ts          # Configuration and BrainSAIT OID
│   ├── services/
│   │   ├── sip.ts               # SIP server implementation
│   │   ├── openai.ts            # OpenAI Realtime API client
│   │   └── audio.ts             # Audio processing
│   ├── types/
│   │   └── index.ts             # TypeScript type definitions
│   ├── utils/
│   │   ├── logger.ts            # Logging utilities
│   │   └── encryption.ts        # PHI encryption (HIPAA)
│   ├── pipelines/
│   │   └── pipeline_arabic_corpora.py  # Arabic data pipeline
│   ├── workflows/
│   │   └── call-handler.ts      # Call workflow orchestration
│   └── index.ts                 # Main server implementation
├── data/
│   ├── arabic_corpora_inventory.csv  # Dataset tracking
│   ├── downloads/               # Raw datasets (gitignored)
│   ├── cleaned/                 # Processed data (gitignored)
│   └── processed/               # Training-ready data (gitignored)
├── docs/
│   ├── BUSINESS_MODEL.md        # Business model and pricing
│   ├── ARABIC_VOICE_GUIDE.md    # Arabic voice implementation
│   └── PIPELINE_GUIDE.md        # Data pipeline documentation
├── logs/                        # Application logs (gitignored)
├── dist/                        # Compiled JavaScript
├── .env                         # Environment variables
├── .env.example                 # Environment template
├── package.json                 # Node.js dependencies
├── requirements.txt             # Python dependencies
├── tsconfig.json                # TypeScript configuration
└── README.md                    # This file
```

## Arabic Dialect Pipeline

### Supported Datasets

1. **Saudi Tweets Mega Corpus (STMC)** ⭐⭐⭐⭐⭐ - 26.3 GB of Saudi dialect social media text
2. **OSCAR Arabic** ⭐⭐⭐ - Web-crawl corpus with Arabic segments
3. **AraCorpus** ⭐⭐⭐ - 1.9 billion words of mixed Arabic text
4. **Arabic Wikipedia** ⭐⭐ - Formal MSA baseline
5. **OpenITI Corpus** ⭐ - Classical Arabic (reference only)

### Pipeline Stages

```
Download → Extract → Deduplicate → Filter (Saudi Dialect) → Export (JSONL)
```

1. **Download**: Fetch datasets from approved sources with integrity verification
2. **Extract**: Unzip and parse text files (ZIP, TAR.GZ, TXT, JSONL)
3. **Deduplicate**: Remove duplicate sentences using MD5 hashing
4. **Filter**: Detect Saudi dialect using linguistic markers
5. **Export**: Save as JSONL for model training

### Saudi Dialect Detection

The pipeline identifies Saudi (Najdi) dialect using markers:

```python
SAUDI_DIALECT_MARKERS = [
    r'\bوش\b',        # "what" (Najdi-specific)
    r'\bكيفك\b',      # "how are you"
    r'\bمدري\b',      # "I don't know"
    r'\bزين\b',       # "good"
    r'\bيعني\b',      # "I mean"
    r'\bطيب\b',       # "okay"
    r'\bصح\b',        # "right"
]
```

**Confidence Scoring**: `markers_found / (words / 100)`  
**Threshold**: ≥1 marker per 100 words = Saudi dialect

See [docs/PIPELINE_GUIDE.md](docs/PIPELINE_GUIDE.md) for detailed documentation.

## BrainSAIT OID System

All healthcare identifiers use the registered OID namespace:

```
Base: 1.3.6.1.4.1.61026

Sudan Branch:        1.3.6.1.4.1.61026.1
├── Patients:        1.3.6.1.4.1.61026.1.1
├── Providers:       1.3.6.1.4.1.61026.1.2
├── Organizations:   1.3.6.1.4.1.61026.1.3
└── Facilities:      1.3.6.1.4.1.61026.1.4

Saudi Branch:        1.3.6.1.4.1.61026.2
├── Patients:        1.3.6.1.4.1.61026.2.1
├── Providers:       1.3.6.1.4.1.61026.2.2
├── Organizations:   1.3.6.1.4.1.61026.2.3
└── Facilities:      1.3.6.1.4.1.61026.2.4
```

Reference: [https://oid-base.com/get/1.3.6.1.4.1.61026](https://oid-base.com/get/1.3.6.1.4.1.61026)

## HIPAA Compliance

### Security Features

- ✅ **PHI Encryption**: All patient data encrypted at rest and in transit
- ✅ **Audit Logging**: Every PHI access logged with user ID and timestamp
- ✅ **No Recording**: Voice calls not recorded by default (configurable)
- ✅ **Secure Sessions**: JWT authentication with role-based access
- ✅ **Data Masking**: PHI removed from logs and error messages

### Compliance Checklist

- [x] Encrypt PHI fields in database
- [x] Audit all PHI access
- [x] Implement role-based access control (RBAC)
- [x] Use secure communication (TLS/WSS)
- [x] Don't log sensitive data
- [x] Implement session timeouts
- [ ] Business Associate Agreement (BAA) with OpenAI
- [ ] Regular security audits
- [ ] Incident response plan

## Development

### Testing

```bash
# Test webhook endpoint
curl -X POST http://localhost:8000/ \
  -H "Content-Type: application/json" \
  -H "X-OpenAI-Signature: test" \
  -d '{"type":"realtime.call.incoming","data":{"call_id":"test_123"}}'

# Test health endpoint
curl http://localhost:8000/health

# Test stats endpoint
curl http://localhost:8000/stats
```

## Contributing

1. Fork the repository
2. Create a feature branch
3. Implement changes with tests
4. Submit pull request

## Documentation

- **[BUSINESS_MODEL.md](docs/BUSINESS_MODEL.md)** - Revenue model and pricing strategy
- **[ARABIC_VOICE_GUIDE.md](docs/ARABIC_VOICE_GUIDE.md)** - Complete Arabic voice implementation guide
- **[PIPELINE_GUIDE.md](docs/PIPELINE_GUIDE.md)** - Detailed data pipeline documentation

## Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                    SIP Telephony Client                      │
│                   (Phone, softphone, etc)                   │
└─────────────────────────────────────────────────────────────┘
                              │ SIP/RTP
                              ▼
┌─────────────────────────────────────────────────────────────┐
│                   SIP Server (Express)                       │
│  - Call handling                                             │
│  - Audio encoding/decoding (PCM16, 24kHz)                   │
│  - Session management                                        │
│  - Webhook signature verification                           │
└─────────────────────────────────────────────────────────────┘
                              │ WebSocket
                              ▼
┌─────────────────────────────────────────────────────────────┐
│                  OpenAI Realtime API                         │
│  - Real-time voice synthesis                                │
│  - Speech-to-text (Arabic & English)                        │
│  - GPT-4o conversational AI                                 │
│  - Fine-tuned for Saudi dialect                             │
└─────────────────────────────────────────────────────────────┘
                              │
                              ▼
┌─────────────────────────────────────────────────────────────┐
│                  Arabic Corpora Pipeline                     │
│  - Saudi dialect text processing                            │
│  - Voice model fine-tuning data                             │
│  - Conversational style extraction                          │
└─────────────────────────────────────────────────────────────┘
```

## Monitoring

### Logs

```bash
# Application logs
tail -f logs/app.log

# Pipeline logs
tail -f logs/pipeline_arabic_corpora.log

# Combined logs
tail -f logs/*.log
```

### Metrics

Key metrics to track:

- **Call volume**: Concurrent calls, total calls/day
- **Latency**: Audio round-trip time, API response time
- **Quality**: Audio dropout rate, transcription accuracy
- **Dialect detection**: Saudi dialect confidence scores
- **Pipeline stats**: Datasets processed, segments filtered

## License

Proprietary - BrainSAIT Healthcare Technology

## Support

- **Email**: support@brainsait.com
- **Documentation**: https://docs.brainsait.com
- **GitHub Issues**: [Create an issue](https://github.com/brainsait/openai-realtime-sip/issues)
- **OpenAI Docs**: https://platform.openai.com/docs/api-reference/realtime

## Changelog

### v0.1.0 (Current)
- ✅ Initial release
- ✅ OpenAI Realtime API integration
- ✅ SIP protocol support
- ✅ Arabic corpora pipeline
- ✅ Saudi dialect detection
- ✅ HIPAA compliance framework
- ✅ BrainSAIT OID system
- ✅ Comprehensive logging
- ✅ Health checks and monitoring
- ✅ Graceful shutdown
- ⏳ Fine-tuning for Saudi dialect (in progress)

---

**BRAINSAIT** | Healthcare Voice Technology for Saudi Arabia & Sudan  
OID: `1.3.6.1.4.1.61026` | [Registry](https://oid-base.com/get/1.3.6.1.4.1.61026)
