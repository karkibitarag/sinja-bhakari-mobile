// ESLint setup for Expo projects (flat config).
const { defineConfig } = require('eslint/config');
const expo = require('eslint-config-expo/flat');

module.exports = defineConfig([
  expo,
  {
    // supabase/functions runs on the server (Deno), with its own rules for imports.
    ignores: ['dist/*', 'node_modules/*', '.expo/*', 'supabase/functions/*'],
  },
]);
