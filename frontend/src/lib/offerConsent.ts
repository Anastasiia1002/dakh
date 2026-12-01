export type OfferAcceptance = {
  attemptId: string
  offerVersion: string
  accepted: true
}

export function acceptanceForAttempt(
  stored: OfferAcceptance | null | undefined,
  attemptId: string,
  offerVersion: string,
) {
  if (!stored?.accepted) return false
  if (!attemptId || !offerVersion) return false
  return stored.attemptId === attemptId && stored.offerVersion === offerVersion
}

export function storedOfferAcceptance(input: {
  required: boolean
  accepted: boolean
  attemptId: string
  offerVersion: string
}): OfferAcceptance | null {
  if (!input.required || !input.accepted) return null
  if (!input.attemptId || !input.offerVersion.trim()) return null
  return { attemptId: input.attemptId, offerVersion: input.offerVersion.trim(), accepted: true }
}

/** Blocks the request that creates a booking. Unpublished offers never block. */
export function offerBlocksConfirmation(required: boolean, accepted: boolean) {
  return required && !accepted
}
