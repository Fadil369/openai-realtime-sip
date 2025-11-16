"""
BRAINSAIT: Express Server for Twilio Webhooks
Handles incoming SIP calls from Twilio and bridges to OpenAI Realtime API

Twilio Phone: +13204337755
Saudi Target: +966510010991
"""

const express = require('express');
const WebSocket = require('ws');
const dotenv = require('dotenv');

dotenv.config();

const app = express();
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Configuration
const PORT = process.env.PORT || 3000;
const OPENAI_API_KEY = process.env.OPENAI_API_KEY;
const OPENAI_MODEL = process.env.OPENAI_FINE_TUNED_MODEL || 'gpt-4o-realtime-preview-2024-10-01';
const TWILIO_ACCOUNT_SID = process.env.TWILIO_ACCOUNT_SID;
const TWILIO_PHONE = process.env.TWILIO_PHONE_NUMBER;
const SAUDI_PHONE = process.env.SAUDI_PHONE_NUMBER;

// Active sessions
const activeSessions = new Map();

console.log('=' .repeat(80));
console.log('📞 BrainSAIT Twilio + OpenAI Realtime Server');
console.log('=' .repeat(80));
console.log(`   Twilio Account: ${TWILIO_ACCOUNT_SID}`);
console.log(`   Twilio Phone: ${TWILIO_PHONE}`);
console.log(`   Saudi Target: ${SAUDI_PHONE}`);
console.log(`   OpenAI Model: ${OPENAI_MODEL}`);
console.log(`   Port: ${PORT}`);
console.log('=' .repeat(80));

// Health check
app.get('/health', (req, res) => {
  res.json({
    status: 'healthy',
    service: 'BrainSAIT Twilio SIP',
    twilio_phone: TWILIO_PHONE,
    saudi_phone: SAUDI_PHONE,
    active_sessions: activeSessions.size,
    timestamp: new Date().toISOString()
  });
});

// Twilio incoming call webhook
app.post('/voice', (req, res) => {
  const { CallSid, From, To } = req.body;
  
  console.log('=' .repeat(80));
  console.log('📞 Incoming Call');
  console.log(`   Call SID: ${CallSid}`);
  console.log(`   From: ${From}`);
  console.log(`   To: ${To}`);
  console.log(`   Time: ${new Date().toISOString()}`);
  console.log('=' .repeat(80));

  // TwiML response to connect WebSocket stream
  const twiml = `<?xml version="1.0" encoding="UTF-8"?>
<Response>
    <Say voice="Polly.Zeina" language="ar-SA">
        مرحباً بك في BrainSAIT. المساعد الصحي السعودي.
    </Say>
    <Connect>
        <Stream url="wss://${req.hostname}/media-stream" />
    </Connect>
</Response>`;

  res.type('text/xml');
  res.send(twiml);
});

// WebSocket server for media streams
const wss = new WebSocket.Server({ noServer: true });

wss.on('connection', async (ws) => {
  console.log('🔌 WebSocket connected from Twilio');
  
  let callSid = null;
  let openaiWs = null;
  let streamSid = null;

  ws.on('message', async (message) => {
    try {
      const event = JSON.parse(message);

      switch (event.event) {
        case 'start':
          callSid = event.start.callSid;
          streamSid = event.start.streamSid;
          
          console.log(`✓ Stream started: ${streamSid}`);
          console.log(`   Call SID: ${callSid}`);
          
          // Connect to OpenAI Realtime API
          if (OPENAI_API_KEY) {
            try {
              openaiWs = new WebSocket(
                `wss://api.openai.com/v1/realtime?model=${OPENAI_MODEL}`,
                {
                  headers: {
                    'Authorization': `Bearer ${OPENAI_API_KEY}`,
                    'OpenAI-Beta': 'realtime=v1'
                  }
                }
              );

              openaiWs.on('open', () => {
                console.log('✓ Connected to OpenAI Realtime API');
                
                // Configure session for Saudi Arabic
                const config = {
                  type: 'session.update',
                  session: {
                    modalities: ['text', 'audio'],
                    instructions: 'أنت مساعد صحي سعودي من BrainSAIT. تتحدث باللهجة السعودية النجدية بشكل طبيعي.',
                    voice: 'alloy',
                    input_audio_format: 'g711_ulaw',
                    output_audio_format: 'g711_ulaw',
                    turn_detection: {
                      type: 'server_vad',
                      threshold: 0.5,
                      silence_duration_ms: 500
                    },
                    temperature: 0.8
                  }
                };
                
                openaiWs.send(JSON.stringify(config));
              });

              openaiWs.on('message', (data) => {
                const response = JSON.parse(data);
                
                if (response.type === 'response.audio.delta' && response.delta) {
                  // Forward audio to Twilio
                  const audioMessage = {
                    event: 'media',
                    streamSid: streamSid,
                    media: {
                      payload: response.delta
                    }
                  };
                  ws.send(JSON.stringify(audioMessage));
                }
                
                if (response.type === 'response.audio_transcript.done') {
                  console.log(`📝 Assistant: ${response.transcript}`);
                }
                
                if (response.type === 'conversation.item.input_audio_transcription.completed') {
                  console.log(`📝 User: ${response.transcript}`);
                }
              });

              openaiWs.on('error', (error) => {
                console.error('❌ OpenAI WebSocket error:', error.message);
              });

              openaiWs.on('close', () => {
                console.log('✓ OpenAI WebSocket closed');
              });

              activeSessions.set(callSid, { ws, openaiWs, streamSid });

            } catch (error) {
              console.error('❌ Failed to connect to OpenAI:', error.message);
            }
          } else {
            console.warn('⚠️  OPENAI_API_KEY not set - audio streaming disabled');
          }
          break;

        case 'media':
          // Forward audio from Twilio to OpenAI
          if (openaiWs && openaiWs.readyState === WebSocket.OPEN) {
            const audioEvent = {
              type: 'input_audio_buffer.append',
              audio: event.media.payload
            };
            openaiWs.send(JSON.stringify(audioEvent));
          }
          break;

        case 'stop':
          console.log(`✓ Stream stopped: ${streamSid}`);
          if (openaiWs) {
            openaiWs.close();
          }
          activeSessions.delete(callSid);
          break;
      }
    } catch (error) {
      console.error('❌ Error processing message:', error.message);
    }
  });

  ws.on('close', () => {
    console.log('✓ Twilio WebSocket closed');
    if (openaiWs) {
      openaiWs.close();
    }
    if (callSid) {
      activeSessions.delete(callSid);
    }
  });
});

// HTTP server upgrade for WebSocket
const server = app.listen(PORT, () => {
  console.log(`✅ Server running on port ${PORT}`);
  console.log(`   WebSocket: ws://localhost:${PORT}/media-stream`);
  console.log(`   Webhook: http://localhost:${PORT}/voice`);
  console.log(`   Health: http://localhost:${PORT}/health`);
});

server.on('upgrade', (request, socket, head) => {
  if (request.url === '/media-stream') {
    wss.handleUpgrade(request, socket, head, (ws) => {
      wss.emit('connection', ws, request);
    });
  } else {
    socket.destroy();
  }
});

// Graceful shutdown
process.on('SIGTERM', () => {
  console.log('⚠️  SIGTERM received, closing server...');
  server.close(() => {
    console.log('✓ Server closed');
    process.exit(0);
  });
});
