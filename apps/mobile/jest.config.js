const expoPreset = require('jest-expo/jest-preset');

// jest-expo transforms React Native and Expo packages; add the ESM-only ones this app uses
// (Nitro's runtime behind MMKV, the Software Mansion libraries, and the Redux packages, whose react-native builds are ESM).
const transformedPackages = ['nitro-core', 'react-native-nitro-modules', 'react-native-mmkv', '@swmansion', 'react-native-pulsar', 'immer', 'react-redux', '@reduxjs', 'redux', 'reselect'];

/** @type {import('jest').Config} */
module.exports = {
  preset: 'jest-expo',
  transformIgnorePatterns: expoPreset.transformIgnorePatterns.map((pattern) =>
    pattern.startsWith('/node_modules/(?!(') ? pattern.replace('(?!(', `(?!(${transformedPackages.join('|')}|`) : pattern,
  ),
  setupFilesAfterEnv: ['<rootDir>/test/setup.ts'],
  moduleNameMapper: {
    // Web-only stylesheets (src/global.css) mean nothing in Jest.
    '\\.css$': '<rootDir>/test/mocks/style.js',
  },
  testEnvironmentOptions: {
    // Resolve workspace packages (@isorail/*) to their TypeScript source, as Metro does.
    customExportConditions: ['@isorail/source', 'react-native'],
  },
  testMatch: ['**/__tests__/**/*.test.ts?(x)', '<rootDir>/test/**/*.test.ts?(x)'],
  testPathIgnorePatterns: ['/node_modules/', '/android/', '/ios/', '/dist/'],
  collectCoverageFrom: ['src/**/*.{ts,tsx}', '!src/**/*.d.ts', '!src/app/**'],
  clearMocks: true,
};
