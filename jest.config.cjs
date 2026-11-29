/** @type {import('jest').Config} */
module.exports = {
  testEnvironment: 'jsdom', // a fake browser (document, window) inside Node
  moduleNameMapper: {
    '\\.css$': 'identity-obj-proxy', // tests don't need real CSS
  },
  setupFilesAfterEnv: ['<rootDir>/src/setupTests.ts'],
  testMatch: ['<rootDir>/src/**/__tests__/**/*.test.{ts,tsx}'],
};
