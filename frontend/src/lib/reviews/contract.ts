/** Public review contract from dakh-backend. The invitation URL stays `/review/{token}`. */

export const HOTEL_CRITERIA = [
  'BOOKING_PROCESS',
  'COMMUNICATION',
  'LOCATION',
  'COMFORT',
  'VALUE_FOR_MONEY',
  'CLEANLINESS',
] as const

export const RESTAURANT_CRITERIA = ['SERVICE', 'FOOD_QUALITY'] as const

export const CRITERION_LABEL: Record<string, string> = {
  BOOKING_PROCESS: 'Процес бронювання',
  COMMUNICATION: 'Комунікація',
  LOCATION: 'Розташування',
  COMFORT: 'Рівень комфорту',
  VALUE_FOR_MONEY: 'Співвідношення ціна/якість',
  CLEANLINESS: 'Чистота',
  SERVICE: 'Сервіс',
  FOOD_QUALITY: 'Якість страв',
}

export const INVITATION_STATES = ['OPEN', 'COMPLETED', 'EXPIRED', 'REVOKED', 'CANCELLED'] as const

export type InvitationState = (typeof INVITATION_STATES)[number]
export type ReviewType = 'HOTEL' | 'RESTAURANT'

export type Questionnaire = {
  reviewType: ReviewType
  scaleMin: number
  scaleMax: number
  criteria: string[]
}

export type InvitationView = {
  state: InvitationState
  completed: boolean
  reviewType: ReviewType
  contextKind: 'stay' | 'restaurant-visit'
  questionnaire: Questionnaire | null
}

export type RatingInput = { criterion: string; value: number }

export type PublishedReview = {
  id: string
  reviewType: ReviewType
  body: string | null
  authorLabel: string | null
  scaleMin: number
  scaleMax: number
  overallRating: string | null
  replyText: string | null
  publishedOn: string
}

export type ReviewSummary = {
  hotel: { count: number; scaleMin: number; scaleMax: number }
  restaurant: { count: number; scales: string[] }
}

export class ReviewApiError extends Error {
  readonly status: number
  readonly code: string

  constructor(status: number, code: string) {
    super(code)
    this.name = 'ReviewApiError'
    this.status = status
    this.code = code
  }
}

const TOKEN_PATTERN = /^[A-Za-z0-9_-]{43}$/

export function isInvitationToken(value: string) {
  return TOKEN_PATTERN.test(value)
}

export function criterionLabel(criterion: string) {
  return CRITERION_LABEL[criterion] ?? criterion
}

/** Reviews live beside `/api/public/v1`, not inside it. */
export function reviewsApiBaseFromPublicV1(publicV1: string | null): string | null {
  if (!publicV1) return null
  const trimmed = publicV1.replace(/\/+$/, '')
  if (!trimmed.endsWith('/api/public/v1')) return null
  return trimmed.slice(0, -'/v1'.length)
}

export function invitationRequestPath(token: string) {
  return `/reviews/invitations/${encodeURIComponent(token)}`
}

export function submitBody(ratings: readonly RatingInput[], comment: string) {
  const text = comment.trim()
  return text.length > 0 ? { ratings, comment: text } : { ratings }
}

export function missingCriteria(questionnaire: Questionnaire, selected: ReadonlyMap<string, number>) {
  return questionnaire.criteria.filter((criterion) => !selected.has(criterion))
}

export function ratingsInScale(questionnaire: Questionnaire, selected: ReadonlyMap<string, number>) {
  return questionnaire.criteria.every((criterion) => {
    const value = selected.get(criterion)
    return Number.isInteger(value) && value !== undefined && value >= questionnaire.scaleMin && value <= questionnaire.scaleMax
  })
}

export function parseInvitation(value: unknown): InvitationView {
  const record = objectOf(value)
  const state = record.state
  const reviewType = record.reviewType
  if (!isState(state) || !isReviewType(reviewType)) {
    throw new ReviewApiError(502, 'UNEXPECTED_RESPONSE')
  }
  const context = objectOf(record.context)
  const kind = context.kind === 'restaurant-visit' ? 'restaurant-visit' : context.kind === 'stay' ? 'stay' : null
  if (!kind) throw new ReviewApiError(502, 'UNEXPECTED_RESPONSE')
  return {
    state,
    completed: record.completed === true,
    reviewType,
    contextKind: kind,
    questionnaire: record.questionnaire == null ? null : parseQuestionnaire(record.questionnaire, reviewType),
  }
}

