/**
 * Utility that asserts that a DHIS dimension string contains members independently of their order
 * For example, `ou:ouCode1;ouCode2` is equivalent to `ou:ouCode2;ouCode1`
 */
import { expect } from 'vitest';
export const assertDhisDimensionHasMembers = (dimensionString, targetMembers) => {
  const [, membersString = ''] = dimensionString.split(':');
  const foundMembers = membersString.split(';');
  expect(foundMembers, 'Dimension string does not include the target members').toEqual(
    expect.arrayContaining(targetMembers),
  );
};
