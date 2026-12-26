import js from '@eslint/js';
import { fixupConfigRules } from '@eslint/compat';
import ts from 'typescript-eslint';
import security from 'eslint-plugin-security';

export default [
  { ignores: ['**/node_modules/**', '**/out/**', '**/dist/**', '**/build/**', '**/coverage/**', '**/generated/**', '**/obj/**', '**/bin/**', '**/.engineering/**'] },
  js.configs.recommended,
  ...ts.configs.strict,
  ...fixupConfigRules(security.configs.recommended),
  {
    files: ['**/*.{js,mjs,cjs,jsx,ts,tsx}'],
    rules: {
      complexity: ['error', 10],
      'max-depth': ['error', 4],
      'no-restricted-globals': ['error', 'Xrm'],
      'no-eval': 'error',
      'no-implied-eval': 'error'
    }
  },
  // EXC-0001, expires 2027-06-30
  { files: ['core/host/platform-access.ts'], rules: { 'no-restricted-globals': 'off' } }
];
