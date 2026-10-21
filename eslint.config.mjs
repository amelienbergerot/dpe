// Contrôle statique du code JavaScript (audit R-15) : variables inutilisées, blocs vides, erreurs usuelles. L'interface (app/app.html) n'est pas analysée.
import js from '@eslint/js';
import globals from 'globals';

export default [
  { ignores: ['dist/', 'refs/', 'releases/', 'node_modules/', 'scratch_debug/', 'dpe_reels/', 'app/', 'audit/'] },
  js.configs.recommended,
  {
    languageOptions: { ecmaVersion: 2025, sourceType: 'module', globals: { ...globals.node } },
    rules: {
      'no-unused-vars': ['error', { args: 'after-used', argsIgnorePattern: '^_', caughtErrors: 'none' }],
      'no-empty': ['error', { allowEmptyCatch: false }]
    }
  },
  { files: ['src/**/*.mjs'], languageOptions: { globals: { ...globals.node, ...globals.browser } } }
];
