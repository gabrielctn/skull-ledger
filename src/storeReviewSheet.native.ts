import { requireOptionalNativeModule } from "expo";

interface StoreReviewModule {
  isAvailableAsync(): Promise<boolean>;
  requestReview(): Promise<void>;
}

// Provided by expo-store-review. Its JS wrapper only adds a store-URL fallback
// and an expo-constants dependency this app does not otherwise declare.
const nativeModule =
  requireOptionalNativeModule<StoreReviewModule>("ExpoStoreReview");

/** False in TestFlight builds, where the sheet never submits anything. */
export async function canRequestStoreReview(): Promise<boolean> {
  try {
    return (await nativeModule?.isAvailableAsync()) ?? false;
  } catch {
    return false;
  }
}

/** Ask the store for its rating sheet; the system may decide not to show it. */
export async function requestStoreReview(): Promise<void> {
  try {
    await nativeModule?.requestReview();
  } catch (e) {
    console.warn("Failed to request a store review", e);
  }
}
