import { defineConfig, globalIgnores } from 'eslint/config';
import nextVitals from 'eslint-config-next/core-web-vitals';
import nextTs from 'eslint-config-next/typescript';
import prettierConfig from 'eslint-config-prettier';

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  prettierConfig,
  {
    rules: {
      complexity: ['warn', 15],
      'max-lines-per-function': [
        'warn',
        { max: 55, skipBlankLines: true, skipComments: true },
      ],
    },
  },
  {
    // describe/it blocks are naturally long
    files: ['tests/**'],
    rules: { 'max-lines-per-function': 'off' },
  },
  // Override default ignores of eslint-config-next.
  globalIgnores([
    '**/.next/**',
    '**/node_modules/**',
    'out/**',
    'build/**',
    'coverage/**',
    'next-env.d.ts',
    'src/generated/**',
  ]),
]);

export default eslintConfig;
