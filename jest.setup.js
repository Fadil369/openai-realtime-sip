// Jest setup file for unit tests
// This file runs before all test suites

// Set test environment to development to avoid accidental production changes
process.env.NODE_ENV = 'test';

// Suppress console logs during tests (can be overridden with --verbose)
const originalError = console.error;
const originalLog = console.log;
const originalWarn = console.warn;

console.error = jest.fn((...args) => {
  if (
    typeof args[0] === 'string' &&
    (args[0].includes('Cannot find module') ||
      args[0].includes('Worker did not exit'))
  ) {
    return;
  }
  originalError.call(console, ...args);
});

console.log = jest.fn();
console.warn = jest.fn();

// Restore console methods after tests
afterAll(() => {
  console.error = originalError;
  console.log = originalLog;
  console.warn = originalWarn;
});

// Mock external services
jest.mock('ws', () => {
  return {
    WebSocket: jest.fn()
  };
});

jest.mock('redis', () => ({
  createClient: jest.fn(() => ({
    connect: jest.fn(),
    disconnect: jest.fn(),
    get: jest.fn(),
    set: jest.fn(),
    del: jest.fn()
  }))
}));

// Set timeout for all tests (30 seconds)
jest.setTimeout(30000);

// Clear all mocks before each test
beforeEach(() => {
  jest.clearAllMocks();
});
