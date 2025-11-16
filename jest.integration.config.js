module.exports = {
  displayName: 'integration',
  preset: 'ts-jest',
  testEnvironment: 'node',
  rootDir: '.',
  testMatch: [
    '<rootDir>/src/**/__tests__/integration/**/*.ts',
    '<rootDir>/src/**/*.integration.test.ts',
    '<rootDir>/src/**/*.integration.spec.ts'
  ],
  moduleFileExtensions: [
    'ts',
    'js',
    'json'
  ],
  collectCoverageFrom: [
    'src/**/*.ts',
    '!src/**/*.d.ts',
    '!src/**/*.test.ts',
    '!src/**/*.spec.ts',
    '!src/types/**'
  ],
  coveragePathIgnorePatterns: [
    '/node_modules/',
    '/dist/',
    '/coverage/'
  ],
  globals: {
    'ts-jest': {
      tsconfig: {
        esModuleInterop: true,
        allowSyntheticDefaultImports: true,
        strict: true,
        resolveJsonModule: true,
        skipLibCheck: true
      }
    }
  },
  setupFilesAfterEnv: [
    '<rootDir>/jest.integration.setup.js'
  ],
  testTimeout: 30000,
  verbose: true,
  bail: 1,
  maxWorkers: 1
};
