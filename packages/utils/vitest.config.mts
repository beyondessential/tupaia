import { nodeProject } from '../../vitest.shared.mjs';

export default nodeProject({
  config: { test: { env: { TZ: 'Australia/Melbourne' } } },
});
