# 🚀 Release Checklist & Deployment Governance

**Document**: Release Management Procedure
**Version**: 1.0
**Last Updated**: 2025-11-16

---

## Pre-Release Requirements (1 Week Before)

### Code Quality Gates

- [ ] All tests passing locally
  ```bash
  npm test
  npm test:integration
  ```

- [ ] Linting and formatting verified
  ```bash
  npm run lint
  npm run format:check
  npm run type-check
  ```

- [ ] Build successful
  ```bash
  npm run build
  ```

- [ ] Security audit clean
  ```bash
  npm run security:audit
  npx eslint src --ext .ts
  ```

- [ ] No uncommitted changes
  ```bash
  git status
  ```

### Code Review Requirements

- [ ] Minimum 2 approvals from core team members
- [ ] Security team reviewed code for vulnerabilities
- [ ] Architecture review completed for major changes
- [ ] Product owner approved features

### Testing Requirements

- [ ] Unit test coverage ≥ 70%
  ```bash
  npm run coverage
  ```

- [ ] Integration tests passing
  ```bash
  npm test:integration
  ```

- [ ] Manual testing on staging completed
  - [ ] Voice call through SIP
  - [ ] OpenAI Realtime integration
  - [ ] Arabic dialect detection
  - [ ] Error scenarios
  - [ ] Performance under load

### Documentation Requirements

- [ ] CHANGELOG.md updated with all changes
- [ ] README.md reflects current state
- [ ] API documentation up to date
- [ ] Configuration changes documented
- [ ] Breaking changes communicated

### Security Requirements

- [ ] ✅ No secrets in git
  ```bash
  git log -p | grep -E "OPENAI_API_KEY|TWILIO_AUTH_TOKEN"
  ```

- [ ] ✅ Dependencies scanned
  ```bash
  npm audit --production
  pip-audit
  ```

- [ ] ✅ SAST scanning passed (SonarQube)
- [ ] ✅ Secret scanning passed (GitGuardian)
- [ ] ✅ Dependency scanning passed (Dependabot)

---

## Release Preparation (Day Before)

### Version Management

- [ ] Determine version number (semantic versioning)
  ```
  Format: MAJOR.MINOR.PATCH
  Example: 0.2.0

  Rules:
  - MAJOR: Breaking API changes
  - MINOR: New features (backward compatible)
  - PATCH: Bug fixes only
  ```

- [ ] Update `package.json` version
  ```bash
  npm version patch|minor|major
  ```

- [ ] Update version in docs
  - [ ] docs/compliance/ARCHITECTURE.md
  - [ ] README.md

### Release Notes Preparation

Create `RELEASE_NOTES_v0.2.0.md`:

```markdown
# Release Notes - Version 0.2.0

## Release Date
2025-11-16

## Highlights
- Added OpenTelemetry distributed tracing
- Implemented PII redaction in logs
- Enhanced security controls

## Features
- [ ] Feature 1 description
- [ ] Feature 2 description

## Bug Fixes
- [ ] Bug 1 description
- [ ] Bug 2 description

## Breaking Changes
- [ ] Breaking change 1
- [ ] Breaking change 2

## Security Updates
- [ ] Security fix 1 description
- [ ] Security fix 2 description

## Deployment Notes
- [ ] Database migrations required
- [ ] Environment variables changed
- [ ] Infrastructure updates needed

## Known Issues
- [ ] Known issue 1
- [ ] Known issue 2

## Rollback Plan
In case of issues:
1. Keep previous version running for 1 hour
2. Monitor error rates and performance
3. If issues detected, rollback via:
   ```bash
   git revert <commit-hash>
   npm run deploy
   ```
```

### Backup & Rollback Plan

- [ ] Create full database backup
  ```bash
  docker exec brainsait-postgres pg_dump -U postgres brainsait > backup_v0.1.5.sql
  ```

