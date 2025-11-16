# BrainSAIT Realtime SIP - Compliance Architecture

**Version**: 1.0
**Last Updated**: 2025-11-16
**Status**: DRAFT - In Implementation

---

## Executive Summary

This document outlines the compliance and security architecture for BrainSAIT's OpenAI Realtime + Twilio SIP integration, addressing requirements from:
- **PDPL** (Saudi Personal Data Law)
- **HIPAA** (US Healthcare Privacy)
- **NPHIES** (Saudi National Health Information Exchange Standard)
- **GDPR** (EU Data Protection - if applicable)

---

## 1. Data Flow Architecture

### 1.1 High-Level Data Flow

```
[End User/Patient Phone]
    ↓ (Voice Data - Encrypted TLS)
[Twilio SIP Trunk]
    ↓ (SIP Signaling - Encrypted TLS/UDP)
[BrainSAIT Application Server]
    ├─→ [OpenAI Realtime API] (API Key in secrets)
    ├─→ [Redis Cache] (Session data, encrypted)
    ├─→ [PostgreSQL Database] (PHI - encrypted at rest)
    └─→ [Audit Logs] (PII Masked, encrypted)
    ↓ (Voice Response - Encrypted)
[Twilio Media Stream]
    ↓
[End User Phone]
```

### 1.2 Data Classifications

| Data Type | Classification | Encryption | Storage | Retention |
|-----------|---|---|---|---|
| Voice Audio | PHI | TLS in-transit, AES-256 at-rest | Encrypted PostgreSQL | 90 days |
| Call Metadata | PII | TLS in-transit, AES-256 at-rest | PostgreSQL | 1 year |
| API Keys | SECRET | Never logged, stored in Secrets Manager | GitHub/Doppler Secrets | Rotated 90 days |
| Audit Logs | PHI/PII Masked | TLS in-transit, encrypted at-rest | Encrypted log sink | 3 years (PDPL) |
| Session Data | PII | TLS in-transit, encrypted in Redis | Redis (encrypted) | Session duration + 7 days |

---

## 2. PDPL Compliance (Saudi Personal Data Law)

### 2.1 Key Requirements

✅ **Personal Data Protection**
- Consent management for data collection
- Right to access and deletion (DPIA)
- Data breach notification (within 72 hours)

✅ **Data Minimization**
- Only collect necessary data
- Masking of non-essential identifiers
- Regular data purging

✅ **Security Requirements**
- Encryption for data in-transit and at-rest
- Access controls and RBAC
- Audit trail logging

### 2.2 Implementation

**Consent Management**
```typescript
// src/services/consent.ts
interface ConsentRecord {
  patientId: string;
  timestamp: Date;
  consentType: 'voice_recording' | 'data_processing' | 'third_party_sharing';
  consentGiven: boolean;
  ipAddress: string; // Encrypted
  userAgent: string; // Encrypted
}
```

**Data Retention Policy**
```typescript
// src/config/constants.ts
PDPL_CONFIG = {
  VOICE_RETENTION_DAYS: 90,
  METADATA_RETENTION_DAYS: 365,
  AUDIT_LOG_RETENTION_DAYS: 1095, // 3 years
  DELETION_GRACE_PERIOD_DAYS: 7,
}
```

**Breach Notification**
- Automatic alert to security team on anomalies
- Notification to regulatory body within 72 hours
- Evidence collection and logging

---

## 3. HIPAA Compliance (US Healthcare Privacy)

### 3.1 Technical Safeguards

✅ **Access Controls**
- Role-Based Access Control (RBAC)
- Multi-factor authentication (MFA)
- Audit logging of all data access

✅ **Encryption**
- AES-256 at rest
- TLS 1.3 in transit
- Key management with rotation

✅ **Audit Controls**
- Logging of PHI access
- Non-repudiation
- Integrity verification

### 3.2 Implementation

**RBAC Configuration**
```typescript
enum UserRole {
  ADMIN = 'admin',
  PROVIDER = 'provider',
  PATIENT = 'patient',
  AUDITOR = 'auditor',
}

interface AccessControl {
  role: UserRole;
  permissions: string[];
  dataClassifications: string[];
  ipWhitelist?: string[];
}
```

