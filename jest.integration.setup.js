// Jest setup file for integration tests
// This file runs before all integration test suites
// Integration tests may start external services (Redis, databases, etc)

process.env.NODE_ENV = 'test';
process.env.INTEGRATION_TEST = 'true';

// Suppress some console output during integration tests
const originalError = console.error;
const originalLog = console.log;
const originalWarn = console.warn;

// Only suppress specific logs
console.error = jest.fn((...args) => {
  if (
    typeof args[0] === 'string' &&
    (args[0].includes('Cannot find module') ||
      args[0].includes('Worker did not exit') ||
      args[0].includes('ECONNREFUSED'))
  ) {
    return;
  }
  originalError.call(console, ...args);
});

// Keep log output for integration tests (for debugging)
console.log = jest.fn((...args) => {
  // Uncomment to see logs during integration tests
  // originalLog.call(console, ...args);
});

console.warn = jest.fn((...args) => {
  // Uncomment to see warnings during integration tests
  // originalWarn.call(console, ...args);
});

// Restore on exit
afterAll(() => {
  console.error = originalError;
  console.log = originalLog;
  console.warn = originalWarn;
});

// Higher timeout for integration tests (60 seconds)
jest.setTimeout(60000);

// Health check for external services
beforeAll(async () => {
  // Check if Redis is available
  try {
    const redis = require('redis');
    const client = redis.createClient({
      url: process.env.REDIS_URL || 'redis://localhost:6379/0'
    });
    await client.connect();
    await client.disconnect();
  } catch (error) {
    console.warn('⚠️  Redis not available for integration tests');
  }
});

// Clear all mocks before each test
beforeEach(() => {
  jest.clearAllMocks();
});
