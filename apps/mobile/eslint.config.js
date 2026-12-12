// https://docs.expo.dev/guides/using-eslint/
const { defineConfig } = require('eslint/config');
const expoConfig = require('eslint-config-expo/flat');

/**
 * Libraries that only their wrapper may import. Everyone else goes through the
 * wrapper (see AGENTS.md → Stack rules).
 */
const wrapped = [
  { name: 'axios', allowedIn: ['src/service/api/**'], use: '`api` from src/service/api' },
  { name: 'react-native-mmkv', allowedIn: ['src/service/storage/**'], use: '`useDependencies().storage` or the persisters in src/service/storage' },
  { name: 'react-native-pulsar', allowedIn: ['src/service/haptics/**'], use: '`useHaptics()` from src/common/hooks' },
  {
    name: '@swmansion/react-native-bottom-sheet',
    allowedIn: ['src/common/components/BottomSheet/**', 'src/service/providers/**'],
    use: '`AppBottomSheet` + `useBottomSheet` from src/common/components',
  },
];

const restrictImports = (except) => [
  'error',
  {
    paths: wrapped
      .filter((lib) => lib !== except)
      .map((lib) => ({ name: lib.name, message: `Use ${lib.use} instead.` })),
  },
];

module.exports = defineConfig([
  expoConfig,
  {
    ignores: ['dist/*', 'android/*', 'ios/*', '.expo/*', 'coverage/*'],
  },
  {
    files: ['src/**/*.{ts,tsx}'],
    rules: {
      'no-restricted-imports': restrictImports(null),
      'no-console': 'error',
    },
  },
  ...wrapped.map((lib) => ({
    files: lib.allowedIn,
    rules: { 'no-restricted-imports': restrictImports(lib) },
  })),
  {
    files: ['**/__tests__/**', 'test/**'],
    languageOptions: { globals: { jest: 'readonly', describe: 'readonly', it: 'readonly', expect: 'readonly', beforeEach: 'readonly', afterEach: 'readonly', beforeAll: 'readonly', afterAll: 'readonly' } },
  },
]);
