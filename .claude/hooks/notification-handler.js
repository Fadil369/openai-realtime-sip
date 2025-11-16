#!/usr/bin/env node
/**
 * BrainSAIT Notification Handler
 * Claude Code Hook for handling various notification types
 * 
 * Notification Types:
 * - permission_prompt: User permission requests
 * - idle_prompt: Idle state notifications
 * - auth_success: Successful authentication
 * - elicitation_dialog: Dialog prompts
 */

const fs = require('fs');
const path = require('path');

// Read JSON input from stdin
let inputData = '';

process.stdin.on('data', (chunk) => {
  inputData += chunk;
});

process.stdin.on('end', () => {
  try {
    const notification = JSON.parse(inputData);
    handleNotification(notification);
  } catch (error) {
    console.error('Failed to parse notification:', error.message);
    process.exit(1);
  }
});

function handleNotification(notification) {
  const { notification_type, message, metadata } = notification;
  
  logNotification(notification);
  
  switch (notification_type) {
    case 'permission_prompt':
      handlePermissionPrompt(notification);
      break;
    case 'idle_prompt':
      handleIdlePrompt(notification);
      break;
    case 'auth_success':
      handleAuthSuccess(notification);
      break;
    case 'elicitation_dialog':
      handleElicitationDialog(notification);
      break;
    default:
      console.error(`Unknown notification type: ${notification_type}`);
      process.exit(1);
  }
  
  process.exit(0);
}

function handlePermissionPrompt(notification) {
  const { message, metadata } = notification;
  if (metadata?.contains_phi) {
    console.log('⚠️  PHI Permission Required');
    console.log(`   ${message}`);
  } else {
    console.log(`📋 Permission: ${message}`);
  }
}

function handleIdlePrompt(notification) {
  const { message, metadata } = notification;
  const idleDuration = metadata?.idle_duration_seconds || 0;
  console.log(`💤 Idle: ${message}`);
  if (idleDuration > 300) {
    console.log('   Suggestion: Consider session timeout');
  }
}

function handleAuthSuccess(notification) {
  const { message, metadata } = notification;
  console.log(`✅ Auth Success: ${message}`);
  if (metadata?.user_id) console.log(`   User: ${metadata.user_id}`);
  if (metadata?.role) console.log(`   Role: ${metadata.role}`);
  auditLog({ event: 'auth_success', ...metadata });
}

function handleElicitationDialog(notification) {
  const { message, metadata } = notification;
  console.log(`💬 Dialog: ${message}`);
  if (metadata?.language === 'ar-SA') {
    console.log('   Language: Saudi Arabic');
  }
}

function logNotification(notification) {
  const logsDir = path.join(__dirname, '../../logs');
  const logFile = path.join(logsDir, 'notifications.log');
  if (!fs.existsSync(logsDir)) fs.mkdirSync(logsDir, { recursive: true });
  fs.appendFileSync(logFile, JSON.stringify({ timestamp: new Date().toISOString(), ...notification }) + '\n');
}

function auditLog(event) {
  const auditDir = path.join(__dirname, '../../logs/audit');
  if (!fs.existsSync(auditDir)) fs.mkdirSync(auditDir, { recursive: true });
  const auditFile = path.join(auditDir, 'audit.log');
  fs.appendFileSync(auditFile, JSON.stringify({ timestamp: new Date().toISOString(), ...event, compliance: 'HIPAA', oid: '1.3.6.1.4.1.61026' }) + '\n');
}
