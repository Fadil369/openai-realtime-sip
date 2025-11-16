// BRAINSAIT: Type definitions for Arabic MCTB system
// MEDICAL: FHIR R4 and HIPAA compliance types

export interface RealtimeCallEvent {
  type: string;
  data: {
    call_id: string;
    phone_number?: string;
    from?: string;
    to?: string;
    timestamp?: string;
  };
}

export interface CallAcceptPayload {
  instructions: string;
  type: "realtime";
  model: string;
  voice?: VoiceType;
  temperature?: number;
  max_response_output_tokens?: number;
  modalities?: string[];
  tools?: any[];
  tool_choice?: string;
  input_audio_transcription?: {
    model: string;
  };
}

export type VoiceType = "alloy" | "echo" | "fable" | "onyx" | "nova" | "shimmer";
export type Language = "ar" | "en";
export type Country = "SA" | "SD"; // Saudi Arabia | Sudan

export interface BusinessHours {
  [key: string]: {
    open?: string;
    close?: string;
    closed?: boolean;
  };
}

export interface PatientInfo {
  arabicName: string;
  englishName?: string;
  nationalId: string;
  phoneNumber: string;
  language: Language;
  country: Country;
  insuranceProvider?: string; // For NPHIES
  hasConsent: boolean; // A2P 10DLC compliance
}

export interface AppointmentRequest {
  patientId: string;
  preferredDate?: string;
  preferredTime?: string;
  reason: string;
  language: Language;
  urgency: "emergency" | "urgent" | "routine";
}

export interface SMSTemplate {
  ar: string;
  en: string;
}

export interface WebSocketMessage {
  type: string;
  [key: string]: any;
}

export interface AuditLogEntry {
  action: string;
  patientId?: string;
  callId: string;
  userId?: string;
  timestamp: Date;
  outcome: string;
  metadata?: Record<string, any>;
}

// BRAINSAIT: Service tier configuration
export type ServiceTier = "basic" | "professional" | "enterprise";

export interface TierConfig {
  tier: ServiceTier;
  monthlyPrice: number; // SAR
  maxCalls: number;
  features: {
    voiceEnabled: boolean;
    fhirIntegration: boolean;
    nphiesIntegration: boolean;
    medicalTriage: boolean;
    appointmentBooking: boolean;
    maxConversationDuration: number; // seconds
  };
}

// NPHIES Integration types
export interface NPHIESVerificationRequest {
  nationalId: string;
  insuranceProvider: string;
  policyNumber: string;
  country: Country;
}

export interface NPHIESVerificationResponse {
  eligible: boolean;
  coverageDetails?: {
    provider: string;
    policyNumber: string;
    expiryDate: string;
    coverageType: string;
  };
  error?: string;
}
