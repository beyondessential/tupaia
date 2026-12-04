import { vi } from 'vitest';
import { MockDataTableApi, MockTupaiaApiClient } from '@tupaia/api-client';
import { encryptPassword } from '@tupaia/auth';
import { findOrCreateDummyRecord, getTestDatabase, getTestModels } from '@tupaia/database';
import { TestableServer } from '@tupaia/server-boilerplate';
import { createBasicHeader } from '@tupaia/utils';

import { createApp } from '../../../app';
import { eventsDataTable } from '../../fixtures';
import type { TestModelRegistry } from '../../types';
import { PUBLIC_PERMISSION_GROUP, REPORT } from './integration.fixtures';

export const models = getTestModels() as TestModelRegistry;

const userAccountEmail = 'ash-ketchum@pokemon.org';
const userAccountPassword = 'test';

// mock out the api client, specifically the data table service
vi.mock('@tupaia/api-client', async importOriginal => {
  const actual = await importOriginal<typeof import('@tupaia/api-client')>();
  return {
    ...actual,
    TupaiaApiClient: vi.fn().mockImplementation(function () {
      return new MockTupaiaApiClient({
        dataTable: new MockDataTableApi({ events: eventsDataTable }),
      });
    }),
  };
});

// mock out the data broker
vi.mock('@tupaia/data-broker', () => ({
  DataBroker: vi.fn().mockImplementation(function () {
    return {};
  }),
}));

export const setupTestData = async () => {
  const permissionGroup = await findOrCreateDummyRecord(
    models.permissionGroup,
    {
      name: PUBLIC_PERMISSION_GROUP.name,
    },
    PUBLIC_PERMISSION_GROUP,
  );

  // add report
  await findOrCreateDummyRecord(
    models.report,
    {
      code: REPORT.code,
    },
    {
      ...REPORT,
      permission_group_id: permissionGroup.id,
    },
  );

  // add user
  const { VERIFIED } = models.user.emailVerifiedStatuses;
  const passwordHash = await encryptPassword(userAccountPassword);

  await findOrCreateDummyRecord(
    models.user,
    {
      email: userAccountEmail,
    },
    {
      first_name: 'Ash',
      last_name: 'Ketchum',
      password_hash: passwordHash,
      verified_email: VERIFIED,
    },
  );
};

export const setupTestApp = async () => {
  await setupTestData();
  const app = new TestableServer(await createApp(getTestDatabase()));
  app.setDefaultHeader('Authorization', createBasicHeader(userAccountEmail, userAccountPassword));

  return app;
};
