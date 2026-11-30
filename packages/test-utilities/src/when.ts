import { equals } from '@vitest/expect';
import type { Mock } from 'vitest';

type Implementation = (...args: any[]) => unknown;

interface Case {
  matchers: unknown[];
  implementation: Implementation;
}

class WhenMock {
  private readonly cases: Case[] = [];
  private defaultImplementation: Implementation | undefined;

  public constructor(mock: Mock) {
    mock.mockImplementation((...args: unknown[]) => {
      const match = this.cases.find(
        ({ matchers }) =>
          matchers.length === args.length &&
          matchers.every((matcher, index) => equals(args[index], matcher)),
      );
      return (match?.implementation ?? this.defaultImplementation)?.(...args);
    });
  }

  /**
   * Starts a case for calls whose arguments equal `matchers`, which may be asymmetric matchers such
   * as `expect.arrayContaining(…)`. Registering the same matchers again replaces the earlier case.
   */
  public calledWith(...matchers: unknown[]) {
    const register = (implementation: Implementation) => {
      const existing = this.cases.findIndex(({ matchers: other }) => equals(other, matchers));
      if (existing !== -1) this.cases.splice(existing, 1);
      this.cases.push({ matchers, implementation });
      return this;
    };

    return {
      mockImplementation: register,
      mockReturnValue: (value: unknown) => register(() => value),
      mockResolvedValue: (value: unknown) => register(async () => value),
      mockRejectedValue: (reason: unknown) => register(async () => Promise.reject(reason)),
    };
  }

  /** Used for calls that match no case. */
  public mockImplementation(implementation: Implementation) {
    this.defaultImplementation = implementation;
    return this;
  }

  public mockReturnValue(value: unknown) {
    return this.mockImplementation(() => value);
  }

  public mockResolvedValue(value: unknown) {
    return this.mockImplementation(async () => value);
  }

  public mockRejectedValue(reason: unknown) {
    return this.mockImplementation(async () => Promise.reject(reason));
  }
}

const whenMocks = new WeakMap<Mock, WhenMock>();

/**
 * Gives a mock different behaviour depending on its arguments. A replacement for the subset of
 * `jest-when` our tests use. Calling it again for the same mock adds to its existing cases.
 *
 * @example
 * const fetch = vi.fn();
 * when(fetch)
 *   .mockResolvedValue([]) // for any other arguments
 *   .calledWith('programs', expect.objectContaining({ code: 'P1' }))
 *   .mockResolvedValue([{ id: 'p1' }]);
 */
export const when = (mock: Mock) => {
  let whenMock = whenMocks.get(mock);
  if (!whenMock) {
    whenMock = new WhenMock(mock);
    whenMocks.set(mock, whenMock);
  }
  return whenMock;
};