**Audit Logging**
```typescript
// src/middleware/audit.ts
interface AuditLog {
  timestamp: Date;
  userId: string; // Hashed
  action: string;
  resource: string;
  result: 'SUCCESS' | 'FAILURE';
  ipAddress: string; // Masked
  details: Record<string, unknown>; // PII redacted
}
```

---

## 4. NPHIES Compliance (Saudi Health Info Exchange)

### 4.1 OID System Integration

BrainSAIT uses NPHIES-compliant Object Identifiers (OIDs):

```
Base OID:                    1.3.6.1.4.1.61026
├── Sudan Registry:          1.3.6.1.4.1.61026.1
├── Saudi Arabia:            1.3.6.1.4.1.61026.2
│   ├── Ministry of Health:  1.3.6.1.4.1.61026.2.1
│   ├── Private Sector:      1.3.6.1.4.1.61026.2.2
│   └── Insurance:           1.3.6.1.4.1.61026.2.3
└── Other Regions:           1.3.6.1.4.1.61026.x
```

### 4.2 FHIR Resource Validation

```typescript
// src/services/fhir-validator.ts
import { validateResource } from 'fhir.js';

interface FHIRValidationResult {
  valid: boolean;
  resourceType: string;
  errors: string[];
  warnings: string[];
}

async function validatePatientResource(resource: Patient): Promise<FHIRValidationResult> {
  return validateResource(resource, {
    resourceType: 'Patient',
    version: 'R4',
  });
}
```

---

## 5. Security Controls

### 5.1 Infrastructure Security

```yaml
Network Architecture:
├── Load Balancer (TLS termination)
├── WAF (Web Application Firewall)
├── VPC (Virtual Private Cloud)
│   ├── Application Tier (nodes with RBAC)
│   ├── Database Tier (encrypted PostgreSQL)
│   └── Cache Tier (encrypted Redis)
├── Secrets Manager (Doppler/Vault)
└── VPN/Private Link (for administrative access)
```

### 5.2 Application Security

**Secrets Management**
- No hardcoded credentials
- Rotation every 90 days
- GitHub Secrets for CI/CD
- Doppler for runtime secrets

**Dependency Security**
- Automated Dependabot scans
- NPM audit in CI/CD
- Pip-audit for Python dependencies
- Regular security updates

**Code Security**
- ESLint with security plugins
- Static analysis (SonarQube)
- SAST scanning (Semgrep)
- Dynamic security testing

---

## 6. Logging & Monitoring

### 6.1 Structured Logging

```typescript
// src/services/logger.ts
import winston from 'winston';

const logger = winston.createLogger({
  format: winston.format.combine(
    winston.format.timestamp(),
    winston.format.errors({ stack: true }),
    winston.format.splat(),
    winston.format.json()
  ),
  defaultMeta: { service: 'brainsait-realtime-sip' },
});

// PII Redaction Middleware
function redactPII(log: Record<string, unknown>): Record<string, unknown> {
  const redacted = JSON.parse(JSON.stringify(log));

  // Mask phone numbers
  if (redacted.phone) {
    redacted.phone = `***-***-${redacted.phone.slice(-4)}`;
  }

  // Mask SSN/National ID
  if (redacted.ssn) {
    redacted.ssn = `***-**-${redacted.ssn.slice(-4)}`;
  }

  return redacted;
}
```

### 6.2 Observability Stack

```yaml
Monitoring:
├── Application Metrics (Prometheus)
│   ├── Request latency
│   ├── Error rates
│   ├── Session count
│   └── API usage
├── Distributed Tracing (Jaeger/OpenTelemetry)
│   ├── Request flow across services
│   ├── Latency breakdown
│   └── Error propagation
├── Log Aggregation (ELK/DataDog)
│   ├── Real-time search
│   ├── Alerting
│   └── Dashboard
└── Alerting Rules
    ├── SIP connection failures
    ├── High error rates
    ├── Unusual access patterns
    └── Data breach indicators
```

---

## 7. Incident Response

### 7.1 Incident Detection

**Automated Alerting**
- Suspicious login attempts (>5 failed in 15 min)
- Unusual data access patterns
- Certificate expiration warnings
- Backup failures
- Security scan failures

**Manual Review**
- Weekly security logs review
- Monthly access pattern analysis
- Quarterly penetration testing
- Annual HIPAA/PDPL audit

### 7.2 Response Procedures

