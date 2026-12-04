/**
 * Runs before each test file in browser-mode projects.
 */
import { afterEach } from 'vitest';
import { cleanup } from '@tupaia/test-utils/browser';

afterEach(() => {
  cleanup();
});
