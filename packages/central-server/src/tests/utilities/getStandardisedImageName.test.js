import { describe, it, expect } from 'vitest';
import { getStandardisedImageName } from '../../utilities/getStandardisedImageName';

describe('getStandardisedImageName()', () => {
  it('should return the correct image name', () => {
    expect(getStandardisedImageName('test', 'logo')).to.equal('test_logo');
  });
});
