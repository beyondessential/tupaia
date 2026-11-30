import { dbProject } from '../../vitest.shared.mjs';

export default dbProject({
  // Jest only ran `.test.js` files here. `processSurveyResponse.test.ts` never ran, and fails.
  include: ['src/__tests__/**/*.test.js'],
  setupFiles: ['./vitest.setup.js'],
});
