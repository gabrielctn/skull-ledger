/** The web app is not on a store, so there is nothing to rate. */
export async function canRequestStoreReview(): Promise<boolean> {
  return false;
}

export async function requestStoreReview(): Promise<void> {}
