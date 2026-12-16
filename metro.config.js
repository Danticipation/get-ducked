const path = require('path');
const { getDefaultConfig } = require('expo/metro-config');

const config = getDefaultConfig(__dirname);

// Bundle audio assets alongside images/fonts.
config.resolver.assetExts = Array.from(new Set([
  ...(config.resolver.assetExts || []),
  'wav',
  'mp3',
  'm2a',
  'aac',
  'ogg',
]));

const WEB_ASSET_REGISTRY_SHIMS = new Set([
  'react-native-web/dist/exports/AssetRegistry',
  '@react-native/assets-registry/registry',
]);

// Shim missing web AssetRegistry modules without altering native Android/iOS builds.
const originalResolveRequest = config.resolver.resolveRequest;
config.resolver.resolveRequest = (context, moduleName, platform) => {
  if (platform === 'web' && WEB_ASSET_REGISTRY_SHIMS.has(moduleName)) {
    return {
      filePath: path.resolve(__dirname, 'src/utils/assetRegistryWebShim.js'),
      type: 'sourceFile',
    };
  }
  if (originalResolveRequest) {
    return originalResolveRequest(context, moduleName, platform);
  }
  return context.resolveRequest(context, moduleName, platform);
};

module.exports = config;