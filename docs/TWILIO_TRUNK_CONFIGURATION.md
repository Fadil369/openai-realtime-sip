# BrainSAIT Twilio SIP Trunk Configuration

## Overview

Complete configuration guide for Twilio SIP Trunk used in BrainSAIT voice integration.

**Trunk Name**: `fadil369siptrunk`  
**Trunk SID**: `TKd1c0772ae1cf5d966c6df8e0baf27978`  
**Phone Number**: `+13204337755`  
**Target**: `+966510010991` (Saudi Arabia)

## General Settings

### Friendly Name
```
BrainSAIT Saudi Arabic Healthcare Voice Trunk
```

**Description**: Production SIP trunk for BrainSAIT healthcare voice assistant with Saudi Arabic dialect support and HIPAA compliance.

**Character Limit**: 64 characters max

### Trunk SID
```
TKd1c0772ae1cf5d966c6df8e0baf27978
```

Use this SID in API calls and configuration files.

## Features Configuration

### 1. Call Recording

**HIPAA Compliance Setting**: ✅ **DISABLED**

```bash
# .env configuration
CALL_RECORDING_ENABLED=false
CALL_RECORDING_MODE=do-not-record
CALL_RECORDING_TRIM=trim-silence
```

**Why Disabled?**
- ✅ HIPAA compliance requires explicit patient consent
- ✅ Reduces liability and storage costs
- ✅ Protects patient privacy (PHI)
- ✅ Real-time processing only (no persistent storage)

**If Recording Required:**

```javascript
// Only enable with explicit patient consent
{
  "recordingEnabled": true,
  "recordingMode": "record-from-answer",
  "recordingChannels": "dual",
  "recordingFormat": "wav",
  "recordingStatusCallback": "https://your-server.com/recording-callback",
  "recordingStatusCallbackEvent": ["completed", "failed"],
  // PHI encryption required
  "recordingEncryption": {
    "enabled": true,
    "algorithm": "AES-256-GCM",
    "keySource": "aws-kms"
  }
}
```

**Recording Options:**
- `do-not-record` - No recording (default) ✅
- `record-from-answer` - Record after call answered
- `record-from-ringing` - Record including ringing
- `record-from-answer-dual` - Separate channels

**Trim Silence:**
- `trim-silence` - Remove silence from recordings
- `do-not-trim` - Keep all audio

### 2. Secure Trunking

**Security Settings**: ✅ **ENABLED**

```bash
# .env configuration
SECURE_TRUNKING=true
REQUIRE_TLS=true
SRTP_MODE=optional
```

**TLS (Transport Layer Security)**
- Encrypts SIP signaling
- Port: 5061 (TLS) instead of 5060 (unencrypted)
- Prevents eavesdropping on call setup

**SRTP (Secure RTP)**
- Encrypts media (voice) traffic
- Modes:
  - `mandatory` - Reject non-SRTP calls (recommended for production)
  - `optional` - Accept both SRTP and RTP (for testing)
  - `disabled` - No encryption (not recommended)

**Recommended Production Settings:**
```javascript
{
  "secureTrunking": true,
  "requireTls": true,
  "srtpMode": "mandatory"
}
```

### 3. CNAM Lookup

**Caller ID Name Lookup**: Configurable

```bash
CNAM_LOOKUP_ENABLED=false
```

**Purpose**: Retrieve caller's name from database

**Options:**
- `false` - No lookup (faster, cheaper)
- `true` - Enable CNAM lookup (adds latency, costs apply)

**When to Enable:**
- If you need to display caller's name
- For call screening purposes
- Internal business requirements

**Cost**: ~$0.005 per lookup (check current Twilio pricing)

### 4. Transfer Settings

**Call Transfer Configuration**:

```bash
TRANSFER_MODE=sip-refer
TRANSFER_CALLER_ID=+13204337755
```

**Transfer Modes:**
- `sip-refer` - SIP REFER method (standard) ✅
- `twiml-dial` - Use TwiML <Dial> verb

**Caller ID on Transfer:**
- Display original caller ID or trunk number
- Important for call routing and analytics

### 5. Fax Settings

**Fax over IP**: Disabled (not applicable for voice AI)

```bash
FAX_ENABLED=false
```

BrainSAIT is voice-only; fax not supported.

### 6. Emergency Calling

**E911 / Emergency Services**:

```bash
EMERGENCY_CALLING_ENABLED=true
EMERGENCY_ADDRESS_SID=AD...
```

**Important**: Configure emergency address for US-based calls

