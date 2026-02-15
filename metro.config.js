const { getDefaultConfig } = require('expo/metro-config');
const config = getDefaultConfig(__dirname);

// Enable package exports so ESM-only packages resolve correctly.
config.resolver.unstable_enablePackageExports = true;

// Use browser-compatible CJS on web to avoid import.meta errors,
// while keeping the default react-native resolution for native platforms.
config.resolver.unstable_conditionsByPlatform = {
  web: ['browser', 'require', 'react-native'],
  ios: ['react-native', 'require'],
  android: ['react-native', 'require'],
};

module.exports = config;
