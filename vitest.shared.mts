/**
 * Shared Vitest configuration. Each package’s `vitest.config.ts` calls one of these factories.
 */
import path from 'node:path';
import { defineConfig, mergeConfig, type ViteUserConfig } from 'vitest/config';

const repoRoot = import.meta.dirname;

export interface ProjectOptions {
  /** Replaces the default `include` globs. */
  include?: string[];
  /** Package-specific setup files, run after the shared one. Paths are relative to the package. */
  setupFiles?: string[];
  /** Any other config, deep-merged last. */
  config?: ViteUserConfig;
}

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
