# 🚨 SECURITY INCIDENT RESPONSE PLAN
## Exposed Production Credentials in Git History

**Severity**: CRITICAL
**Date Discovered**: 2025-11-16
**Status**: IN PROGRESS

---

## EXPOSED CREDENTIALS (COMPROMISED - MUST ROTATE IMMEDIATELY)

### **OpenAI Credentials**
- ❌ `OPENAI_API_KEY`: `sk-proj-XXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXX`
  - **Action**: Revoke immediately from https://platform.openai.com/account/api-keys
  - **Timeline**: Rotate within 1 hour

- ❌ `OPENAI_WEBHOOK_SECRET`: `whsec_XXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXX`
  - **Action**: Revoke from OpenAI Webhooks settings
  - **Timeline**: Rotate within 1 hour

### **Twilio Credentials**
- ❌ `TWILIO_ACCOUNT_SID`: `ACXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXX`
- ❌ `TWILIO_AUTH_TOKEN`: `XXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXX`
  - **Action**: Rotate from https://console.twilio.com/account/auth-tokens
  - **Timeline**: Rotate within 1 hour
  - **Impact**: Affects all Twilio services (SIP, voice calls, SMS)

### **ngrok Configuration**
- ❌ `NGROK_URL`: `https://sawfly-immortal-personally.ngrok-free.app`
- ❌ `WEBHOOK_URL` & `MEDIA_STREAM_URL`: Derived from ngrok URL
  - **Action**: Disconnect and re-authenticate ngrok
  - **Timeline**: Rotate immediately

### **Database Credentials** (Currently unused, but exposed for future)
- ⚠️ `DATABASE_URL`: `postgresql://user:pass@localhost:5432/brainsait`
  - **Action**: Update placeholder with actual production credentials immediately if deployed
  - **Note**: Currently local dev only, but pattern is dangerous

---

## IMMEDIATE RESPONSE ACTIONS (Next 2 Hours)

### **Step 1: Rotate All Credentials (0-1 hour)**

#### OpenAI:
```bash
# 1. Go to https://platform.openai.com/account/api-keys
# 2. Find API key starting with "sk-proj-VgyS_2U0..."
# 3. Click "Delete" or "Revoke"
# 4. Create a new API key
# 5. Store new key in secure location (1Password, Vault, etc)
# 6. DO NOT commit to git
```

#### Twilio:
```bash
# 1. Go to https://console.twilio.com/account/auth-tokens
# 2. Click "Rotate Auth Token"
# 3. Save new token to secure location
# 4. Wait for propagation (usually < 5 minutes)
# 5. Update local .env if you have active development
```

#### ngrok:
```bash
# 1. Disconnect current ngrok session: killall ngrok
# 2. Revoke token from https://dashboard.ngrok.com/credentials
# 3. Re-authenticate: ngrok config add-authtoken NEW_TOKEN
```

### **Step 2: Remove .env from Git History (1-2 hours)**

**WARNING**: This rewrites git history. Requires coordination with team.

```bash
# Clone a fresh copy to preserve current .env locally
cp .env .env.backup

# Use git-filter-repo (recommended) or git filter-branch
# Option A: Using git-filter-repo (cleaner)
brew install git-filter-repo

git filter-repo --invert-paths --path .env
git filter-repo --invert-paths --path ".env.*.local"

# Option B: Using git filter-branch (traditional)
git filter-branch --tree-filter 'rm -f .env' HEAD

# Force push (requires admin rights)
git push origin main --force

# Inform team of history rewrite
```

**Notify Team**: All developers must re-clone from the updated repository.

### **Step 3: Configure Secrets Management (0-1 hour)**

**Option A: Using GitHub Secrets (Fastest for CI/CD)**
1. Go to: https://github.com/Fadil369/openai-realtime-sip/settings/secrets/actions
2. Add each secret as a repository secret:
   - `OPENAI_API_KEY` → new key from step 1
   - `OPENAI_WEBHOOK_SECRET` → new secret
   - `TWILIO_ACCOUNT_SID` → new SID
   - `TWILIO_AUTH_TOKEN` → new token
   - `TWILIO_PHONE_NUMBER` → (safe, no rotation)
   - `NGROK_AUTHTOKEN` → new token

**Option B: Using Doppler (Recommended for Production)**
1. Sign up: https://doppler.com
2. Create project: `brainsait-realtime-sip`
3. Create environments: `dev`, `staging`, `production`
4. Add secrets to each environment
5. Install CLI: `brew install doppler/cli/doppler`
6. Authenticate: `doppler login`
7. Use in CI: `doppler run -- npm start`

**Option C: Using Hashicorp Vault (Enterprise)**
- Setup Vault server
- Store secrets in Vault
- Use Vault CLI/API in deployments

### **Step 4: Update .env.example Template**

