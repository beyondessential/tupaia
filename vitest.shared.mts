/**
 * Shared Vitest configuration. Each package’s `vitest.config.mts` calls one of these factories.
 */
import { existsSync } from 'node:fs';
import path from 'node:path';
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
