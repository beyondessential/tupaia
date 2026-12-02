import { describe, it, expect } from 'vitest';

import { randomEmail } from '@tupaia/test-utils';
import { UnprocessableContentError } from '@tupaia/utils';

import { createUser } from '../../dataAccessors';
import { getModels } from '../testUtilities/database/getModels';

describe('createUser', () => {
  const models = getModels();

  const buildUserFields = () => ({
    firstName: 'Automated test',
    lastName: 'User',
    emailAddress: randomEmail(),
    password: 'password123',
    employer: 'Test',
    position: 'Robot',
    // Baseline test data (see `addBaselineTestData`)
    countryName: 'Demo Land',
    permissionGroupName: 'Admin',
  });

  it('throws an UnprocessableContentError if the permission group does not exist', async () => {
    const userFields = { ...buildUserFields(), permissionGroupName: 'Nonexistent Group' };

    const promise = createUser(models, userFields);
    await expect(promise).rejects.toBeInstanceOf(UnprocessableContentError);
    await expect(promise).rejects.toThrow(
      'No permission group found with name ‘Nonexistent Group’',
    );
    expect(await models.user.findOne({ email: userFields.emailAddress })).to.equal(null);
  });

  it('throws an UnprocessableContentError if the country does not exist', async () => {
    const userFields = { ...buildUserFields(), countryName: 'Nonexistent Land' };

    const promise = createUser(models, userFields);
    await expect(promise).rejects.toBeInstanceOf(UnprocessableContentError);
    await expect(promise).rejects.toThrow('No country found with name ‘Nonexistent Land’');
    expect(await models.user.findOne({ email: userFields.emailAddress })).to.equal(null);
  });
});