```bash
# Create clean template without actual values
cat > .env.example << 'EOF'
# ============================================================================
# BrainSAIT OpenAI Realtime + Twilio SIP Integration
# Environment Configuration Template
# ============================================================================
# DO NOT COMMIT ACTUAL VALUES TO GIT
# Use GitHub Secrets or Doppler for production credentials

# OpenAI Configuration
OPENAI_API_KEY=sk-proj-YOUR_KEY_HERE
OPENAI_WEBHOOK_SECRET=whsec_YOUR_SECRET_HERE
OPENAI_FINE_TUNED_MODEL=gpt-4o-realtime-preview-2024-10-01

# Twilio Configuration
TWILIO_ACCOUNT_SID=ACxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx
TWILIO_AUTH_TOKEN=your_auth_token_here
TWILIO_PHONE_NUMBER=+1234567890
TWILIO_SIP_TRUNK=your_sip_trunk_name

# ... rest of configuration ...
EOF
```

---

## RISK ASSESSMENT

| Component | Exposure Time | Risk Level | Impact |
|-----------|---|---|---|
| OpenAI API Key | ~Unknown (in history) | 🔴 CRITICAL | Unauthorized API usage, billing |
| Twilio Credentials | ~Unknown (in history) | 🔴 CRITICAL | Phone fraud, unauthorized calls |
| ngrok URL | ~Unknown (in history) | 🔴 CRITICAL | Direct access to development server |
| Database URL | Low (placeholder only) | 🟡 MEDIUM | Future risk if credentials added |

---

## PREVENTION MEASURES (Going Forward)

### **1. Pre-Commit Hooks with TruffleHog**
```bash
npm install --save-dev husky lint-staged

# Install TruffleHog for secret scanning
pip install truffleHog

# Create pre-commit hook
cat > .husky/pre-commit << 'EOF'
#!/bin/sh
. "$(dirname "$0")/_/husky.sh"

echo "🔍 Scanning for exposed secrets..."
truffleHog filesystem . --debug

echo "📝 Running linting..."
npx lint-staged
EOF

chmod +x .husky/pre-commit
```

### **2. GitHub Secret Scanning**
- Enable in repo settings: Settings → Security → Code security and analysis
- Enable "Secret scanning" and "Push protection"
- Automatically blocks commits with detected patterns

### **3. .gitignore Verification**
```bash
# Verify .env files are ignored
git check-ignore -v .env .env.local .env.*.local

# Verify no secrets in git
git log --all --source --full-history -S "OPENAI_API_KEY" -- .env

# If found, use git-filter-repo to remove
```

### **4. Environment Configuration Best Practices**

✅ **DO**:
- Use `.env.example` as template (all values marked as `_HERE` or `PLACEHOLDER`)
- Store production secrets in: GitHub Secrets, Doppler, Vault, or AWS Secrets Manager
- Rotate credentials every 90 days
- Use service accounts with minimal permissions
- Audit secret access logs
- Document credential rotation schedule

❌ **DON'T**:
- Commit `.env` to git (ever)
- Use same credentials for dev/staging/prod
- Share credentials in Slack, email, or chat
- Log credentials in application logs
- Hardcode secrets in source code
- Use credentials in Docker images

---

## COMPLIANCE & AUDIT TRAIL

### **Required Documentation**
- [ ] Incident report with timestamps
- [ ] List of all rotated credentials
- [ ] Evidence of GitHub history rewrite
- [ ] Confirmation of new secret management setup
- [ ] Approved by security/compliance team

### **Regulatory Implications**
- **PDPL (Saudi Personal Data Law)**: Security incident notification required
- **HIPAA (US Healthcare)**: Must log breach and notify affected parties
- **NPHIES Compliance**: Security violations may affect system certification

### **Notification Timeline**
- Internal team: Immediately
- Security team: Within 1 hour
- Regulatory bodies: Within 24-72 hours (depending on jurisdiction)

---

## SUCCESS CRITERIA

✅ **Response Complete When:**
1. All credentials rotated and new keys working
2. `.env` removed from git history (history rewrite)
3. All team members re-cloned updated repository
4. GitHub Secrets or Doppler configured with new credentials
5. CI/CD pipeline using secrets correctly
6. Pre-commit hooks preventing future leaks
7. Incident report filed and approved

---

## FOLLOW-UP TASKS

- [ ] Schedule security audit of codebase for other exposures
- [ ] Implement comprehensive logging with PII redaction
- [ ] Add secrets rotation automation (every 90 days)
- [ ] Train team on secrets management best practices
- [ ] Review Docker image builds for embedded secrets
- [ ] Implement comprehensive secrets scanning in CI/CD

---

## CONTACT & ESCALATION

**Security Lead**: Dr. Mohamed El Fadil (Fadil369)
**Escalation**: Document in incident management system
**Follow-up**: Schedule security hardening session within 1 week

---

*Last Updated: 2025-11-16*
*Status: IN PROGRESS*
