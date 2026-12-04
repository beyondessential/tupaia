import { describe, it, expect } from 'vitest';
import { getTestDatabase } from '@tupaia/database';

import { TupaiaDataApi } from '../TupaiaDataApi';

describe('fetchDataElements()', () => {
  const api = new TupaiaDataApi(getTestDatabase());

  it('throws an error with invalid parameters', async () => {
    await expect(api.fetchDataElements()).rejects.toThrow(/data element codes/);
    await expect(api.fetchDataElements(null)).rejects.toThrow(/data element codes/);
  });

  it('returns a single data element in the correct format', async () => {
    await expect(
      api.fetchDataElements(['BCD1TEST'], { includeOptions: false }),
    ).resolves.toStrictEqual([
      {
        code: 'BCD1TEST',
        name: 'Facility Status',
      },
    ]);
  });

  it('returns a single data element with options metadata included', async () => {
    await expect(
      api.fetchDataElements(['BCD57TEST'], { includeOptions: true }),
    ).resolves.toStrictEqual([
      {
        code: 'BCD57TEST',
        name: 'Foundation',
        options: {
          'Concrete slab': 'Concrete slab',
          'Concrete stumps': 'Concrete stumps',
          'Timber stumps': 'Timber stumps',
          'Timber on ground': 'Timber on ground',
          Earth: 'Earth',
          Other: 'Other',
        },
      },
    ]);
  });

  it('returns a single data element with options label/value metadata included', async () => {
    await expect(
      api.fetchDataElements(['BCD902TEST'], { includeOptions: true }),
    ).resolves.toStrictEqual([
      {
        code: 'BCD902TEST',
        name: 'Terrain',
        options: {
          rock: 'Rocky terrain',
          sea: 'The Ocean',
          Fire: 'Fire',
          Space: 'Space',
          Earth: 'Earth',
          Other: 'Other',
        },
      },
    ]);
  });

  it('returns multiple data elements in the correct format', async () => {
    await expect(
      api.fetchDataElements(['BCD1TEST', 'BCD57TEST', 'CROP_1', 'CROP_2'], {
        includeOptions: false,
      }),
    ).resolves.to.have.deep.members([
      {
        code: 'BCD1TEST',
        name: 'Facility Status',
      },
      {
        code: 'BCD57TEST',
        name: 'Foundation',
      },
      {
        code: 'CROP_1',
        name: 'Number of potatoes grown',
      },
      {
        code: 'CROP_2',
        name: 'Number of lettuces grown',
      },
    ]);
  });

  it('returns multiple data elements with options metadata included', async () => {
    const dataElements = await api.fetchDataElements(
      ['BCD1TEST', 'BCD57TEST', 'CROP_1', 'CROP_2'],
      {
        includeOptions: true,
      },
    );

    // Same members in any order. Not Chai’s `deep.members`, which treats `options: undefined` as
    // different from no `options`
    expect(dataElements).toHaveLength(4);
    expect(dataElements).toEqual(
      expect.arrayContaining([
        {
          code: 'BCD1TEST',
          name: 'Facility Status',
          options: undefined,
        },
        {
          code: 'BCD57TEST',
          name: 'Foundation',
          options: {
            'Concrete slab': 'Concrete slab',
            'Concrete stumps': 'Concrete stumps',
            'Timber stumps': 'Timber stumps',
            'Timber on ground': 'Timber on ground',
            Earth: 'Earth',
            Other: 'Other',
          },
        },
        {
          code: 'CROP_1',
          name: 'Number of potatoes grown',
          options: undefined,
        },
        {
          code: 'CROP_2',
          name: 'Number of lettuces grown',
          options: undefined,
        },
      ]),
    );
  });
});
