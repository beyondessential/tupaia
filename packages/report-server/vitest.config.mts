import { dbProject } from '../../vitest.shared.mjs';

export default dbProject({
  setupFiles: ['./vitest.setup.ts'],
  // Tests mock `@tupaia/api-client`, whose `TupaiaApiClient` server-boilerplate constructs
  sourcePackages: ['@tupaia/server-boilerplate'],
});
