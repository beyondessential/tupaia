/* eslint-env node */
module.exports = {
  extends: '@beyondessential/js',
  // No Babel in this package. ESLint 7’s default parser can’t parse class fields
  parser: '@typescript-eslint/parser',
  parserOptions: {
    ecmaVersion: 'latest',
    sourceType: 'module',
  },
  rules: {
    'import/no-extraneous-dependencies': 'error',
  },
  overrides: [
    {
      files: ['src/tests/**/*.js', 'vitest.globalSetup.js'],
      rules: {
        'import/no-extraneous-dependencies': [
          'error',
          {
            devDependencies: true, // allow importing from devDependencies for tests
          },
        ],
        'no-unused-expressions': 'off', // Chai-style assertions, e.g. `expect(x).to.be.true`
      },
    },
  ],
  ignorePatterns: ['dist/', 'node_modules/', '.eslintrc.js'],
};
