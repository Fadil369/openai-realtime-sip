import express, { Request, Response } from "express";
import bodyParser from "body-parser";
import WebSocket from "ws";
import OpenAI from "openai";
import "dotenv/config";
import logger, { auditLog, sipLog } from "./utils/logger";
import initTelemetry from "./utils/telemetry";
import healthRoutes from "./routes/health";
import consentRoutes from "./middleware/consent";

// Environment Configuration
const PORT = Number(process.env.PORT ?? 8000);
const WEBHOOK_SECRET = process.env.OPENAI_WEBHOOK_SECRET;
const OPENAI_API_KEY = process.env.OPENAI_API_KEY;
const NODE_ENV = process.env.NODE_ENV ?? "development";
const LOG_LEVEL = process.env.LOG_LEVEL ?? "info";

// Validate required environment variables
if (!WEBHOOK_SECRET || !OPENAI_API_KEY) {
  logger.error("Missing required environment variables: OPENAI_WEBHOOK_SECRET, OPENAI_API_KEY");
  process.exit(1);
}

// Initialize OpenTelemetry
if (process.env.OTEL_ENABLED !== 'false') {
  initTelemetry();
}

// Initialize Express app
const app = express();
app.use(bodyParser.raw({ type: "*/*", limit: "10mb" }));
app.use(bodyParser.json());

// Mount routes
app.use(healthRoutes);
app.use('/api', consentRoutes);

// Initialize OpenAI client
const client = new OpenAI({ apiKey: OPENAI_API_KEY });

// Type Definitions
interface RealtimeCallEvent {
  type: string;
  data: {
    call_id: string;
    phone_number?: string;
    from?: string;
    to?: string;
  };
}

interface CallAcceptPayload {
  instructions: string;
  type: "realtime";
  model: string;
  voice?: string;
  temperature?: number;
  max_response_output_tokens?: number;
  modalities?: string[];
  tools?: any[];
  tool_choice?: string;
}

interface WebSocketMessage {
  type: string;
  [key: string]: any;
}

// Constants
const REALTIME_INCOMING_CALL = "realtime.call.incoming" as const;
const WEBSOCKET_RETRY_DELAY = 1000;
const WEBSOCKET_MAX_RETRIES = 3;

// Call Configuration
const CALL_ACCEPT_CONFIG: CallAcceptPayload = {
  instructions: `You are a professional customer support agent. 
  - Be polite, concise, and helpful
  - Speak clearly and at a moderate pace
  - Ask clarifying questions when needed
  - Speak in English unless the user requests a different language
  - If you don't know something, admit it honestly`,
  type: "realtime",
  model: "gpt-4o-realtime-preview-2024-12-17",
  voice: "alloy",
  temperature: 0.8,
  max_response_output_tokens: 4096,
  modalities: ["text", "audio"],
};

const WELCOME_GREETING = "Thank you for calling. How can I help you today?";

const RESPONSE_CREATE_EVENT = {
  type: "response.create",
  response: {
    modalities: ["text", "audio"],
    instructions: `Greet the user with: "${WELCOME_GREETING}"`,
  },
} as const;

// Logging Utility
class Logger {
  private static shouldLog(level: string): boolean {
    const levels = ["error", "warn", "info", "debug"];
    const currentLevel = levels.indexOf(LOG_LEVEL);
    const messageLevel = levels.indexOf(level);
    return messageLevel <= currentLevel;
  }

  static error(message: string, ...args: any[]): void {
    if (this.shouldLog("error")) {
      console.error(`❌ [ERROR] ${new Date().toISOString()} -`, message, ...args);
    }
  }

  static warn(message: string, ...args: any[]): void {
    if (this.shouldLog("warn")) {
      console.warn(`⚠️  [WARN] ${new Date().toISOString()} -`, message, ...args);
    }
  }

  static info(message: string, ...args: any[]): void {
    if (this.shouldLog("info")) {
      console.log(`ℹ️  [INFO] ${new Date().toISOString()} -`, message, ...args);
    }
  }

  static debug(message: string, ...args: any[]): void {
    if (this.shouldLog("debug")) {
      console.log(`🔍 [DEBUG] ${new Date().toISOString()} -`, message, ...args);
    }
  }

  static success(message: string, ...args: any[]): void {
    if (this.shouldLog("info")) {
      console.log(`✅ [SUCCESS] ${new Date().toISOString()} -`, message, ...args);
    }
  }
}

// Active WebSocket connections tracking
const activeConnections = new Map<string, WebSocket>();

// WebSocket Management
class RealtimeWebSocketManager {
  private ws: WebSocket | null = null;
  private callId: string;
  private reconnectAttempts = 0;
  private isClosing = false;

  constructor(callId: string) {
    this.callId = callId;
  }

