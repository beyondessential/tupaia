import { describe, it, beforeAll, expect } from 'vitest';
import { randomEmail } from '@tupaia/test-utils';
import { getAuthorizationHeader, TestableApp } from '../testUtilities';

describe('/user', () => {
  const app = new TestableApp();
  const { models } = app;
  const { VERIFIED } = models.user.emailVerifiedStatuses;

  const dummyFields = {
    firstName: 'Automated test',
    lastName: 'User',
    password: 'password',
    passwordConfirm: 'password',
    contactNumber: '900000000',
    employer: 'Test',
    position: 'Robot',
    deviceName: 'foobar',
  };

  const headers = { authorization: getAuthorizationHeader() };

  describe('POST', () => {
    const emailAddress = randomEmail();
    let userId;

    beforeAll(async () => {
      const userResponse = await app.post('user', {
        headers,
        body: {
          emailAddress,
          ...dummyFields,
        },
      });
      userId = userResponse.body.userId;

      await models.user.updateById(userId, {
        verified_email: VERIFIED,
      });
    });

    it('should have created the user', async () => {
      const user = await models.user.findById(userId);
      expect(user).to.exist;
      return expect(user.getData()).resolves.to.include({
        first_name: dummyFields.firstName,
        last_name: dummyFields.lastName,
        employer: dummyFields.employer,
        position: dummyFields.position,
        mobile_number: dummyFields.contactNumber,
        email: emailAddress,
      });
    });

    it('should have no UserEntityPermission model in database', async () => {
      const userEntityPermissions = await models.userEntityPermission.find({ user_id: userId });
      expect(userEntityPermissions.length).to.equal(0);
    });
  });
});
