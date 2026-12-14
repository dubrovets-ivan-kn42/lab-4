import js from '@eslint/js';
import globals from 'globals';

export default [
  {
    ignores: ['docs/**', 'node_modules/**', 'webpack.config.cjs', 'figma-plugin/**'],
  },
  js.configs.recommended,
  {
    files: ['src/scripts/**/*.js'],
    languageOptions: {
      ecmaVersion: 2023,
      sourceType: 'module',
      globals: {
        ...globals.browser,
      },
    },
    rules: {
      'no-unused-vars': ['error', { argsIgnorePattern: '^_' }],
      'no-var': 'error',
      'prefer-const': 'error',
      eqeqeq: ['error', 'always'],
    },
  },
];