- [ ] Backup current .env configuration
- [ ] Document rollback procedure
- [ ] Test rollback on staging
- [ ] Ensure previous version can be re-deployed

### Notification Plan

- [ ] Notify team of planned deployment
- [ ] Schedule deployment window
- [ ] Set up communication channel (Slack)
- [ ] Prepare status page message

---

## Compliance Checklist

### PDPL (Saudi Personal Data Law)

- [ ] Data processing agreement reviewed
- [ ] Consent records maintained
- [ ] Data retention policy followed
- [ ] PII properly redacted in logs
- [ ] Encryption enabled for all data transfers
- [ ] No new data collection without consent

### HIPAA (US Healthcare Privacy)

- [ ] Access controls properly configured
- [ ] Audit logs being captured
- [ ] Encryption at rest and in transit
- [ ] No PHI in application logs
- [ ] Business Associate Agreement current
- [ ] Security incident procedures in place

### NPHIES (Saudi Health Exchange)

- [ ] FHIR R4 resources validated
- [ ] OID system properly configured
- [ ] Healthcare provider credentials verified
- [ ] Data exchange audit trail enabled

---

## Deployment Steps

### Step 1: Create Release Branch

```bash
git checkout main
git pull origin main
git checkout -b release/v0.2.0
git push origin release/v0.2.0
```

### Step 2: Create GitHub Release

1. Go to: https://github.com/Fadil369/openai-realtime-sip/releases/new
2. Tag: `v0.2.0`
3. Title: `Release v0.2.0`
4. Description: Copy from RELEASE_NOTES_v0.2.0.md
5. Set as latest release
6. Publish Release

### Step 3: Run CI/CD Pipeline

- [ ] GitHub Actions CI pipeline auto-triggered
- [ ] Monitor pipeline in Actions tab
- [ ] Verify all jobs passing:
  - [ ] Lint & Format Check ✓
  - [ ] Unit Tests ✓
  - [ ] Build ✓
  - [ ] Security Scan ✓
  - [ ] Code Quality Analysis ✓
  - [ ] Integration Tests ✓

### Step 4: Build Docker Image

```bash
docker build -t brainsait-realtime-sip:v0.2.0 .
docker tag brainsait-realtime-sip:v0.2.0 brainsait-realtime-sip:latest

# Push to registry (if using Docker Hub/private registry)
docker push brainsait-realtime-sip:v0.2.0
```

### Step 5: Deploy to Staging

```bash
# Update staging docker-compose
sed -i 's/image: brainsait-realtime-sip:.*/image: brainsait-realtime-sip:v0.2.0/' docker-compose.yml

# Deploy to staging environment
docker-compose down
docker-compose up -d

# Verify health
sleep 30
curl http://localhost:3000/health
```

### Step 6: Staging Validation (Smoke Tests)

```bash
# Run smoke tests
npm run test:integration -- --testPathPattern="smoke"

# Manual checks
- [ ] Voice call test
- [ ] Error handling verified
- [ ] Metrics endpoint responding
- [ ] Logs being generated
- [ ] Database queries working
```

### Step 7: Production Deployment (Blue-Green)

**Blue-Green Strategy:**

```
Current State:
Blue (v0.1.5) - 100% traffic
Green (offline)

Deployment:
1. Start Green (v0.2.0)
2. Health check Green
3. Run smoke tests on Green
4. Shift 10% traffic to Green
5. Monitor for 15 minutes
6. Shift 50% traffic to Green
7. Monitor for 30 minutes
8. Shift 100% traffic to Green
9. Keep Blue ready for 1 hour
10. Shutdown Blue
```

**Commands:**

```bash
# Start green instance
docker-compose -f docker-compose.green.yml up -d

# Wait for health checks
sleep 60
curl http://green-lb:3000/health

# Test with 10% traffic
# (Configure load balancer - nginx/HAProxy)

# Monitor metrics
watch -n 5 'curl http://lb:3000/metrics'

# Full traffic switch
# (Complete traffic migration)

# Monitor for 1 hour
# (Watch error rates, latency, etc)

# Shutdown blue if stable
docker-compose down
```

