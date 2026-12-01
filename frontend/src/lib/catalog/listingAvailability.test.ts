import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { MemoryRouter } from 'react-router-dom'
import { RoomCard } from '../../components/RoomCard'
import {
  accommodationsForAvailability,
  eligibleRoomTypeIds,
  LISTING_CHECK_OUT_COPY,
  LISTING_EMPTY_COPY,
  listingAvailabilityKey,
  listingAvailabilityQuery,
  listingDateNotice,
  listingStayGate,
} from './listingAvailability'
import { CHECK_IN_FIRST_COPY } from '../publicBooking/fieldDates'
import type { PublicAccommodation } from '../publicBooking/types'
import type { StayUrlState } from '../publicBooking/stayUrl'

const UNIT_141 = '246c9967-56c0-4810-857b-a7836de47d58'
const UNIT_142 = 'd9db2cca-ae47-4fad-bc2f-7daa979c14be'
const UNIT_143 = '1ba586bc-b7ce-4f7e-8d3e-a8b02a843cc7'

const stay: StayUrlState = { from: '2026-12-04', to: '2026-12-07', adults: 2, children: 0 }

function unit(id: string, slug: string, name: string): PublicAccommodation {
  return {
    id,
    slug,
    name,
    kind: 'ROOM',
    description: '',
    maxGuests: 2,
    images: [],
    cover: null,
    hotelSlug: 'dakh',
  }
}

const catalog = [
  unit(UNIT_141, 'dakh-room-14-1', 'Номер №14/1'),
  unit(UNIT_142, 'dakh-room-14-2', 'Номер №14/2'),
  unit(UNIT_143, 'dakh-room-14-3', 'Номер №14/3'),
]

describe('listing availability', () => {
  it('requests dates and the guest split only for a searchable stay', () => {
    assert.equal(listingStayGate({ from: '', to: '', adults: 2, children: 0 }), 'catalog')
    assert.equal(listingStayGate({ from: '2026-12-04', to: '', adults: 2, children: 0 }), 'need-dates')
    assert.equal(listingDateNotice({ from: '', to: '2026-12-07', adults: 2, children: 0 }), CHECK_IN_FIRST_COPY)
    assert.equal(listingDateNotice({ from: '2026-12-04', to: '', adults: 2, children: 0 }), LISTING_CHECK_OUT_COPY)
    assert.equal(listingAvailabilityKey({ hotelSlug: 'dakh', kind: 'ROOM', stay: { from: '', to: '', adults: 2, children: 0 } }), '')
    assert.deepEqual(
      listingAvailabilityQuery({ checkIn: stay.from, checkOut: stay.to, adults: 2, children: 1, kind: 'ROOM' }),
      { checkIn: '2026-12-04', checkOut: '2026-12-07', guestCount: 3, adults: 2, children: 1, kind: 'ROOM' },
    )
    const adults = listingAvailabilityKey({ hotelSlug: 'dakh', kind: 'ROOM', stay })
    const children = listingAvailabilityKey({
      hotelSlug: 'dakh',
      kind: 'ROOM',
      stay: { ...stay, children: 1 },
    })
    const houses = listingAvailabilityKey({ hotelSlug: 'dakh', kind: 'COTTAGE', stay })
    assert.notEqual(adults, children)
    assert.notEqual(adults, houses)
    assert.match(adults, /dakh\|ROOM\|2026-12-04\|2026-12-07\|2\|0\|2/)
  })

  it('excludes unit 14/3 when only the other physical units are eligible', () => {
    const overlap = eligibleRoomTypeIds([
      { roomTypeId: UNIT_142, availableCount: 1 },
      { roomTypeId: UNIT_141, availableCount: 1 },
    ])
    const shown = accommodationsForAvailability(catalog, overlap)
    assert.deepEqual(shown.map((item) => item.id), [UNIT_141, UNIT_142])
    assert.equal(shown.some((item) => item.id === UNIT_143), false)

    const sharedTypeCount = eligibleRoomTypeIds([{ roomTypeId: UNIT_141, availableCount: 5 }])
    assert.deepEqual(accommodationsForAvailability(catalog, sharedTypeCount).map((item) => item.id), [UNIT_141])

    const zero = eligibleRoomTypeIds([
      { roomTypeId: UNIT_143, availableCount: 0 },
      { roomTypeId: UNIT_142, availableCount: 1 },
    ])
    assert.equal(zero.has(UNIT_143), false)
    assert.deepEqual(accommodationsForAvailability(catalog, new Set()), [])
  })

  it('keeps a unit whose stay ends on December 5 or starts on December 6', () => {
    const adjacent = eligibleRoomTypeIds([
      { roomTypeId: UNIT_143, availableCount: 1 },
      { roomTypeId: UNIT_142, availableCount: 1 },
      { roomTypeId: UNIT_141, availableCount: 1 },
    ])
    assert.equal(adjacent.has(UNIT_143), true)
    const ending = { ...stay, to: '2026-12-05' }
    const starting = { from: '2026-12-06', to: '2026-12-07', adults: 2, children: 0 }
    assert.equal(listingStayGate(ending), 'search')
    assert.equal(listingStayGate(starting), 'search')
    assert.notEqual(
      listingAvailabilityKey({ hotelSlug: 'dakh', kind: 'ROOM', stay: ending }),
      listingAvailabilityKey({ hotelSlug: 'dakh', kind: 'ROOM', stay }),
    )
  })

  it('renders only the eligible cards and keeps the selected stay on the link', () => {
    const shown = accommodationsForAvailability(
      catalog,
      eligibleRoomTypeIds([
        { roomTypeId: UNIT_141, availableCount: 1 },
        { roomTypeId: UNIT_142, availableCount: 1 },
      ]),
    )
    const html = renderToStaticMarkup(
      createElement(
        MemoryRouter,
        null,
        ...shown.map((item) => createElement(RoomCard, { accommodation: item, stay })),
      ),
    )
    assert.match(html, /№14\/1/)
    assert.match(html, /№14\/2/)
    assert.doesNotMatch(html, /№14\/3/)
    assert.match(html, /from=2026-12-04/)
    assert.match(html, /to=2026-12-07/)
    assert.equal(LISTING_EMPTY_COPY, 'На обрані дати вільних помешкань немає')
  })
})
