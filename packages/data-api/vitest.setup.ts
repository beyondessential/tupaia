import { beforeAll, afterAll } from 'vitest';
import { getTestModels, setupTest, clearTestData } from '@tupaia/database';
import { SETUP } from './src/__tests__/TupaiaDataApi.fixtures';
import { configureEnv } from './src/configureEnv';

configureEnv();

const models = getTestModels();

beforeAll(async () => {
  await setupTest(models, SETUP);
});

afterAll(async () => {
  await clearTestData(models.database);
  await models.database.closeConnections();
});
