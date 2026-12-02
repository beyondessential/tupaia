import { describe, it, expect } from 'vitest';
import { removeAt } from '../../utils/removeAt';

describe('removeAt', () => {
  describe('throws for invalid index', () => {
    const testData: [string, unknown][] = [
      ['string', '1'],
      ['array', [1, 2]],
      ['negative number', -1],
      ['+Infinity', Number.POSITIVE_INFINITY],
      ['-Infinity', Number.NEGATIVE_INFINITY],
    ];

    it.each(testData)('%s', (_, input) => {
      const array: unknown[] = [];
      const index = input as number;
      expect(() => removeAt(array, index)).toThrow('not a positive integer');
    });
  });

  describe('removes the item at the specified index', () => {
    const testData: [string, [string[], number], string[]][] = [
      ['empty array', [[], 0], []],
      ['non empty array, remove at start', [['a', 'b', 'c'], 0], ['b', 'c']],
      ['non empty array, remove at middle', [['a', 'b', 'c'], 1], ['a', 'c']],
      [
        'non empty array, remove at middle (multiple elements)',
        [['a', 'b', 'c', 'd'], 1],
        ['a', 'c', 'd'],
      ],
      ['non empty array, remove at end', [['a', 'b', 'c'], 2], ['a', 'b']],
      ['non empty array, out of bounds index', [['a', 'b', 'c'], 3], ['a', 'b', 'c']],
    ];

    it.each(testData)('%s', (_, input, expected) => {
      const [array, index] = input;
      expect(removeAt(array, index)).toStrictEqual(expected);
    });
  });

  it('does not mutate the provided array', () => {
    const array = ['a', 'b'];
    removeAt(array, 1);
    expect(array).toStrictEqual(['a', 'b']);
  });
});
