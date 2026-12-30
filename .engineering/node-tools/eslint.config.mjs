import { resolve } from 'node:path';
import js from '@eslint/js';
import { fixupConfigRules } from '@eslint/compat';
import ts from 'typescript-eslint';
import security from 'eslint-plugin-security';

export default [
  { ignores: ['**/node_modules/**', '**/out/**', '**/dist/**', '**/build/**', '**/coverage/**', '**/generated/**', '**/obj/**', '**/bin/**', '**/.astro/**', '**/.engineering/**'] },
  js.configs.recommended,
  ...ts.configs.strict,
  // Rules that need type information: deprecated code, forgotten promises and unsafe values.
  ...ts.configs.strictTypeChecked.map((config) => ({ ...config, files: ['**/*.{ts,tsx}'] })),
  {
    files: ['**/*.{ts,tsx}'],
    languageOptions: { parserOptions: { projectService: true, tsconfigRootDir: resolve(import.meta.dirname, '../..') } },
    rules: {
      // The test runner of Node waits for its own tests. Every other promise needs an answer.
      '@typescript-eslint/no-floating-promises': ['error', { allowForKnownSafeCalls: [{ from: 'package', name: ['describe', 'it', 'suite', 'test'], package: 'node:test' }] }],
      '@typescript-eslint/no-confusing-void-expression': ['error', { ignoreArrowShorthand: true }],
      '@typescript-eslint/restrict-template-expressions': ['error', { allowNumber: true }]
    }
  },
  ...fixupConfigRules(security.configs.recommended),
  {
    files: ['**/*.{js,mjs,cjs}'],
    languageOptions: {
      globals: { AbortSignal: 'readonly', Buffer: 'readonly', URL: 'readonly', clearTimeout: 'readonly', console: 'readonly', fetch: 'readonly', process: 'readonly', setTimeout: 'readonly' }
    }
  },
  {
    files: ['**/*.{js,mjs,cjs,jsx,ts,tsx}'],
    rules: {
      complexity: ['error', 10],
      'max-depth': ['error', 4],
      'no-restricted-syntax': ['error', { selector: "Identifier[name='Xrm']", message: 'Use the PCF context instead of the global Client API.' }],
      'no-restricted-properties': ['error', { object: 'window', property: 'parent' }, { object: 'window', property: 'top' }],
      'no-eval': 'error',
      'no-implied-eval': 'error'
    }
  },
  // EXC-0001, expires 2027-06-30
  { files: ['core/host/platform-access.ts'], rules: { 'no-restricted-syntax': 'off' } },
  // EXC-0002, expires 2027-06-30
  { files: ['core/host/platform-access.ts'], rules: { 'no-restricted-properties': 'off' } }
];