export function parsePublishedPage(value: unknown): PublishedReview[] {
  const record = objectOf(value)
  if (!Array.isArray(record.items)) throw new ReviewApiError(502, 'UNEXPECTED_RESPONSE')
  return record.items.map(parsePublishedReview)
}

export function parseSummary(value: unknown): ReviewSummary {
  const record = objectOf(value)
  const hotel = objectOf(record.hotel)
  const restaurant = objectOf(record.restaurant)
  const hotelCount = countOf(hotel.count)
  const restaurantCount = countOf(restaurant.count)
  if (hotelCount === null || restaurantCount === null) throw new ReviewApiError(502, 'UNEXPECTED_RESPONSE')
  return {
    hotel: {
      count: hotelCount,
      scaleMin: numberOf(hotel.scaleMin) ?? 1,
      scaleMax: numberOf(hotel.scaleMax) ?? 10,
    },
    restaurant: {
      count: restaurantCount,
      scales: Array.isArray(restaurant.scales) ? restaurant.scales.filter((item): item is string => typeof item === 'string') : [],
    },
  }
}

export function submissionFailure(status: number, code: string): 'already' | 'closed' | 'validation' | 'network' | 'invalid' {
  if (status === 409 || code === 'ALREADY_SUBMITTED') return 'already'
  if (status === 410 || code === 'INVITATION_CLOSED') return 'closed'
  if (status === 404 || code === 'INVITATION_NOT_FOUND') return 'invalid'
  if (status === 400) return 'validation'
  return 'network'
}

export function errorCode(value: unknown) {
  const record = value && typeof value === 'object' ? (value as { error?: unknown }) : {}
  return typeof record.error === 'string' ? record.error : 'UNEXPECTED_RESPONSE'
}

function parseQuestionnaire(value: unknown, reviewType: ReviewType): Questionnaire {
  const record = objectOf(value)
  const scaleMin = numberOf(record.scaleMin)
  const scaleMax = numberOf(record.scaleMax)
  if (scaleMin === null || scaleMax === null || scaleMin > scaleMax || !Array.isArray(record.criteria)) {
    throw new ReviewApiError(502, 'UNEXPECTED_RESPONSE')
  }
  const criteria = record.criteria.filter((item): item is string => typeof item === 'string' && item.length > 0)
  if (criteria.length !== record.criteria.length || new Set(criteria).size !== criteria.length) {
    throw new ReviewApiError(502, 'UNEXPECTED_RESPONSE')
  }
  return { reviewType, scaleMin, scaleMax, criteria }
}

function parsePublishedReview(value: unknown): PublishedReview {
  const record = objectOf(value)
  if (!isReviewType(record.reviewType) || typeof record.id !== 'string' || typeof record.publishedOn !== 'string') {
    throw new ReviewApiError(502, 'UNEXPECTED_RESPONSE')
  }
  return {
    id: record.id,
    reviewType: record.reviewType,
    body: typeof record.body === 'string' ? record.body : null,
    authorLabel: typeof record.authorLabel === 'string' ? record.authorLabel : null,
    scaleMin: numberOf(record.scaleMin) ?? 1,
    scaleMax: numberOf(record.scaleMax) ?? 10,
    overallRating: typeof record.overallRating === 'string' ? record.overallRating : null,
    replyText: typeof record.replyText === 'string' ? record.replyText : null,
    publishedOn: record.publishedOn,
  }
}

function objectOf(value: unknown): Record<string, unknown> {
  if (!value || typeof value !== 'object') throw new ReviewApiError(502, 'UNEXPECTED_RESPONSE')
  return value as Record<string, unknown>
}

function isState(value: unknown): value is InvitationState {
  return typeof value === 'string' && (INVITATION_STATES as readonly string[]).includes(value)
}

function isReviewType(value: unknown): value is ReviewType {
  return value === 'HOTEL' || value === 'RESTAURANT'
}

function numberOf(value: unknown) {
  return typeof value === 'number' && Number.isInteger(value) ? value : null
}

function countOf(value: unknown) {
  return typeof value === 'number' && Number.isInteger(value) && value >= 0 ? value : null
}
