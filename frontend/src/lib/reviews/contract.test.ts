import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { describe, it } from 'node:test'
import { seoForPath, sharePath, sitemapLocations } from '../seo'
import {
  HOTEL_CRITERIA,
  RESTAURANT_CRITERIA,
  missingCriteria,
  parseInvitation,
  parsePublishedPage,
  parseSummary,
  ratingsInScale,
  reviewsApiBaseFromPublicV1,
  submissionFailure,
  submitBody,
  type Questionnaire,
} from './contract'

const hotel: Questionnaire = {
  reviewType: 'HOTEL',
  scaleMin: 1,
  scaleMax: 10,
  criteria: [...HOTEL_CRITERIA],
}

const restaurant: Questionnaire = {
  reviewType: 'RESTAURANT',
  scaleMin: 1,
  scaleMax: 5,
  criteria: [...RESTAURANT_CRITERIA],
}

function invitation(state: string, questionnaire: Questionnaire | null) {
  return {
    state,
    completed: state === 'COMPLETED',
    reviewType: questionnaire?.reviewType ?? 'HOTEL',
    context: { kind: questionnaire?.reviewType === 'RESTAURANT' ? 'restaurant-visit' : 'stay' },
    questionnaire,
  }
}

describe('public review contract', () => {
  it('derives the review API from the existing public v1 base', () => {
    assert.equal(
      reviewsApiBaseFromPublicV1('https://dakh-backend.onrender.com/api/public/v1'),
      'https://dakh-backend.onrender.com/api/public',
    )
    assert.equal(reviewsApiBaseFromPublicV1('https://example.com/other'), null)
    assert.equal(reviewsApiBaseFromPublicV1(null), null)
  })

  it('reads hotel and restaurant questionnaires without mixing scales', () => {
    const stay = parseInvitation(invitation('OPEN', hotel))
    const visit = parseInvitation(invitation('OPEN', restaurant))
    assert.deepEqual(stay.questionnaire?.criteria, [...HOTEL_CRITERIA])
    assert.equal(stay.questionnaire?.scaleMax, 10)
    assert.deepEqual(visit.questionnaire?.criteria, [...RESTAURANT_CRITERIA])
    assert.equal(visit.questionnaire?.scaleMax, 5)
    assert.equal(parseInvitation(invitation('EXPIRED', null)).state, 'EXPIRED')
    assert.equal(parseInvitation(invitation('REVOKED', null)).state, 'REVOKED')
    assert.equal(parseInvitation(invitation('CANCELLED', null)).state, 'CANCELLED')
    assert.equal(parseInvitation(invitation('COMPLETED', hotel)).completed, true)
  })

  it('requires every rating and sends only ratings plus an optional comment', () => {
    const selected = new Map(hotel.criteria.map((criterion) => [criterion, 7]))
    assert.deepEqual(missingCriteria(hotel, selected), [])
    assert.equal(ratingsInScale(hotel, selected), true)
    selected.set('CLEANLINESS', 11)
    assert.equal(ratingsInScale(hotel, selected), false)
    selected.delete('CLEANLINESS')
    assert.deepEqual(missingCriteria(hotel, selected), ['CLEANLINESS'])
    const ratings = [{ criterion: 'SERVICE', value: 4 }, { criterion: 'FOOD_QUALITY', value: 5 }]
    assert.deepEqual(submitBody(ratings, '  '), { ratings })
    assert.deepEqual(submitBody(ratings, ' Смачно '), { ratings, comment: 'Смачно' })
    assert.equal('guestId' in submitBody(ratings, ''), false)
  })

  it('maps duplicate, closed, invalid, and network outcomes', () => {
    assert.equal(submissionFailure(409, 'ALREADY_SUBMITTED'), 'already')
    assert.equal(submissionFailure(410, 'INVITATION_CLOSED'), 'closed')
    assert.equal(submissionFailure(404, 'INVITATION_NOT_FOUND'), 'invalid')
    assert.equal(submissionFailure(400, 'INVALID_RATING'), 'validation')
    assert.equal(submissionFailure(400, 'INCOMPLETE_RATINGS'), 'validation')
    assert.equal(submissionFailure(0, 'NETWORK'), 'network')
  })

  it('uses the catalog summary and published fields only', () => {
    const summary = parseSummary({
      hotel: { count: 0, scaleMin: 1, scaleMax: 10, normalized: false },
      restaurant: { count: 2, scales: ['1-5', '0-5'], normalized: false },
    })
    assert.equal(summary.hotel.count, 0)
    assert.deepEqual(summary.restaurant.scales, ['1-5', '0-5'])
    const items = parsePublishedPage({
      items: [
        {
          id: '1',
          reviewType: 'RESTAURANT',
          body: 'Смачно',
          authorLabel: 'І. П.',
          scaleMin: 1,
          scaleMax: 5,
          overallRating: '4.5',
          replyText: 'Дякуємо',
          publishedOn: '2026-12-01',
        },
      ],
      pagination: { page: 1, pageSize: 20, total: 1 },
    })
    assert.equal(items[0]?.authorLabel, 'І. П.')
    assert.equal('email' in items[0]!, false)
  })

  it('keeps invitation pages out of search and canonical token URLs', () => {
    assert.equal(seoForPath('/review/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa').index, false)
    assert.equal(sharePath('/review/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa'), '/review')
    assert.deepEqual(sitemapLocations(['/', '/review/secret-token', '/rooms']), [
      'https://anastasiia1002.github.io/dakh/',
      'https://anastasiia1002.github.io/dakh/rooms',
    ])
  })

  it('does not persist the invitation token', () => {
    const page = readFileSync(new URL('../../pages/ReviewInvitationPage.tsx', import.meta.url), 'utf8')
    const client = readFileSync(new URL('./client.ts', import.meta.url), 'utf8')
    const source = `${page}\n${client}`
    assert.equal(source.includes('localStorage'), false)
    assert.equal(source.includes('sessionStorage'), false)
    assert.equal(source.includes('gtag'), false)
    assert.equal(source.includes('console.'), false)
  })
})