### Step 8: Post-Deployment Verification

- [ ] Error rates normal (<0.1%)
- [ ] Response latency acceptable (<500ms p95)
- [ ] All health checks passing
- [ ] Database replication healthy
- [ ] Backup job completed
- [ ] Monitoring dashboards updated
- [ ] Logs flowing correctly

### Step 9: Communication

**Post-Deployment Notification:**

```
🚀 Deployment Successful

Version: v0.2.0
Deployed: 2025-11-16 14:30 UTC
Status: ✅ All systems healthy

Key Changes:
- Feature 1: Description
- Feature 2: Description
- Bug Fix 1: Description

Metrics:
- Error Rate: 0.05%
- P95 Latency: 450ms
- Active Sessions: 124

Known Issues:
- None at this time

Support: @oncall-engineer
```

---

## Post-Release (Next 24 Hours)

### Monitoring

- [ ] Monitor error rates every hour
- [ ] Check performance metrics
- [ ] Review security logs for anomalies
- [ ] Monitor API usage patterns
- [ ] Check for any customer reports

### Documentation

- [ ] Update docs/RELEASES.md with deployment summary
- [ ] Document any issues encountered
- [ ] Update runbooks with new procedures
- [ ] Archive release notes

### Team Retro

- [ ] Schedule 1-hour retro meeting
- [ ] What went well?
- [ ] What could be improved?
- [ ] Action items for next release

---

## Rollback Procedure

**Only if critical issues detected within 1 hour:**

### Step 1: Decision & Authorization

- [ ] Critical issue confirmed
- [ ] Rollback approved by Lead Engineer & Product
- [ ] Impact assessment documented

### Step 2: Immediate Actions

```bash
# Stop blue-green switching
# Revert to previous version
git revert <release-commit>
npm run build

# Rebuild Docker image
docker build -t brainsait-realtime-sip:rollback .

# Deploy rollback
docker-compose down
docker-compose up -d -e "IMAGE=brainsait-realtime-sip:rollback"
```

### Step 3: Verification

- [ ] Health checks passing
- [ ] Error rate normal
- [ ] No data loss
- [ ] Backups intact

### Step 4: Investigation

- [ ] Root cause analysis
- [ ] Fix implemented
- [ ] Tested thoroughly
- [ ] Prepared for re-deployment

### Step 5: Notification

```
⚠️ Rollback Notification

Version Rolled Back: v0.2.0 → v0.1.5
Reason: Critical issue with OpenAI integration
Time: 2025-11-16 14:45 UTC

Status: ✅ Service restored

Investigation: In progress
Estimated Fix: 2-4 hours

Next Steps:
1. Root cause analysis
2. Code fix and testing
3. Re-deployment when ready

Thank you for your patience.
```

---

## Success Criteria

Release is successful when:

✅ **Functional**
- All features working as designed
- Error rate < 0.1%
- No critical bugs reported

✅ **Performant**
- P95 latency < 500ms
- Throughput meets SLA
- No database performance degradation

✅ **Secure**
- No security vulnerabilities exposed
- All audit trails intact
- No compliance violations

✅ **Stable**
- System stability for 24 hours
- No unexpected restarts
- Resource usage normal

---

## Sign-Off

**For release v0.2.0:**

| Role | Name | Signature | Date |
|------|------|-----------|------|
| Release Manager | TBD | ____________ | ____ |
| Security Lead | Dr. Mohamed El Fadil | ____________ | ____ |
| Product Owner | TBD | ____________ | ____ |
| QA Lead | TBD | ____________ | ____ |

---

**Document Classification**: INTERNAL - PROCEDURES
**Review Schedule**: Every release + quarterly full review
**Last Updated**: 2025-11-16
