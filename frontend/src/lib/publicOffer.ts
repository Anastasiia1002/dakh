export const PUBLIC_OFFER_PATH = '/dogovir-publichnoi-oferty'
export const PUBLIC_OFFER_LABEL = 'Договір публічної оферти'
export const OFFER_CONSENT_LABEL =
  'Я ознайомився / ознайомилася з договором публічної оферти та погоджуюся з його умовами'
export const OFFER_CONSENT_MESSAGE =
  'Підтвердіть, що ви ознайомилися з договором публічної оферти та погоджуєтеся з його умовами.'

export type PublicOfferSection = {
  heading: string
  paragraphs: readonly string[]
}

export type PublicOfferDocument = {
  version: string
  sections: readonly PublicOfferSection[]
}

/**
 * Client-approved offer text. Leave this empty until that text is in the repository.
 * An empty document stays unpublished: no page, footer link, or booking checkbox.
 */
export const PUBLIC_OFFER_DOCUMENT: PublicOfferDocument = {
  version: '',
  sections: [],
}

export function publicOfferPublished(document: PublicOfferDocument = PUBLIC_OFFER_DOCUMENT) {
  const version = document.version.trim()
  if (!version) return false
  return document.sections.some((section) => section.paragraphs.some((paragraph) => paragraph.trim().length > 0))
}
