import express, { Request, Response, NextFunction } from 'express';
import logger, { auditLog } from '../utils/logger';

const router = express.Router();

// PDPL Consent Types
export enum ConsentType {
  DATA_COLLECTION = 'data_collection',
  DATA_PROCESSING = 'data_processing',
  DATA_SHARING = 'data_sharing',
  CALL_RECORDING = 'call_recording',
  VOICE_ANALYSIS = 'voice_analysis',
  AI_PROCESSING = 'ai_processing',
}

// Consent status
export enum ConsentStatus {
  GRANTED = 'granted',
  DENIED = 'denied',
  REVOKED = 'revoked',
  PENDING = 'pending',
}

// Consent record interface
export interface ConsentRecord {
  id: string;
  userId: string;
  phoneNumber?: string; // Redacted in logs
  consentType: ConsentType;
  status: ConsentStatus;
  grantedAt?: Date;
  revokedAt?: Date;
  expiresAt?: Date;
  ipAddress?: string;
  userAgent?: string;
  metadata?: Record<string, any>;
}

// In-memory consent store (replace with Redis/database in production)
const consentStore = new Map<string, ConsentRecord[]>();

// Get consent key
const getConsentKey = (userId: string, phoneNumber?: string): string => {
  return phoneNumber ? `${userId}:${phoneNumber}` : userId;
};

// Grant consent
export const grantConsent = (
  userId: string,
  consentType: ConsentType,
  metadata?: Record<string, any>
): ConsentRecord => {
  const key = getConsentKey(userId, metadata?.phoneNumber);
  const consent: ConsentRecord = {
    id: `consent_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
    userId,
    phoneNumber: metadata?.phoneNumber,
    consentType,
    status: ConsentStatus.GRANTED,
    grantedAt: new Date(),
    expiresAt: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000), // 1 year
    ipAddress: metadata?.ipAddress,
    userAgent: metadata?.userAgent,
    metadata,
  };

  const userConsents = consentStore.get(key) || [];
  userConsents.push(consent);
  consentStore.set(key, userConsents);

  auditLog('CONSENT_GRANTED', {
    userId,
    consentId: consent.id,
    consentType,
    grantedAt: consent.grantedAt,
  });

  logger.info('Consent granted', {
    userId,
    consentType,
    consentId: consent.id,
  });

  return consent;
};

// Revoke consent
export const revokeConsent = (userId: string, consentType: ConsentType): boolean => {
  const key = getConsentKey(userId);
  const userConsents = consentStore.get(key);

  if (!userConsents) {
    return false;
  }

  const consent = userConsents.find(
    (c) => c.consentType === consentType && c.status === ConsentStatus.GRANTED
  );

  if (!consent) {
    return false;
  }

  consent.status = ConsentStatus.REVOKED;
  consent.revokedAt = new Date();

  auditLog('CONSENT_REVOKED', {
    userId,
    consentId: consent.id,
    consentType,
    revokedAt: consent.revokedAt,
  });

  logger.info('Consent revoked', {
    userId,
    consentType,
    consentId: consent.id,
  });

  return true;
};

// Check if user has consent
export const hasConsent = (userId: string, consentType: ConsentType): boolean => {
  const key = getConsentKey(userId);
  const userConsents = consentStore.get(key);

  if (!userConsents) {
    return false;
  }

  const consent = userConsents.find(
    (c) =>
      c.consentType === consentType &&
      c.status === ConsentStatus.GRANTED &&
      (!c.expiresAt || c.expiresAt > new Date())
  );

  return !!consent;
};

// Get user consents
export const getUserConsents = (userId: string): ConsentRecord[] => {
  const key = getConsentKey(userId);
  return consentStore.get(key) || [];
};

// Middleware to check consent before processing
export const requireConsent = (consentType: ConsentType) => {
  return (req: Request, res: Response, next: NextFunction) => {
    const userId = req.body.userId || req.query.userId || req.headers['x-user-id'];

    if (!userId) {
      logger.warn('Consent check failed: Missing userId', { consentType });
      return res.status(400).json({
        error: 'Missing userId',
        code: 'MISSING_USER_ID',
      });
    }

    if (!hasConsent(userId as string, consentType)) {
      auditLog('CONSENT_DENIED', {
        userId,
        consentType,
        reason: 'No valid consent found',
      });

      logger.warn('Consent check failed: No valid consent', {
        userId,
        consentType,
      });

      return res.status(403).json({
        error: 'Consent required',
        code: 'CONSENT_REQUIRED',
        consentType,
        message: `User consent required for ${consentType}`,
      });
    }

    next();
  };
};

// REST API endpoints

// Grant consent
router.post('/consent/grant', (req: Request, res: Response) => {
  const { userId, consentType, metadata } = req.body;

  if (!userId || !consentType) {
    return res.status(400).json({
      error: 'Missing required fields',
      required: ['userId', 'consentType'],
    });
  }

  if (!Object.values(ConsentType).includes(consentType)) {
    return res.status(400).json({
      error: 'Invalid consent type',
      validTypes: Object.values(ConsentType),
    });
  }

  const consent = grantConsent(userId, consentType, {
    ...metadata,
    ipAddress: req.ip,
    userAgent: req.headers['user-agent'],
  });

  res.status(201).json({
    success: true,
    consent,
  });
});

// Revoke consent
router.post('/consent/revoke', (req: Request, res: Response) => {
  const { userId, consentType } = req.body;

  if (!userId || !consentType) {
    return res.status(400).json({
      error: 'Missing required fields',
      required: ['userId', 'consentType'],
    });
  }

  const revoked = revokeConsent(userId, consentType);

  if (!revoked) {
    return res.status(404).json({
      error: 'Consent not found or already revoked',
    });
  }

  res.status(200).json({
    success: true,
    message: 'Consent revoked successfully',
  });
});

// Check consent status
router.get('/consent/check', (req: Request, res: Response) => {
  const { userId, consentType } = req.query;

  if (!userId || !consentType) {
    return res.status(400).json({
      error: 'Missing required parameters',
      required: ['userId', 'consentType'],
    });
  }

  const hasValid = hasConsent(userId as string, consentType as ConsentType);

  res.status(200).json({
    userId,
    consentType,
    hasConsent: hasValid,
  });
});

// Get all user consents
router.get('/consent/user/:userId', (req: Request, res: Response) => {
  const { userId } = req.params;

  if (!userId) {
    return res.status(400).json({
      error: 'Missing userId',
    });
  }

  const consents = getUserConsents(userId);

  res.status(200).json({
    userId,
    consents,
    total: consents.length,
  });
});

export default router;
