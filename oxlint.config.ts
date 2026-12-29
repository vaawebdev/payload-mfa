import { defineConfig } from 'oxlint'

export default defineConfig({
  plugins: ['eslint', 'typescript', 'unicorn', 'oxc', 'react'],
  categories: { correctness: 'error' },
  env: { browser: true, node: true, es2024: true },
  ignorePatterns: ['dist'],
  rules: {
    'typescript/consistent-type-definitions': ['error', 'type'],
    'no-unused-vars': [
      'error',
      { argsIgnorePattern: '^_', varsIgnorePattern: '^_', ignoreRestSiblings: true },
    ],
    'react/rules-of-hooks': 'error',
    'react/exhaustive-deps': 'error',
    'no-nested-ternary': 'error',
  },
})
