import { vi, type MockInstance } from 'vitest';
import { Authenticator } from '@tupaia/auth';

export const BASIC_ACCESS = {
  DL: ['Public'],
};

let getAccessPolicyForUserMock: MockInstance;

export const grantUserAccess = (
  userId: string,
  accessPolicyObject: Record<string, string[]> = BASIC_ACCESS,
) => {
  getAccessPolicyForUserMock = vi
    .spyOn(Authenticator.prototype, 'getAccessPolicyForUser')
    .mockImplementation(async (id: string) => (id === userId ? accessPolicyObject : {}));
};

export const revokeAccess = () => {
  getAccessPolicyForUserMock.mockRestore();
};