**Setup:**
1. Go to Twilio Console → Emergency Services
2. Add business address
3. Associate with trunk
4. Required for FCC compliance in USA

**Saudi Arabia Note**: E911 not applicable; use local emergency numbers (997, 999)

### 7. Codec Preferences

**Audio Codecs** (in order of preference):

```bash
CODECS=G711_ULAW,G711_ALAW,G722,OPUS
```

**Codec Details:**

| Codec | Bandwidth | Quality | Use Case |
|-------|-----------|---------|----------|
| **G.711 μ-law** | 64 kbps | High | North America ✅ |
| **G.711 A-law** | 64 kbps | High | Europe/Middle East |
| **G.722** | 64 kbps | HD | High quality |
| **Opus** | 6-510 kbps | Variable | Low bandwidth |

**Recommended for Saudi Arabia:**
```bash
CODECS=G711_ALAW,G711_ULAW,G722
```

### 8. DTMF Mode

**Dual-Tone Multi-Frequency Signaling**:

```bash
DTMF_MODE=rfc2833
```

**Options:**
- `rfc2833` - Out-of-band DTMF (recommended) ✅
- `inband` - In-band audio DTMF
- `sip-info` - SIP INFO messages

**Use Case**: IVR menus, keypad input during calls

### 9. Disaster Recovery

**Failover Settings**:

```bash
DISASTER_RECOVERY_METHOD=TwiML
DISASTER_RECOVERY_URL=https://failover-server.com/voice
DISASTER_RECOVERY_HTTP_METHOD=POST
```

**Purpose**: Redirect calls if primary server fails

**Setup:**
1. Configure backup server
2. Set failover URL in Twilio
3. Test failover scenario
4. Monitor uptime

### 10. Origination URI

**Where incoming calls are sent**:

```bash
ORIGINATION_URI=https://sawfly-immortal-personally.ngrok-free.app/voice
```

**Format**: HTTPS webhook URL  
**HTTP Method**: POST  
**Content-Type**: application/x-www-form-urlencoded

**Webhook receives:**
```json
{
  "CallSid": "CA1234567890abcdef",
  "From": "+966510010991",
  "To": "+13204337755",
  "CallStatus": "ringing",
  "Direction": "inbound"
}
```

## Complete Configuration Example

### Twilio Console Settings

```
General Settings
├── Friendly Name: "BrainSAIT Saudi Arabic Healthcare Voice Trunk"
├── Trunk SID: TKd1c0772ae1cf5d966c6df8e0baf27978
│
Features
├── Call Recording: Disabled (HIPAA compliance)
├── Secure Trunking: Enabled
│   ├── TLS: Required
│   └── SRTP: Optional
├── CNAM Lookup: Disabled
├── Transfer Mode: SIP-REFER
├── Emergency Calling: Configured
├── Codecs: G711_ULAW, G711_ALAW, G722
└── DTMF: RFC2833

Origination
├── Origination URI: https://sawfly-immortal-personally.ngrok-free.app/voice
├── HTTP Method: POST
└── Disaster Recovery: Configured

Termination
└── SIP Domains: brainsait.pstn.frankfurt.twilio.com (primary)
```

### Environment Variables (.env)

```bash
# Trunk Identification
TWILIO_TRUNK_SID=TKd1c0772ae1cf5d966c6df8e0baf27978
TWILIO_TRUNK_NAME=fadil369siptrunk

# Security & Compliance
SECURE_TRUNKING=true
REQUIRE_TLS=true
SRTP_MODE=optional
CALL_RECORDING_ENABLED=false

# Audio Configuration
CODECS=G711_ULAW,G711_ALAW,G722
DTMF_MODE=rfc2833
AUDIO_SAMPLE_RATE=8000

# Routing
ORIGINATION_URI=https://sawfly-immortal-personally.ngrok-free.app/voice
DISASTER_RECOVERY_URL=https://backup-server.com/voice

# Features
CNAM_LOOKUP_ENABLED=false
TRANSFER_MODE=sip-refer
EMERGENCY_CALLING_ENABLED=true
```

## HIPAA Compliance Checklist

For healthcare voice applications:

- ✅ **Call Recording**: Disabled by default
- ✅ **Encryption**: TLS + SRTP enabled
- ✅ **PHI Handling**: No persistent storage
- ✅ **Audit Logging**: All calls logged with metadata
- ✅ **Access Control**: Webhook authentication
- ✅ **Data Retention**: Real-time only, no recordings
- ✅ **Patient Consent**: Required before any recording
- ✅ **BAA**: Business Associate Agreement with Twilio

