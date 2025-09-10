const { getDefaultConfig } = require('expo/metro-config');

const config = getDefaultConfig(__dirname);

// Enhanced CDP package compatibility
config.resolver = {
  ...config.resolver,
  alias: {
    ...config.resolver.alias,
    // Crypto polyfills for CDP packages  
    'crypto': 'expo-crypto',
    'stream': 'readable-stream',
    'buffer': '@craftzdog/react-native-buffer',
    // Additional Node.js polyfills
    'util': 'util',
    'url': 'react-native-url-polyfill',
    'querystring': 'querystring-es3',
    // Fix @noble/hashes crypto.js import
    '@noble/hashes/crypto': '@noble/hashes/crypto.js',
  },
  resolverMainFields: ['react-native', 'browser', 'main'],
  platforms: ['ios', 'android', 'native', 'web'],
  
  // Enable package exports so Metro can resolve "exports" field used by @coinbase/cdp-hooks
  unstable_enableSymlinks: false,
  unstable_enablePackageExports: true,
  
  // Handle @noble/hashes module resolution
  unstable_conditionNames: ['react-native', 'browser', 'require'],
};

// Enhanced transformer configuration
config.transformer = {
  ...config.transformer,
  minifierPath: 'metro-minify-terser',
  getTransformOptions: async () => ({
    transform: {
      experimentalImportSupport: false,
      inlineRequires: true,
    },
  }),
};

// Additional CDP-specific configuration
config.watchFolders = [__dirname];

module.exports = config;
