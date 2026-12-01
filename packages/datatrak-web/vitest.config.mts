import { browserProject } from '../../vitest.shared.mjs';

export default browserProject({
  setupFiles: ['./vitest.setup.ts'],
  serveMockServiceWorker: true,
  config: {
    optimizeDeps: {
      // Imported by the Node polyfills, which the dependency scan doesn’t see. Found later, they
      // would make Vite reload the page mid-run
      include: [
        'fs',
        'module',
        'stream',
        'util',
        'zlib',
        'vite-plugin-node-polyfills/shims/buffer',
        'vite-plugin-node-polyfills/shims/process',
      ],
    },
  },
});
