import { describe, expect, it } from 'vitest';
import { createMockInstance } from '../createMockInstance';

class Base {
  public baseMethod() {
    return 'base';
  }
}

class Example extends Base {
  public readonly field = 'set by constructor';

  public constructor() {
    super();
    throw new Error('The constructor should not run');
  }

  public method() {
    return 'real';
  }

  public get accessor() {
    return 'accessor';
  }
}

describe('createMockInstance', () => {
  it('creates an instance of the class without calling its constructor', () => {
    const instance = createMockInstance(Example);

    expect(instance).toBeInstanceOf(Example);
    expect(instance.field).toBeUndefined();
  });

  it('replaces own and inherited methods with mocks', () => {
    const instance = createMockInstance(Example);

    expect(instance.method()).toBeUndefined();
    expect(instance.baseMethod()).toBeUndefined();
    expect(instance.method).toHaveBeenCalledOnce();
    expect(instance.baseMethod).toHaveBeenCalledOnce();
  });

  it('leaves accessors alone', () => {
    const instance = createMockInstance(Example);

    expect(instance.accessor).toBe('accessor');
  });

  it('uses function overrides as mock implementations', () => {
    const instance = createMockInstance(Example, { method: () => 'override' });

    expect(instance.method()).toBe('override');
    expect(instance.method).toHaveBeenCalledOnce();
  });

  it('sets other overrides as they are', () => {
    const instance = createMockInstance(Example, { field: 'override' });

    expect(instance.field).toBe('override');
  });

  it('gives each instance its own mocks', () => {
    const first = createMockInstance(Example);
    const second = createMockInstance(Example);

    first.method();

    expect(first.method).toHaveBeenCalledOnce();
    expect(second.method).not.toHaveBeenCalled();
  });
});
