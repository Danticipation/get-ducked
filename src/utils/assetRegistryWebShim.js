// Minimal web shim for AssetRegistry and @react-native/assets-registry/registry
const assets = [];

export function registerAsset(asset) {
  return assets.push(asset);
}

export function getAssetByID(assetId) {
  return assets[assetId - 1];
}

export const AssetRegistry = {
  registerAsset,
  getAssetByID,
};

export default AssetRegistry;