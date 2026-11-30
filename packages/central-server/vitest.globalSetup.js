/**
 * Runs once, before and after the whole test run (in the main Vitest process, not a test worker).
 */
import { clearTestData } from '@tupaia/database';
import { getIsProductionEnvironment } from '@tupaia/utils';
import { configureEnv } from './src/configureEnv';
import { getModels, resetTestData } from './src/tests/testUtilities/database';

export async function setup() {
  configureEnv();

  if (getIsProductionEnvironment()) {
    // Don't test on production
    throw new Error('Never run the test suite on the production server, it messes with data!');
  }

  await resetTestData();
}

export async function teardown() {
  const models = getModels();
  await clearTestData(models.database);
  await models.database.closeConnections();
}
