import { vi } from 'vitest';
import { createMockInstance } from '@tupaia/test-utilities';

/**
 * Like Sinon’s `createStubInstance`: creates an instance of `Class` whose methods are all mocks
 * returning `undefined`. In `overrides`, mock functions replace methods, and any other value
 * (functions included) becomes the value that method returns.
 */
export const createStubInstance = (Class, overrides = {}) => {
  const instance = createMockInstance(Class);
  for (const [methodName, value] of Object.entries(overrides)) {
    if (!vi.isMockFunction(instance[methodName])) {
      throw new Error(`Cannot stub ${methodName}: ${Class.name} has no such method`);
    }
    if (vi.isMockFunction(value)) {
      instance[methodName] = value;
    } else {
      instance[methodName].mockReturnValue(value);
    }
  }
  return instance;
};
