# Phase 2 Implementation - Observability & Compliance

## ✅ Completed Features (Phase 2)

### 1. Structured Logging with PII Redaction

**Location**: `src/utils/logger.ts`

**Features**:
- Winston-based structured logging with daily log rotation
- Automatic PII/PHI redaction for:
  - Phone numbers (Saudi & international)
  - National IDs
  - Email addresses
  - API keys (OpenAI, Twilio)
  - Passwords and tokens
- BrainSAIT OID tagging (`1.3.6.1.4.1.61026`)
- Multiple log levels: `error`, `warn`, `info`, `debug`
- Separate audit logs with 7-year retention (HIPAA compliance)

**Usage**:
```typescript
import logger, { auditLog, sipLog, healthLog } from './utils/logger';

// Standard logging
logger.info('Processing request', { userId: '123', action: 'call' });

// Audit logging for HIPAA/PDPL
auditLog('CONSENT_GRANTED', {
  userId: '123',
  consentType: 'call_recording',
  timestamp: new Date().toISOString(),
});

// SIP call logging
sipLog('call-123', 'incoming_call', {
  from: '+966510010991', // Auto-redacted in logs
  to: '+13204337755',
});

// Health monitoring
healthLog('redis', 'healthy', { latency: 15 });
```

**Log Files**:
- `logs/application-YYYY-MM-DD.log` - General application logs (30-day retention)
- `logs/error-YYYY-MM-DD.log` - Error logs (90-day retention)
- `logs/audit/audit-YYYY-MM-DD.log` - HIPAA/PDPL audit trail (7-year retention)

---

### 2. OpenTelemetry Distributed Tracing

**Location**: `src/utils/telemetry.ts`

**Features**:
- Full distributed tracing with OpenTelemetry
- Auto-instrumentation for HTTP, Express, WebSocket
- OTLP export to collectors (Jaeger, Grafana Tempo, etc.)
- Metrics export every 60 seconds
- BrainSAIT OID resource attributes
- Graceful shutdown on SIGTERM

**Configuration**:
```bash
# .env
OTEL_ENABLED=true
OTEL_COLLECTOR_URL=http://localhost:4318
OTEL_SERVICE_NAME=openai-realtime-sip
OTEL_SERVICE_VERSION=0.1.0
```

**Usage**:
```typescript
import initTelemetry from './utils/telemetry';

// Initialize on app startup
if (process.env.OTEL_ENABLED !== 'false') {
  initTelemetry();
}
```

**Viewing Traces**:
1. **Jaeger** (recommended for development):
   ```bash
   docker run -d --name jaeger \
     -p 16686:16686 \
     -p 4318:4318 \
     jaegertracing/all-in-one:latest
   ```
   Access UI: http://localhost:16686

2. **Grafana Tempo** (production):
   See `docs/monitoring/tempo-setup.md`

---

### 3. Health & Readiness Endpoints

**Location**: `src/routes/health.ts`

**Endpoints**:

#### `/health/live` - Liveness Probe
Simple check that the service is running.

**Response**:
```json
{
  "status": "alive",
  "timestamp": "2025-01-15T10:30:00.000Z",
  "uptime": 3600.5
}
```

**Kubernetes**:
```yaml
livenessProbe:
  httpGet:
    path: /health/live
    port: 3000
  initialDelaySeconds: 10
  periodSeconds: 10
```

#### `/health/ready` - Readiness Probe
Checks if service is ready to accept traffic (Redis, OpenAI, Twilio configured).

**Response**:
```json
{
  "status": "ready",
  "timestamp": "2025-01-15T10:30:00.000Z",
  "checks": {
    "redis": { "status": "healthy", "latency": 12 },
    "openai": { "status": "healthy" },
    "twilio": { "status": "healthy" }
  }
}
```

**Kubernetes**:
```yaml
readinessProbe:
  httpGet:
    path: /health/ready
    port: 3000
  initialDelaySeconds: 5
  periodSeconds: 5
```

#### `/health` - Detailed Health Check
Comprehensive health information with memory usage.

**Response**:
```json
{
  "status": "healthy",
  "timestamp": "2025-01-15T10:30:00.000Z",
  "service": "openai-realtime-sip",
  "version": "0.1.0",
  "uptime": 3600.5,
  "environment": "production",
  "oid": "1.3.6.1.4.1.61026",
  "checks": { ... },
  "memory": {
    "used": 45678900,
    "total": 134217728,
    "rss": 89123456
  }
}
```

#### `/health/startup` - Startup Probe
Checks if service has completed initialization.

**Kubernetes**:
```yaml
startupProbe:
  httpGet:
    path: /health/startup
    port: 3000
  failureThreshold: 30
  periodSeconds: 10
```

---

### 4. PDPL Consent Management

**Location**: `src/middleware/consent.ts`

**Features**:
- Granular consent types for PDPL compliance
- Consent lifecycle management (grant/revoke/check)
- Audit logging for all consent changes
- Middleware for route protection
- RESTful API for consent management

