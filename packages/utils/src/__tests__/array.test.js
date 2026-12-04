import { describe, it, expect } from 'vitest';
import { min, max, toArray } from '../array';

describe('min', () => {
  const testData = [
    ['returns the min among the provided numbers', [2, 1, -2, -10, 3], -10],
    [
      'returns the min (lexicographically) among the provided strings',
      ['beta', 'bet', 'ALPHA', 'alpha', 'alphabet', 'BETA'],
      'alpha',
    ],
    ['returns `undefined` for undefined input', undefined, undefined],
    ['returns `undefined` for null input', null, undefined],
    ['returns `undefined` for empty array', [], undefined],
  ];

  it.each(testData)('%s', (_, input, expected) => {
    expect(min(input)).toBe(expected);
  });
});

describe('max', () => {
  const testData = [
    ['returns the max among the provided numbers', [2, 1, -2, -10, 3], 3],
    [
      'returns the max (lexicographically) among the provided strings',
      ['beta', 'bet', 'ALPHA', 'alpha', 'alphabet', 'BETA'],
      'BETA',
    ],
    ['returns `undefined` for undefined input', undefined, undefined],
    ['returns `undefined` for null input', null, undefined],
    ['returns `undefined` for empty array', [], undefined],
  ];

  it.each(testData)('%s', (_, input, expected) => {
    expect(max(input)).toBe(expected);
  });
});

describe('toArray', () => {
  it('array input', () => {
    expect(toArray(['a'])).toStrictEqual(['a']);
    expect(toArray(['a', 'b', 'c'])).toStrictEqual(['a', 'b', 'c']);
  });

  it('non array input', () => {
    expect(toArray('a')).toStrictEqual(['a']);
    expect(toArray(undefined)).toStrictEqual([undefined]);
  });
});
