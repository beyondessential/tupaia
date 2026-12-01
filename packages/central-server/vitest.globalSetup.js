/**
 * Runs once, before and after the whole test run (in the main Vitest process, not a test worker).
 *
 * Uses the database directly, not through models: models listen for database changes, and would run
 * change handlers (such as question hooks) in this process as well as in the test worker.
 */
import { clearTestData, getTestDatabase } from '@tupaia/database';
import { getIsProductionEnvironment } from '@tupaia/utils';
import { configureEnv } from './src/configureEnv';

export function setup() {
  configureEnv();

  if (getIsProductionEnvironment()) {
    // Don't test on production
    throw new Error('Never run the test suite on the production server, it messes with data!');
  }
}

export async function teardown() {
  const database = getTestDatabase();
  await clearTestData(database);
  await database.closeConnections();
}