**Consent Types**:
```typescript
enum ConsentType {
  DATA_COLLECTION = 'data_collection',
  DATA_PROCESSING = 'data_processing',
  DATA_SHARING = 'data_sharing',
  CALL_RECORDING = 'call_recording',
  VOICE_ANALYSIS = 'voice_analysis',
  AI_PROCESSING = 'ai_processing',
}
```

**API Endpoints**:

#### POST `/api/consent/grant`
Grant user consent for a specific type.

**Request**:
```json
{
  "userId": "user-123",
  "consentType": "call_recording",
  "metadata": {
    "phoneNumber": "+966510010991"
  }
}
```

**Response**:
```json
{
  "success": true,
  "consent": {
    "id": "consent_1234567890_abc123",
    "userId": "user-123",
    "consentType": "call_recording",
    "status": "granted",
    "grantedAt": "2025-01-15T10:30:00.000Z",
    "expiresAt": "2026-01-15T10:30:00.000Z"
  }
}
```

#### POST `/api/consent/revoke`
Revoke previously granted consent.

**Request**:
```json
{
  "userId": "user-123",
  "consentType": "call_recording"
}
```

#### GET `/api/consent/check?userId=user-123&consentType=call_recording`
Check if user has valid consent.

**Response**:
```json
{
  "userId": "user-123",
  "consentType": "call_recording",
  "hasConsent": true
}
```

#### GET `/api/consent/user/:userId`
Get all consents for a user.

**Middleware Usage**:
```typescript
import { requireConsent, ConsentType } from './middleware/consent';

// Protect route - require consent before processing
router.post('/record-call', 
  requireConsent(ConsentType.CALL_RECORDING),
  async (req, res) => {
    // Call recording logic
  }
);
```

**Programmatic Usage**:
```typescript
import { grantConsent, hasConsent, revokeConsent, ConsentType } from './middleware/consent';

// Grant consent
const consent = grantConsent('user-123', ConsentType.CALL_RECORDING, {
  phoneNumber: '+966510010991',
  ipAddress: req.ip,
});

// Check consent
if (hasConsent('user-123', ConsentType.CALL_RECORDING)) {
  // Proceed with call recording
}

// Revoke consent
revokeConsent('user-123', ConsentType.CALL_RECORDING);
```

---

## 📊 Compliance Features

### HIPAA Compliance
- ✅ 7-year audit log retention
- ✅ PII/PHI redaction in all logs
- ✅ Encrypted audit trails
- ✅ Access logging with user attribution

### PDPL Compliance (Saudi Arabia)
- ✅ Granular consent management
- ✅ Consent expiry (1-year default)
- ✅ Revocation tracking
- ✅ User consent history

### NPHIES Integration
- ✅ BrainSAIT OID tagging in all logs/traces
- ✅ Health check endpoints for monitoring
- ✅ Structured audit logs for regulatory review

---

## 🚀 Getting Started

### 1. Install Dependencies
```bash
npm install
```

### 2. Configure Environment
```bash
cp .env.example .env
# Edit .env with your configuration
```

### 3. Start Observability Stack (Optional)
```bash
# Jaeger for traces
docker run -d --name jaeger \
  -p 16686:16686 \
  -p 4318:4318 \
  jaegertracing/all-in-one:latest

# Redis for health checks
docker run -d --name redis -p 6379:6379 redis:alpine
```

### 4. Build & Run
```bash
npm run build
npm start
```

### 5. Verify Health
```bash
# Liveness
curl http://localhost:3000/health/live

# Readiness
curl http://localhost:3000/health/ready

# Full health check
curl http://localhost:3000/health
```

---

## 📈 Monitoring

### Logs
```bash
# Watch application logs
tail -f logs/application-$(date +%Y-%m-%d).log

# Watch error logs
tail -f logs/error-$(date +%Y-%m-%d).log

# Watch audit logs
tail -f logs/audit/audit-$(date +%Y-%m-%d).log
```

### Traces
Access Jaeger UI: http://localhost:16686
- Service: `openai-realtime-sip`
- Filter by operation: `GET /health`, `POST /`, etc.

### Metrics
Coming in Phase 3: Prometheus metrics export

---

## 🔒 Security Best Practices

1. **PII Redaction**: All phone numbers, emails, and credentials are automatically redacted
2. **Audit Logging**: Every consent change is logged with user attribution
3. **Health Checks**: Monitor service health without exposing sensitive data
4. **Consent Enforcement**: Use `requireConsent()` middleware to enforce PDPL compliance

---

## 📚 Next Steps (Phase 3)

- [ ] Terraform infrastructure as code
- [ ] GitOps deployment pipeline
- [ ] Prometheus metrics export
- [ ] Grafana dashboards
- [ ] Comprehensive compliance documentation
- [ ] Security audit and penetration testing

---

## 📞 Support

For issues or questions:
- Create an issue in the repository
- Email: support@brainsait.com
- Documentation: `docs/`

---

**Phase 2 Status**: ✅ **100% Complete**
- Structured logging with PII redaction
- OpenTelemetry distributed tracing
- Health/readiness endpoints
- PDPL consent management

**Total**: 4 of 4 tasks complete
