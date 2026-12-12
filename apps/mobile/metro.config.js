// Expo configures Metro for monorepos automatically (SDK 52+).
// The only addition: resolve workspace packages (@isorail/*) to their TypeScript
// source, so the app never needs them built first.
const { getDefaultConfig } = require('expo/metro-config');

const config = getDefaultConfig(__dirname);

config.resolver.unstable_conditionNames = [
  '@isorail/source',
  ...(config.resolver.unstable_conditionNames ?? []),
];

module.exports = config;