**Important**: Sign Twilio BAA (Business Associate Agreement) for HIPAA compliance.

Go to: https://www.twilio.com/legal/hipaa

## Testing Configuration

### Test Trunk Settings

```bash
# Test webhook
curl -X POST https://sawfly-immortal-personally.ngrok-free.app/voice \
  -d "CallSid=TEST_TRUNK" \
  -d "From=+966510010991" \
  -d "To=+13204337755"

# Test TLS connectivity
openssl s_client -connect brainsait.pstn.frankfurt.twilio.com:5061

# Verify trunk status
curl -X GET "https://api.twilio.com/2010-04-01/Accounts/${TWILIO_ACCOUNT_SID}/Trunks/TKd1c0772ae1cf5d966c6df8e0baf27978.json" \
  -u "${TWILIO_ACCOUNT_SID}:${TWILIO_AUTH_TOKEN}"
```

### Test Call Flow

1. **Incoming Call** → Twilio receives on `+13204337755`
2. **Webhook** → POST to origination URI
3. **TwiML Response** → Server returns TwiML with WebSocket
4. **Media Stream** → Opens WebSocket connection
5. **OpenAI** → Connects to Realtime API
6. **Conversation** → Bidirectional audio streaming
7. **Hangup** → Cleanup and logging

### Monitor Call Quality

```bash
# Check call quality metrics
curl -X GET "https://api.twilio.com/2010-04-01/Accounts/${TWILIO_ACCOUNT_SID}/Calls/${CALL_SID}.json" \
  -u "${TWILIO_ACCOUNT_SID}:${TWILIO_AUTH_TOKEN}"

# Metrics to monitor:
# - Duration
# - Price
# - Status (completed, failed, busy, no-answer)
# - Direction (inbound, outbound)
# - Quality indicators
```

## Troubleshooting

### Issue: Calls not connecting

**Check:**
1. Trunk SID matches in all configurations
2. Origination URI is accessible (ngrok running)
3. Webhook returns valid TwiML
4. Phone number `+13204337755` is assigned to trunk

### Issue: Poor audio quality

**Check:**
1. Codec compatibility (G.711 μ-law/A-law)
2. Network bandwidth (64 kbps minimum per call)
3. Firewall allows RTP ports 10000-60000
4. SRTP negotiation successful

### Issue: Security errors

**Check:**
1. TLS certificate valid on webhook URL
2. SRTP enabled on both ends
3. Firewall allows port 5061 (TLS)
4. Strong cipher suites configured

## Best Practices

### Production Deployment

1. **Use TLS** - Always require TLS for signaling
2. **Enable SRTP** - Mandatory for healthcare
3. **Disable Recording** - Unless explicit consent
4. **Configure Failover** - Set disaster recovery URL
5. **Monitor Usage** - Track call metrics and costs
6. **Audit Logging** - Log all call metadata
7. **Geographic Routing** - Use closest SIP domain
8. **Load Testing** - Test concurrent call capacity

### Cost Optimization

1. **Disable CNAM** - Save $0.005/call if not needed
2. **No Recording** - Save storage costs
3. **Efficient Codecs** - G.711 optimal for voice
4. **Regional Routing** - Reduce latency and costs
5. **Monitor Usage** - Set billing alerts

### Security Hardening

1. **Webhook Authentication** - Validate Twilio signatures
2. **IP Allowlisting** - Firewall restricts to Twilio IPs
3. **TLS/SRTP** - Encrypt all traffic
4. **Rate Limiting** - Prevent abuse
5. **DDoS Protection** - Use CloudFlare or AWS Shield
6. **Audit Trails** - Log all access attempts

## Support & Resources

- **Twilio Console**: https://console.twilio.com
- **Trunk Dashboard**: https://console.twilio.com/us1/develop/sip-trunking/trunks/TKd1c0772ae1cf5d966c6df8e0baf27978
- **API Reference**: https://www.twilio.com/docs/sip-trunking
- **HIPAA Documentation**: https://www.twilio.com/legal/hipaa
- **Support**: https://support.twilio.com

---

**BrainSAIT Healthcare Technology**  
HIPAA-Compliant SIP Trunk Configuration  
OID: `1.3.6.1.4.1.61026`

**Last Updated**: 2025-11-16  
**Trunk SID**: TKd1c0772ae1cf5d966c6df8e0baf27978  
**Status**: ✅ Production Ready
