import { beforeAll } from 'vitest';
import { resetTestData } from './src/tests/testUtilities';

beforeAll(async () => {
  // Without an SMTP host, `sendEmail` drops mail instead of sending it, whoever calls it. Unset
  // here, not in `test.env`: test files that call `configureEnv()` when loaded would set it again.
  delete process.env.SMTP_HOST;

  await resetTestData();
});
