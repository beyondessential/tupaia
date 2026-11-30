import { describe, expect, it, vi } from 'vitest';
import { when } from '../when';

describe('when', () => {
  it('returns the value registered for matching arguments', () => {
    const mock = vi.fn();
    when(mock)
      .calledWith('a', 1)
      .mockReturnValue('first')
      .calledWith('b')
      .mockReturnValue('second');

    expect(mock('a', 1)).toBe('first');
    expect(mock('b')).toBe('second');
  });

  it('supports asymmetric matchers', () => {
    const mock = vi.fn();
    when(mock)
      .calledWith({ fields: expect.arrayContaining(['id']), code: expect.toBeOneOf(['x', 'y']) })
      .mockReturnValue('matched');

    expect(mock({ fields: ['name', 'id'], code: 'y' })).toBe('matched');
    expect(mock({ fields: ['name'], code: 'y' })).toBeUndefined();
  });

  it('requires the same number of arguments', () => {
    const mock = vi.fn();
    when(mock).calledWith('a', undefined).mockReturnValue('matched');

    expect(mock('a', undefined)).toBe('matched');
    expect(mock('a')).toBeUndefined();
  });

  it('falls back to the default implementation', () => {
    const mock = vi.fn();
    when(mock).mockReturnValue('default').calledWith('a').mockReturnValue('matched');

    expect(mock('a')).toBe('matched');
    expect(mock('b')).toBe('default');
  });

  it('resolves and rejects promises', async () => {
    const mock = vi.fn();
    when(mock)
      .calledWith('resolve')
      .mockResolvedValue('resolved')
      .calledWith('reject')
      .mockRejectedValue(new Error('rejected'));

    await expect(mock('resolve')).resolves.toBe('resolved');
    await expect(mock('reject')).rejects.toThrow('rejected');
  });

  it('replaces a case registered again with the same matchers', () => {
    const mock = vi.fn();
    when(mock).calledWith('a').mockReturnValue('old').calledWith('a').mockReturnValue('new');

    expect(mock('a')).toBe('new');
  });

  it('adds to the same cases when called again for a mock', () => {
    const mock = vi.fn();
    when(mock).calledWith('a').mockReturnValue('first');
    when(mock).calledWith('b').mockReturnValue('second');

    expect(mock('a')).toBe('first');
    expect(mock('b')).toBe('second');
  });

  it('records calls on the mock', () => {
    const mock = vi.fn();
    when(mock).calledWith('a').mockReturnValue('matched');

    mock('a');

    expect(mock).toHaveBeenCalledExactlyOnceWith('a');
  });
});
