/**
 * BRAINSAIT: Configuration constants for OpenAI Realtime SIP integration
 * BILINGUAL: Supports Arabic and English voice interactions
 * MEDICAL: Healthcare-compliant voice processing
 */

// BRAINSAIT OID System
export const BRAINSAIT_OID = {
  BASE: '1.3.6.1.4.1.61026',
  SUDAN: {
    BASE: '1.3.6.1.4.1.61026.1',
    PATIENTS: '1.3.6.1.4.1.61026.1.1',
    PROVIDERS: '1.3.6.1.4.1.61026.1.2',
    ORGANIZATIONS: '1.3.6.1.4.1.61026.1.3',
    FACILITIES: '1.3.6.1.4.1.61026.1.4',
  },
  SAUDI: {
    BASE: '1.3.6.1.4.1.61026.2',
    PATIENTS: '1.3.6.1.4.1.61026.2.1',
    PROVIDERS: '1.3.6.1.4.1.61026.2.2',
    ORGANIZATIONS: '1.3.6.1.4.1.61026.2.3',
    FACILITIES: '1.3.6.1.4.1.61026.2.4',
  },
} as const;

// Voice & Language Configuration
export const VOICE_CONFIG = {
  ARABIC: {
    LOCALE: 'ar-SA',
    VOICE_ID: 'alloy', // OpenAI voice (will be fine-tuned for Saudi dialect)
    SAMPLE_RATE: 24000,
    ENCODING: 'pcm16',
    DIALECT: 'najdi', // Saudi Najdi dialect
  },
  ENGLISH: {
    LOCALE: 'en-US',
    VOICE_ID: 'alloy',
    SAMPLE_RATE: 24000,
    ENCODING: 'pcm16',
  },
} as const;

// SIP Configuration
export const SIP_CONFIG = {
  DEFAULT_PORT: 5060,
  TRANSPORT: 'UDP' as const,
  MAX_FORWARDS: 70,
  SESSION_TIMEOUT: 3600, // 1 hour
  RTP_PORT_RANGE: {
    MIN: 10000,
    MAX: 20000,
  },
} as const;

// OpenAI Realtime API
export const OPENAI_CONFIG = {
  MODEL: 'gpt-4o-realtime-preview-2024-10-01',
  VOICE: 'alloy',
  MODALITIES: ['text', 'audio'] as const,
  INSTRUCTIONS: `You are a BrainSAIT healthcare assistant. 
You support both Arabic (Saudi dialect) and English.
You must maintain HIPAA compliance and never log PHI.
Be professional, empathetic, and culturally sensitive.`,
  TURN_DETECTION: {
    type: 'server_vad' as const,
    threshold: 0.5,
    prefix_padding_ms: 300,
    silence_duration_ms: 500,
  },
} as const;

// Audio Processing
export const AUDIO_CONFIG = {
  SAMPLE_RATE: 24000,
  CHANNELS: 1,
  BIT_DEPTH: 16,
  FRAME_SIZE: 480, // 20ms at 24kHz
  MAX_SILENCE_MS: 500,
  NOISE_REDUCTION: true,
} as const;

// HIPAA Compliance
export const COMPLIANCE_CONFIG = {
  ENCRYPT_AUDIO: true,
  AUDIT_LOG_LEVEL: 'detailed' as const,
  PHI_MASKING: true,
  SESSION_RECORDING: false, // Don't record by default for privacy
  MAX_SESSION_DURATION: 3600, // 1 hour max
} as const;

// Pipeline Configuration
export const PIPELINE_CONFIG = {
  DATA_DIR: 'data',
  DOWNLOADS_DIR: 'data/downloads',
  CLEANED_DIR: 'data/cleaned',
  PROCESSED_DIR: 'data/processed',
  LOGS_DIR: 'logs',
  CHUNK_SIZE: 8192,
  MAX_RETRIES: 3,
  TIMEOUT_MS: 30000,
} as const;

// Arabic Corpora Sources
export const CORPORA_SOURCES = {
  OSCAR: {
    name: 'OSCAR (Arabic subset)',
    url: 'https://huggingface.co/datasets/oscar-corpus/oscar',
    priority: 'high' as const,
    dialect_relevance: 'medium' as const,
  },
  STMC: {
    name: 'Saudi Tweets Mega Corpus',
    url: 'https://huggingface.co/datasets/faisalq/STMC',
    priority: 'critical' as const,
    dialect_relevance: 'high' as const,
  },
  ARABIC_WIKI: {
    name: 'Arabic Wikipedia',
    url: 'https://dumps.wikimedia.org/arwiki/',
    priority: 'medium' as const,
    dialect_relevance: 'low' as const,
  },
  ARACORPUS: {
    name: 'AraCorpus',
    url: 'https://huggingface.co/datasets/tarekeldeeb/ArabicCorpus2B',
    priority: 'high' as const,
    dialect_relevance: 'medium' as const,
  },
} as const;

// Environment Variables (with defaults)
export const ENV = {
  NODE_ENV: process.env.NODE_ENV || 'development',
  PORT: parseInt(process.env.PORT || '3000', 10),
  OPENAI_API_KEY: process.env.OPENAI_API_KEY || '',
  SIP_HOST: process.env.SIP_HOST || '0.0.0.0',
  SIP_PORT: parseInt(process.env.SIP_PORT || '5060', 10),
  LOG_LEVEL: process.env.LOG_LEVEL || 'info',
  REDIS_URL: process.env.REDIS_URL || 'redis://localhost:6379',
} as const;

// Validation
if (!ENV.OPENAI_API_KEY && ENV.NODE_ENV === 'production') {
  throw new Error('OPENAI_API_KEY is required in production');
}
