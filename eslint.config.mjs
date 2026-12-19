import { defineConfig, globalIgnores } from 'eslint/config';
import nextVitals from 'eslint-config-next/core-web-vitals';
import nextTs from 'eslint-config-next/typescript';
export default defineConfig([
  ...nextVitals,
  ...nextTs,
  globalIgnores([
    '.next/**',
    'out/**',
    'build_production/**',
    '.cpanel-build/**',
    'uploads/**',
    'test-results/**',
    'playwright-report/**',
    'next-env.d.ts',
  ]),
  {
    // CommonJS entry points loaded by cPanel/Passenger.
    files: ['server.js', 'cpanel/**/*.js'],
    rules: { '@typescript-eslint/no-require-imports': 'off' },
  },
]);
