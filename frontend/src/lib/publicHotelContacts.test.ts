import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import {
  APPROVED_CONTACT_FALLBACK,
  resolveHotelContacts,
  telHref,
} from './publicHotelContacts.ts'

describe('public hotel contacts', () => {
  it('builds tel links and omits missing optional channels from API data', () => {
    assert.equal(telHref('+38 (095) 818-00-01'), 'tel:+380958180001')
    const resolved = resolveHotelContacts({
      hotelSlug: 'dakh',
      name: 'DAKH',
      phone: '+38 (095) 818-00-01',
      phoneSecondary: null,
      email: 'hello@dakh.ua',
      address: 'вул. Солонецька, 2-И, с. Мигове',
      city: 'Мигове',
      country: 'Україна',
      checkInTime: '14:00',
      checkOutTime: '11:00',
      receptionHours: '08:00–22:00',
      instagramUrl: 'https://www.instagram.com/dakh.myhovo/',
      facebookUrl: null,
      telegramUrl: null,
      viberUrl: null,
      whatsappUrl: null,
    })
    assert.equal(resolved.source, 'api')
    assert.deepEqual(resolved.phones, ['+38 (095) 818-00-01'])
    assert.equal(resolved.facebookUrl, null)
    assert.equal(resolved.receptionHours, '08:00–22:00')
  })

  it('keeps the approved fallback when the API payload is missing', () => {
    assert.equal(resolveHotelContacts(null).source, 'fallback')
    assert.equal(APPROVED_CONTACT_FALLBACK.email, 'hello@dakh.ua')
  })
})