```
1. Detection (Automated or Manual)
   ↓
2. Isolation (Disable account, block IP)
   ↓
3. Investigation (Gather evidence, forensics)
   ↓
4. Containment (Stop further damage)
   ↓
5. Eradication (Fix vulnerability)
   ↓
6. Recovery (Restore services)
   ↓
7. Notification (72-hour window for PDPL)
   ↓
8. Documentation (Root cause analysis)
```

---

## 8. Deployment & Release Governance

### 8.1 Change Management

**Requirements for Production Deployment**
- [ ] Code review (minimum 2 approvals)
- [ ] All tests passing (unit + integration)
- [ ] Security scanning passed
- [ ] Compliance checklist signed off
- [ ] Change request approved
- [ ] Rollback plan documented
- [ ] Signed release notes

### 8.2 Blue-Green Deployment

```yaml
Production:
├── Blue Environment (Current)
│   ├── Version: 0.1.5
│   ├── Load: 100%
│   └── Status: Running
└── Green Environment (New)
    ├── Version: 0.2.0
    ├── Load: 0% (testing)
    ├── Health Checks: In Progress
    └── Smoke Tests: Running

Switchover:
1. Full health check on Green
2. Smoke tests pass
3. Monitor metrics
4. Gradually shift 10% → 50% → 100%
5. Keep Blue ready for rollback (1 hour)
```

---

## 9. Third-Party Compliance

### 9.1 Twilio SIP Integration

- Twilio signed BAA (Business Associate Agreement)
- TLS encryption for SIP signaling
- DTLS for RTP media
- Twilio compliance documentation: https://www.twilio.com/trust-center

### 9.2 OpenAI API Integration

- Data processing agreement reviewed
- API key rotated quarterly
- Usage monitoring and rate limiting
- Webhook authentication validation

---

## 10. Compliance Artifacts

### 10.1 Required Documents

**Stored in `docs/compliance/`:**
- [ ] Signed PDPL Data Processing Agreement
- [ ] HIPAA BAA (if US operations)
- [ ] NPHIES Registration Confirmation
- [ ] Penetration Test Report
- [ ] Security Audit Report
- [ ] Incident Response Plan
- [ ] Disaster Recovery Plan
- [ ] Data Retention Policy
- [ ] Employee Security Training Records

### 10.2 Automated Compliance Reporting

```typescript
// src/services/compliance-reporter.ts
async function generateComplianceReport(month: string): Promise<Report> {
  return {
    month,
    security_incidents: await getIncidents(month),
    failed_access_attempts: await getFailedAttempts(month),
    data_breaches: await getBreaches(month),
    backup_success_rate: await getBackupSuccessRate(month),
    patch_compliance: await getPatchCompliance(month),
    audit_log_completeness: await getAuditCompleteness(month),
  };
}
```

---

## 11. Roadmap

### Phase 1 (Current - Nov 2025)
- ✅ Security incident response setup
- ✅ Secrets management implementation
- ✅ ESLint + Jest configuration
- ✅ GitHub Actions CI/CD
- ⏳ Pre-commit hooks (in progress)

### Phase 2 (Dec 2025)
- Implement structured logging with PII redaction
- Add OpenTelemetry for distributed tracing
- Create health/readiness endpoints
- Implement PDPL consent management

### Phase 3 (Jan 2026)
- Terraform infrastructure as code
- GitOps deployment pipeline
- Comprehensive compliance documentation
- Security audit and penetration testing

### Phase 4 (Feb 2026)
- Full PDPL compliance attestation
- HIPAA/NPHIES certification review
- Production deployment readiness
- Incident response drills

---

## References

- [PDPL Official Text](https://www.spa.gov.sa/en/)
- [HIPAA Technical Safeguards](https://www.hhs.gov/hipaa/for-professionals/security/index.html)
- [NPHIES Standards](https://nphies.gov.sa/)
- [FHIR R4 Specification](https://www.hl7.org/fhir/R4/)
- [CWE Top 25](https://cwe.mitre.org/top25/)
- [OWASP Top 10](https://owasp.org/www-project-top-ten/)

---

**Document Classification**: INTERNAL - COMPLIANCE
**Approval Required**: Security Lead & Legal
**Last Review**: 2025-11-16
**Next Review**: 2025-12-16
