import js from '@eslint/js';
import globals from 'globals';
import tseslint from 'typescript-eslint';
import eslintConfigPrettier from 'eslint-config-prettier';

export default tseslint.config(
  {
    ignores: ['dist/**', 'node_modules/**', 'coverage/**', '*.config.js', '*.config.ts'],
  },

  js.configs.recommended,

  ...tseslint.configs.recommended,

  {
    files: ['src/**/*.ts'],
    languageOptions: {
      globals: globals.node,
    },
    rules: {
      // Prevent unused variables
      '@typescript-eslint/no-unused-vars': [
        'error',
        {
          argsIgnorePattern: '^_',
          varsIgnorePattern: '^_',
          caughtErrorsIgnorePattern: '^_',
        },
      ],

      // Prefer explicit types for important boundaries
      '@typescript-eslint/explicit-function-return-type': 'off',

      // Avoid unsafe any usage
      '@typescript-eslint/no-explicit-any': 'error',

      // Avoid unnecessary non-null assertions
      '@typescript-eslint/no-non-null-assertion': 'warn',
    },
  },

  // Keep Prettier formatting rules from conflicting with ESLint.
  eslintConfigPrettier,
);
