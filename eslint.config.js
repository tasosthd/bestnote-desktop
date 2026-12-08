import globals from 'globals';

export default [
  { ignores: ['node_modules/**', 'dist/**', 'app/**', 'web/**', 'vendor/**', 'overlay/**', 'test-results/**', 'playwright-report/**'] },
  { files: ['src/main/**/*.js', 'scripts/**/*.js', 'tests/**/*.js', 'eslint.config.js', 'playwright.config.js'], languageOptions: { ecmaVersion: 2023, sourceType: 'module', globals: { ...globals.node, ...globals.browser } }, rules: { 'no-unused-vars': ['warn', { argsIgnorePattern: '^_|^e$|^ev$' }], 'no-undef': 'error', eqeqeq: ['warn', 'smart'] } },
  { files: ['src/preload/**/*.cjs', 'build/**/*.cjs'], languageOptions: { ecmaVersion: 2023, sourceType: 'commonjs', globals: { ...globals.node } } },
  { files: ['overlay/**/*.js'], languageOptions: { ecmaVersion: 2023, sourceType: 'script', globals: { ...globals.browser, bn: 'readonly' } }, rules: { 'no-undef': 'error' } }
];
