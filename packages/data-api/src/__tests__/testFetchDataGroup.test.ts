import { describe, it, expect } from 'vitest';
import { getTestDatabase } from '@tupaia/database';

import { TupaiaDataApi } from '../TupaiaDataApi';

describe('fetchDataGroup()', () => {
  const api = new TupaiaDataApi(getTestDatabase());

  it('throws an error with invalid parameters', async () => {
    await expect(api.fetchDataGroup()).rejects.toThrow(/data group code/);
  });

  it('returns a data group in the correct format', async () => {
    await expect(api.fetchDataGroup('BCDTEST')).resolves.toStrictEqual({
      code: 'BCDTEST',
      name: 'Basic Clinic Data Test',
    });
  });

  // `dataElements` are checked for the same members in any order. Not with Chai’s `deep.members`,
  // which treats `options: undefined` as different from no `options`

  it('returns a data group with data elements in the correct format', async () => {
    const dataGroup = await api.fetchDataGroup('BCDTEST', ['BCD1TEST', 'BCD57TEST'], {
      includeOptions: false,
    });

    expect(dataGroup).toStrictEqual(
      expect.objectContaining({ code: 'BCDTEST', name: 'Basic Clinic Data Test' }),
    );
    expect(dataGroup.dataElements).toHaveLength(2);
    expect(dataGroup.dataElements).toEqual(
      expect.arrayContaining([
        { code: 'BCD57TEST', name: 'Foundation', text: 'What foundations is it built on?' },
        { code: 'BCD1TEST', name: 'Facility Status', text: 'What the status of the facility?' },
      ]),
    );
  });

  it('returns a data group with data elements with options metadata included', async () => {
    const dataGroup = await api.fetchDataGroup('BCDTEST', ['BCD1TEST', 'BCD57TEST', 'BCD902TEST']);

    expect(dataGroup).toStrictEqual(
      expect.objectContaining({ code: 'BCDTEST', name: 'Basic Clinic Data Test' }),
    );
    expect(dataGroup.dataElements).toHaveLength(3);
    expect(dataGroup.dataElements).toEqual(
      expect.arrayContaining([
        {
          code: 'BCD57TEST',
          name: 'Foundation',
          options: {
            'Concrete slab': 'Concrete slab',
            'Concrete stumps': 'Concrete stumps',
            Earth: 'Earth',
            Other: 'Other',
            'Timber on ground': 'Timber on ground',
            'Timber stumps': 'Timber stumps',
          },
          text: 'What foundations is it built on?',
        },
        {
          code: 'BCD1TEST',
          name: 'Facility Status',
          options: undefined,
          text: 'What the status of the facility?',
        },
        {
          code: 'BCD902TEST',
          name: 'Terrain',
          options: {
            Earth: 'Earth',
            Fire: 'Fire',
            Other: 'Other',
            Space: 'Space',
            rock: 'Rocky terrain',
            sea: 'The Ocean',
          },
          text: 'What kind of terrain?',
        },
      ]),
    );
  });
});
