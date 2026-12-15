import { resolvePublicApiBaseUrl } from '../publicBooking/config'
import {
  ReviewApiError,
  errorCode,
  invitationRequestPath,
  parseInvitation,
  parsePublishedPage,
  parseSummary,
  reviewsApiBaseFromPublicV1,
  type RatingInput,
  type InvitationView,
  type PublishedReview,
  type ReviewSummary,
  type ReviewType,
} from './contract'

export function reviewsApiBase() {
  return reviewsApiBaseFromPublicV1(resolvePublicApiBaseUrl())
}

async function readJson(response: Response) {
  const text = await response.text()
  if (!text) return null
  try {
    return JSON.parse(text) as unknown
  } catch {
    throw new ReviewApiError(response.status, 'UNEXPECTED_RESPONSE')
  }
}

async function request(path: string, init?: { method?: 'GET' | 'POST'; body?: unknown }): Promise<unknown> {
  const base = reviewsApiBase()
  if (!base) throw new ReviewApiError(0, 'API_UNAVAILABLE')
  let response: Response
  try {
    response = await fetch(`${base}${path}`, {
      method: init?.method ?? 'GET',
      cache: 'no-store',
      referrerPolicy: 'no-referrer',
      headers: init?.body ? { 'content-type': 'application/json' } : undefined,
      body: init?.body ? JSON.stringify(init.body) : undefined,
    })
  } catch {
    throw new ReviewApiError(0, 'NETWORK')
  }
  const payload = await readJson(response)
  if (!response.ok) throw new ReviewApiError(response.status, errorCode(payload))
  return payload
}

export async function loadInvitation(token: string): Promise<InvitationView> {
  return parseInvitation(await request(invitationRequestPath(token)))
}

export async function submitInvitation(token: string, ratings: readonly RatingInput[], comment: string) {
  const text = comment.trim()
  await request(`${invitationRequestPath(token)}/submit`, {
    method: 'POST',
    body: text.length > 0 ? { ratings, comment: text } : { ratings },
  })
}

export async function loadPublished(reviewType: ReviewType): Promise<PublishedReview[]> {
  const query = new URLSearchParams({ reviewType, page: '1', pageSize: '20' })
  return parsePublishedPage(await request(`/reviews?${query.toString()}`))
}

export async function loadSummary(): Promise<ReviewSummary> {
  return parseSummary(await request('/reviews/summary'))
}
