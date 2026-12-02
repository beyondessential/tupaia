import { describe, it, expect } from 'vitest';

import { ImportValidationError } from '@tupaia/utils';
import { getCountryCode } from '../../../../apiV2/import/importEntities/getCountryCode';

describe('getCountryCode()', () => {
  it('returns our own code for a country name that has no official ISO code', () => {
    expect(getCountryCode('Demo Land')).to.equal('DL');
  });

  it('returns the official ISO 3166-1 alpha-2 code for a country name', () => {
    expect(getCountryCode('Australia')).to.equal('AU');
  });

  it('prefers our own mapping for an unofficial name of a real country', () => {
    expect(getCountryCode('Laos')).to.equal('LA');
  });

  it('is case-insensitive', () => {
    expect(getCountryCode('DEMO LAND')).to.equal('DL');
    expect(getCountryCode('australia')).to.equal('AU');
  });

  it('throws for an unrecognised country name', () => {
    expect(() => getCountryCode('Narnia')).to.throw(
      ImportValidationError,
      'Narnia is not a recognised country',
    );
  });
});
