import { dbProject } from '../../vitest.shared.mjs';

export default dbProject({
  include: ['src/tests/**/*.test.js'],
  setupFiles: ['./vitest.setup.js'],
  config: {
    test: {
      globalSetup: ['./vitest.globalSetup.js'],
      // Like Mocha, run every test file in one process, sharing modules (and the database
      // connection), and leave mocks’ call history alone between tests
      isolate: false,
      clearMocks: false,
      testTimeout: 100_000,
      hookTimeout: 100_000,
    },
  },
});
