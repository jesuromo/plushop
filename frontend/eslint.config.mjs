import eslint from '@eslint/js';
import eslintPluginPrettierRecommended from 'eslint-plugin-prettier/recommended';
import pluginVue from 'eslint-plugin-vue';
import globals from 'globals';

export default [
  { ignores: ['dist/', 'coverage/'] },
  eslint.configs.recommended,
  ...pluginVue.configs['flat/recommended'],
  // Last, so Prettier owns the formatting and the style rules of the other configs are turned off.
  eslintPluginPrettierRecommended,
  {
    languageOptions: { ecmaVersion: 'latest', sourceType: 'module', globals: { ...globals.browser } },
  },
  {
    files: ['test/**/*.js', 'babel.config.js'],
    languageOptions: { globals: { ...globals.jest, ...globals.node } },
  },
];
