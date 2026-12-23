import js from '@eslint/js'
import { defineConfig, globalIgnores } from 'eslint/config'
import globals from 'globals'
import reactHooks from 'eslint-plugin-react-hooks'
import reactRefresh from 'eslint-plugin-react-refresh'
import tseslint from 'typescript-eslint'

export default defineConfig([
  globalIgnores([
    'node_modules/**', 'dist/**', 'dist-pages-preview/**',
    'build-root/**', 'build-pages-preview/**', 'build-development-preview/**', 'build-production/**', '.react-router/**',
    '.checkpoints/**', '.cache/**', 'test-results/**', 'playwright-report/**',
    'test-results-pages/**', 'playwright-pages-report/**',
  ]),
  {
    files: ['**/*.{ts,tsx}'],
    extends: [js.configs.recommended, tseslint.configs.recommended],
  },
  {
    files: ['src/**/*.{ts,tsx}', 'preview/**/*.{ts,tsx}', 'labs/navigation/**/*.{ts,tsx}', 'labs/hero/**/*.{ts,tsx}', 'labs/haegeum/**/*.{ts,tsx}', 'labs/sound/**/*.{ts,tsx}', 'labs/interaction/**/*.{ts,tsx}', 'labs/strings/**/*.{ts,tsx}', 'labs/landscape/**/*.{ts,tsx}', 'labs/portrait-light/**/*.{ts,tsx}'],
    languageOptions: { globals: globals.browser },
    extends: [
      reactHooks.configs.flat.recommended,
      reactRefresh.configs.vite,
    ],
  },
  {
    files: ['*.config.*', 'config/**/*.ts', 'scripts/**/*.mjs', 'tests/**/*.{ts,mjs}'],
    languageOptions: { globals: globals.node },
  },
  {
    files: ['**/*.{js,mjs}'],
    extends: [js.configs.recommended],
  },
  {
    files: ['tests/**/*.ts'],
    languageOptions: { globals: { ...globals.node, ...globals.browser } },
  },
  {
    files: ['src/root.tsx', 'src/routes/**/*.tsx'],
    rules: {
      'react-refresh/only-export-components': ['error', { allowExportNames: ['meta', 'Layout'] }],
    },
  },
])
