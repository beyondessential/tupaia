/**
 * Shared Vitest configuration. Each package’s `vitest.config.mts` calls one of these factories.
 */
import { playwright } from '@vitest/browser-playwright';
import { existsSync, readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';
import type { Plugin, UserConfigFnPromise } from 'vite';
import { defineConfig, mergeConfig, type ViteUserConfig } from 'vitest/config';

const repoRoot = import.meta.dirname;

export interface ProjectOptions {
  /** Replaces the default `include` globs. */
  include?: string[];
  /** Package-specific setup files, run after the shared one. Paths are relative to the package. */
  setupFiles?: string[];
  /**
   * Workspace packages (e.g. `@tupaia/server-boilerplate`) to load from source rather than their
   * built `dist`. `vi.mock` only applies to imports in source that Vite transforms, so use this when
   * a test mocks a module that another workspace package imports.
   */
  sourcePackages?: string[];
  /**
   * Browser projects only: serve Mock Service Worker’s `mockServiceWorker.js` from the package’s
   * own `msw`, for tests that use `setupWorker`. Replaces the package’s `public` directory in tests.
   */
  serveMockServiceWorker?: boolean;
  /** Any other config, deep-merged last. */
  config?: ViteUserConfig;
}

const sourceEntryPoint = (packageName: string) => {
  const directory = path.join(repoRoot, 'packages', packageName.replace(/^@tupaia\//, ''), 'src');
  const entryPoint = ['index.ts', 'index.js']
    .map(file => path.join(directory, file))
    .find(file => existsSync(file));
  if (!entryPoint) throw new Error(`No source entry point found for ${packageName}`);
  return entryPoint;
};

const DEFAULT_INCLUDE = ['src/__tests__/**/*.test.{js,jsx,ts,tsx}'];

const baseConfig = ({ include = DEFAULT_INCLUDE }: ProjectOptions) =>
  defineConfig({
    test: {
      include,
      clearMocks: true,
      testTimeout: 30_000,
      hookTimeout: 30_000,
      coverage: {
        provider: 'v8',
        include: ['src/**'],
        exclude: ['src/__tests__/**'],
      },
    },
  });

/** Tests that run in Node and don’t need the test database. */
export const nodeProject = (options: ProjectOptions = {}) =>
  mergeConfig(
    mergeConfig(baseConfig(options), {
      resolve: {
        alias: (options.sourcePackages ?? []).map(packageName => ({
          find: new RegExp(`^${packageName}$`),
          replacement: sourceEntryPoint(packageName),
        })),
      },
      test: {
        environment: 'node',
        setupFiles: [path.join(repoRoot, 'vitest.setup.node.ts'), ...(options.setupFiles ?? [])],
        server: {
          deps: {
            // Other workspace packages are consumed through their built (CommonJS) `dist`. Load
            // them with Node, like any other dependency, rather than transforming them with Vite.
            external: [/\/packages\/[^/]+\/dist\//],
          },
        },
      },
    } satisfies ViteUserConfig),
    options.config ?? {},
  );

/**
 * Tests that use the test database. Test files run one at a time, because they share the database.
 */
export const dbProject = (options: ProjectOptions = {}) =>
  nodeProject({
    ...options,
    config: mergeConfig({ test: { fileParallelism: false } }, options.config ?? {}),
  });

/** Plugins of the frontend Vite config that only matter for builds or the dev server */
const BUILD_ONLY_PLUGINS = ['vite:compression', 'vite-plugin-ejs'];

/**
 * The parts of the frontend Vite config (`vite.config.js`) that tests need, as the dev server sees
 * it: aliases, defines and plugins, but not build or server options.
 */
const frontendViteConfig = async (): Promise<ViteUserConfig> => {
  // @ts-ignore -- vite.config.js has no type declarations
  const viteConfigModule: { default: UserConfigFnPromise } = await import('./vite.config.js');
  const { resolve, define, plugins, optimizeDeps, envPrefix } = await viteConfigModule.default({
    command: 'serve',
    mode: 'test',
  });
  return {
    resolve,
    define,
    optimizeDeps,
    envPrefix,
    plugins: ((plugins ?? []) as unknown[])
      .flat(Infinity)
      .filter(
        (plugin): plugin is Plugin =>
          !!plugin &&
          typeof plugin === 'object' &&
          !BUILD_ONLY_PLUGINS.includes((plugin as Plugin).name),
      ),
  };
};

/**
 * Serves `/mockServiceWorker.js` from the `msw` that the package in the current directory resolves,
 * so the worker always matches the installed version and isn’t copied into the package
 */
const serveMockServiceWorker = (): Plugin => {
  const require = createRequire(path.join(process.cwd(), 'package.json'));
  const workerPath = path.join(
    path.dirname(require.resolve('msw/package.json')),
    'lib/mockServiceWorker.js',
  );
  return {
    name: 'tupaia:serve-mock-service-worker',
    configureServer(server) {
      server.middlewares.use('/mockServiceWorker.js', (_request, response) => {
        response.setHeader('Content-Type', 'text/javascript');
        response.end(readFileSync(workerPath));
      });
    },
  };
};

/** Tests of frontend code, which run in a real browser (Chromium, through Playwright). */
export const browserProject = async (options: ProjectOptions = {}) =>
  mergeConfig(
    mergeConfig(mergeConfig(await frontendViteConfig(), baseConfig(options)), {
      plugins: options.serveMockServiceWorker ? [serveMockServiceWorker()] : [],
      optimizeDeps: {
        // Find every dependency before the tests start. Otherwise Vite finds some as tests import
        // them, then reloads the page to re-optimise, which fails the test files being run
        entries: ['src/**/*.{js,jsx,ts,tsx}', '!src/**/*.d.ts'],
      },
      test: {
        setupFiles: [path.join(repoRoot, 'vitest.setup.browser.ts'), ...(options.setupFiles ?? [])],
        browser: {
          enabled: true,
          // Node’s default locale, which jsdom used: some components format dates by locale
          provider: playwright({ contextOptions: { locale: 'en-US' } }),
          headless: true,
          instances: [{ browser: 'chromium' }],
          // jsdom’s window size, which the tests were written against. Vitest’s default is a phone’s.
          viewport: { width: 1024, height: 768 },
          screenshotFailures: false,
        },
      },
    } satisfies ViteUserConfig),
    options.config ?? {},
  );
