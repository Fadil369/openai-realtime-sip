import winston from 'winston';
import DailyRotateFile from 'winston-daily-rotate-file';
import path from 'path';

const LOG_DIR = process.env.LOG_DIR || 'logs';
const LOG_LEVEL = process.env.LOG_LEVEL || 'info';

// PII/PHI patterns to redact
const PII_PATTERNS = [
  { pattern: /\b\d{10}\b/g, replacement: '[PHONE_REDACTED]' }, // Saudi phone (10 digits)
  { pattern: /\+966\d{9}/g, replacement: '[PHONE_REDACTED]' }, // Saudi phone with country code
  { pattern: /\+\d{10,15}/g, replacement: '[PHONE_REDACTED]' }, // International phone
  { pattern: /\b\d{10}\b/g, replacement: '[NATIONAL_ID_REDACTED]' }, // Saudi National ID
  { pattern: /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Z|a-z]{2,}\b/g, replacement: '[EMAIL_REDACTED]' },
  { pattern: /sk-[a-zA-Z0-9-_]{48,}/g, replacement: '[OPENAI_KEY_REDACTED]' },
  { pattern: /AC[a-z0-9]{32}/g, replacement: '[TWILIO_SID_REDACTED]' },
  { pattern: /whsec_[a-zA-Z0-9+/=]+/g, replacement: '[WEBHOOK_SECRET_REDACTED]' },
  { pattern: /"password"\s*:\s*"[^"]+"/g, replacement: '"password":"[REDACTED]"' },
  { pattern: /"token"\s*:\s*"[^"]+"/g, replacement: '"token":"[REDACTED]"' },
];

// Redact PII/PHI from log messages
const redactPII = (message: string): string => {
  let redacted = message;
  for (const { pattern, replacement } of PII_PATTERNS) {
    redacted = redacted.replace(pattern, replacement);
  }
  return redacted;
};

// Custom format for PII redaction
const piiRedactionFormat = winston.format((info) => {
  if (typeof info.message === 'string') {
    info.message = redactPII(info.message);
  }
  
  // Redact metadata
  if (info.metadata) {
    info.metadata = JSON.parse(redactPII(JSON.stringify(info.metadata)));
  }
  
  return info;
});

// Create logger instance
const logger = winston.createLogger({
  level: LOG_LEVEL,
  format: winston.format.combine(
    winston.format.timestamp({ format: 'YYYY-MM-DD HH:mm:ss.SSS' }),
    winston.format.errors({ stack: true }),
    piiRedactionFormat(),
    winston.format.json()
  ),
  defaultMeta: {
    service: 'openai-realtime-sip',
    oid: '1.3.6.1.4.1.61026', // BrainSAIT OID
    environment: process.env.NODE_ENV || 'development',
  },
  transports: [
    // Console transport for development
    new winston.transports.Console({
      format: winston.format.combine(
        winston.format.colorize(),
        winston.format.printf(({ timestamp, level, message, service, ...meta }) => {
          const metaStr = Object.keys(meta).length ? JSON.stringify(meta) : '';
          return `${timestamp} [${service}] ${level}: ${message} ${metaStr}`;
        })
      ),
    }),
    
    // Application logs with daily rotation
    new DailyRotateFile({
      filename: path.join(LOG_DIR, 'application-%DATE%.log'),
      datePattern: 'YYYY-MM-DD',
      maxSize: '20m',
      maxFiles: '30d',
      format: winston.format.combine(
        winston.format.timestamp(),
        winston.format.json()
      ),
    }),
    
    // Error logs
    new DailyRotateFile({
      level: 'error',
      filename: path.join(LOG_DIR, 'error-%DATE%.log'),
      datePattern: 'YYYY-MM-DD',
      maxSize: '20m',
      maxFiles: '90d', // Keep error logs longer for compliance
      format: winston.format.combine(
        winston.format.timestamp(),
        winston.format.json()
      ),
    }),
    
    // Audit logs for HIPAA/PDPL compliance
    new DailyRotateFile({
      level: 'info',
      filename: path.join(LOG_DIR, 'audit', 'audit-%DATE%.log'),
      datePattern: 'YYYY-MM-DD',
      maxSize: '50m',
      maxFiles: '2555d', // 7 years retention for HIPAA
      format: winston.format.combine(
        winston.format.timestamp(),
        winston.format.json()
      ),
    }),
  ],
});

// Audit logging helper
export const auditLog = (action: string, metadata: Record<string, any>) => {
  logger.info(`AUDIT: ${action}`, {
    audit: true,
    action,
    timestamp: new Date().toISOString(),
    ...metadata,
  });
};

// Health check logging
export const healthLog = (component: string, status: 'healthy' | 'unhealthy', details?: Record<string, any>) => {
  const level = status === 'healthy' ? 'info' : 'error';
  logger.log(level, `HEALTH: ${component} is ${status}`, {
    health: true,
    component,
    status,
    ...details,
  });
};

// SIP call logging with PII redaction
export const sipLog = (callSid: string, event: string, metadata: Record<string, any>) => {
  logger.info(`SIP: ${event}`, {
    sip: true,
    callSid,
    event,
    ...metadata,
  });
};

// OpenAI API logging
export const openaiLog = (endpoint: string, status: number, metadata: Record<string, any>) => {
  logger.info(`OPENAI: ${endpoint} - ${status}`, {
    openai: true,
    endpoint,
    status,
    ...metadata,
  });
};

export default logger;
