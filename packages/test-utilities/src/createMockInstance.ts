import { type Mocked, vi } from 'vitest';

type Constructor<T> = abstract new (...args: never[]) => T;

/**
 * Creates an instance of `Class` without calling its constructor, with every method (including
 * inherited ones) replaced by a `vi.fn()` that returns `undefined`. Properties that the constructor
 * would set are absent.
 *
 * @param overrides Members to set on the instance after mocking. Functions become the
 * implementations of mocks, so calls to them are still recorded.
 *
 * @example
 * const dhisApi = createMockInstance(DhisApi, { getServerName: () => 'test' });
 * dhisApi.getServerName(); // 'test'
 * expect(dhisApi.getServerName).toHaveBeenCalledOnce();
 */
export const createMockInstance = <T extends object>(
  Class: Constructor<T>,
  overrides: Partial<Record<keyof T, unknown>> = {},
): Mocked<T> => {
  const instance = Object.create(Class.prototype);

  const mockedKeys = new Set<string>();
  for (
    let prototype = Class.prototype;
    prototype && prototype !== Object.prototype;
    prototype = Object.getPrototypeOf(prototype)
  ) {
    for (const key of Object.getOwnPropertyNames(prototype)) {
      if (key === 'constructor' || mockedKeys.has(key)) continue;

      // Skip accessors: reading `value` doesn’t invoke them
      const { value } = Object.getOwnPropertyDescriptor(prototype, key) ?? {};
      if (typeof value !== 'function') continue;

      instance[key] = vi.fn();
      mockedKeys.add(key);
    }
  }

  for (const [key, value] of Object.entries(overrides)) {
    // Define rather than assign, so overrides can shadow accessors (which may lack a setter)
    Object.defineProperty(instance, key, {
      configurable: true,
      enumerable: true,
      value: typeof value === 'function' ? vi.fn(value as (...args: unknown[]) => unknown) : value,
      writable: true,
    });
  }

  return instance;
};