  async connect(uri: string): Promise<void> {
    return new Promise((resolve, reject) => {
      try {
        Logger.info(`Connecting WebSocket for call: ${this.callId}`);

        this.ws = new WebSocket(uri, {
          headers: {
            Authorization: `Bearer ${OPENAI_API_KEY}`,
            "OpenAI-Beta": "realtime=v1",
          },
        });

        this.ws.on("open", () => {
          Logger.success(`WebSocket connected: ${this.callId}`);
          sipLog(this.callId, 'websocket_connected', { status: 'connected' });
          activeConnections.set(this.callId, this.ws!);
          
          // Send initial greeting
          this.sendMessage(RESPONSE_CREATE_EVENT);
          
          resolve();
        });

        this.ws.on("message", (data: WebSocket.Data) => {
          this.handleMessage(data);
        });

        this.ws.on("error", (error: Error) => {
          Logger.error(`WebSocket error for call ${this.callId}:`, error.message);
          reject(error);
        });

        this.ws.on("close", (code: number, reason: Buffer) => {
          const reasonText = reason.toString("utf8") || "No reason provided";
          Logger.warn(`WebSocket closed for call ${this.callId}:`, {
            code,
            reason: reasonText,
          });
          
          activeConnections.delete(this.callId);
          
          // Attempt reconnection if not intentionally closing
          if (!this.isClosing && this.reconnectAttempts < WEBSOCKET_MAX_RETRIES) {
            this.reconnectAttempts++;
            Logger.info(`Attempting reconnection ${this.reconnectAttempts}/${WEBSOCKET_MAX_RETRIES}`);
            setTimeout(() => this.connect(uri), WEBSOCKET_RETRY_DELAY * this.reconnectAttempts);
          }
        });

      } catch (error) {
        Logger.error(`Failed to create WebSocket connection:`, error);
        reject(error);
      }
    });
  }

  private handleMessage(data: WebSocket.Data): void {
    try {
      const text = typeof data === "string" ? data : data.toString("utf8");
      const message: WebSocketMessage = JSON.parse(text);

      Logger.debug(`Received message type: ${message.type}`);

      switch (message.type) {
        case "session.created":
          Logger.info(`Session created for call: ${this.callId}`);
          break;

        case "response.done":
          Logger.info(`Response completed for call: ${this.callId}`);
          break;

        case "conversation.item.created":
          Logger.debug(`Conversation item created:`, message);
          break;

        case "error":
          Logger.error(`OpenAI error for call ${this.callId}:`, message);
          break;

        case "rate_limits.updated":
          Logger.debug(`Rate limits updated:`, message);
          break;

        default:
          if (NODE_ENV === "development") {
            Logger.debug(`Unhandled message type: ${message.type}`, message);
          }
      }
    } catch (error) {
      Logger.error(`Error parsing WebSocket message:`, error);
    }
  }

  sendMessage(message: any): void {
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      const payload = JSON.stringify(message);
      this.ws.send(payload);
      Logger.debug(`Sent message:`, message.type);
    } else {
      Logger.warn(`Cannot send message, WebSocket not open for call: ${this.callId}`);
    }
  }

  close(): void {
    this.isClosing = true;
    if (this.ws) {
      this.ws.close(1000, "Normal closure");
      activeConnections.delete(this.callId);
    }
  }
}

// Call Management
async function acceptCall(callId: string): Promise<boolean> {
  try {
    Logger.info(`Accepting call: ${callId}`);

    const response = await fetch(
      `https://api.openai.com/v1/realtime/calls/${encodeURIComponent(callId)}/accept`,
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${OPENAI_API_KEY}`,
          "Content-Type": "application/json",
          "OpenAI-Beta": "realtime=v1",
        },
        body: JSON.stringify(CALL_ACCEPT_CONFIG),
      }
    );

    if (!response.ok) {
      const errorText = await response.text().catch(() => "Unknown error");
      Logger.error(`Failed to accept call ${callId}:`, {
        status: response.status,
        statusText: response.statusText,
        error: errorText,
      });
      return false;
    }

    const result = await response.json();
    Logger.success(`Call accepted successfully:`, result);
    return true;

  } catch (error) {
    Logger.error(`Exception while accepting call ${callId}:`, error);
    return false;
  }
}

async function connectWebSocket(callId: string, delay: number = 0): Promise<void> {
  try {
    const wssUrl = `wss://api.openai.com/v1/realtime?call_id=${encodeURIComponent(callId)}`;
    
    const connectFn = async () => {
      const wsManager = new RealtimeWebSocketManager(callId);
      await wsManager.connect(wssUrl);
    };

    if (delay > 0) {
      setTimeout(connectFn, delay);
    } else {
      await connectFn();
    }
  } catch (error) {
    Logger.error(`Error connecting WebSocket for call ${callId}:`, error);
    throw error;
  }
}

// Webhook Handler
async function handleIncomingCall(event: RealtimeCallEvent): Promise<boolean> {
  const { call_id, phone_number, from, to } = event.data;

  Logger.info(`📞 Incoming call received:`, {
    callId: call_id,
    from: from ?? phone_number,
    to: to,
  });

  // Audit log for incoming call
  auditLog('INCOMING_CALL', {
    callId: call_id,
    from: from ?? phone_number,
    to: to,
    timestamp: new Date().toISOString(),
  });

  // SIP call log
  sipLog(call_id, 'incoming_call', {
    from: from ?? phone_number,
    to: to,
  });

  // Accept the call
  const accepted = await acceptCall(call_id);
  if (!accepted) {
    Logger.error(`Failed to accept call: ${call_id}`);
    sipLog(call_id, 'call_accept_failed', { reason: 'API error' });
    return false;
  }

  sipLog(call_id, 'call_accepted', { status: 'success' });

  // Connect WebSocket with small delay to ensure call is ready
  await connectWebSocket(call_id, 500);

  return true;
}

// API Routes
app.get("/health", (_req: Request, res: Response) => {
  const health = {
    status: "healthy",
    timestamp: new Date().toISOString(),
    activeConnections: activeConnections.size,
    uptime: process.uptime(),
    environment: NODE_ENV,
  };
  
  res.json(health);
});

app.get("/", (_req: Request, res: Response) => {
  res.json({
    service: "OpenAI Realtime SIP Server",
    version: "1.0.0",
    status: "running",
    endpoints: {
      webhook: "POST /",
      health: "GET /health",
      stats: "GET /stats",
    },
  });
});

app.get("/stats", (_req: Request, res: Response) => {
  const stats = {
    activeConnections: activeConnections.size,
    activeCalls: Array.from(activeConnections.keys()),
    uptime: process.uptime(),
    memory: process.memoryUsage(),
    timestamp: new Date().toISOString(),
  };
  
  res.json(stats);
});

// Main Webhook Endpoint
app.post("/", async (req: Request, res: Response) => {
  try {
    // Verify webhook signature
    const event = await client.webhooks.unwrap(
      req.body.toString("utf8"),
      req.headers as Record<string, string>,
      WEBHOOK_SECRET
    );

    const eventType = (event as any)?.type;
    Logger.info(`Received webhook event: ${eventType}`);

    // Handle incoming call event
    if (eventType === REALTIME_INCOMING_CALL) {
      const callEvent = event as RealtimeCallEvent;
      const success = await handleIncomingCall(callEvent);
      
      if (!success) {
        return res.status(500).json({ error: "Failed to handle incoming call" });
      }
      
      return res.status(200).json({ status: "success", message: "Call accepted" });
    }

    // Handle other event types
    Logger.debug(`Unhandled event type: ${eventType}`);
    return res.status(200).json({ status: "acknowledged" });

  } catch (error: any) {
    const errorMessage = String(error?.message ?? "Unknown error");

    // Handle signature validation errors
    if (
      error?.name === "InvalidWebhookSignatureError" ||
      errorMessage.toLowerCase().includes("invalid signature")
    ) {
      Logger.error("Invalid webhook signature");
      return res.status(400).json({ error: "Invalid webhook signature" });
    }

    // Handle other errors
    Logger.error("Webhook processing error:", error);
    return res.status(500).json({ error: "Internal server error" });
  }
});

// Graceful Shutdown
function gracefulShutdown(signal: string): void {
  Logger.info(`${signal} received. Shutting down gracefully...`);

  // Close all active WebSocket connections
  activeConnections.forEach((ws, callId) => {
    Logger.info(`Closing WebSocket for call: ${callId}`);
    ws.close(1000, "Server shutting down");
  });

  activeConnections.clear();

  process.exit(0);
}

process.on("SIGTERM", () => gracefulShutdown("SIGTERM"));
process.on("SIGINT", () => gracefulShutdown("SIGINT"));

// Unhandled Error Handlers
process.on("unhandledRejection", (reason, promise) => {
  Logger.error("Unhandled Promise Rejection:", reason);
});

process.on("uncaughtException", (error) => {
  Logger.error("Uncaught Exception:", error);
  process.exit(1);
});

// Start Server
const server = app.listen(PORT, () => {
  Logger.success(`🚀 OpenAI Realtime SIP Server running`);
  Logger.info(`   Port: ${PORT}`);
  Logger.info(`   Environment: ${NODE_ENV}`);
  Logger.info(`   Log Level: ${LOG_LEVEL}`);
  Logger.info(`   Webhook endpoint: http://localhost:${PORT}/`);
  Logger.info(`   Health check: http://localhost:${PORT}/health`);
});

export { app, server };
