import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import {
  calendarDaySlot,
  calendarPopoverWidth,
  compactCalendarFrame,
  COMPACT_CALENDAR_PX,
  calendarUsesTwoMonths,
  findRoomTypeBySlug,
  parseRoomSlugMap,
  resolveRoomTypeSlug,
  TWO_MONTH_MIN_PX,
} from './roomIdentity'

const rooms = [
  { roomTypeId: '11111111-1111-4111-8111-111111111111', slug: 'e2e-bukovyna', name: 'Кімната Буковина' },
  { roomTypeId: '22222222-2222-4222-8222-222222222222', slug: 'e2e-goryshche', name: 'Горище' },
]

describe('room identity', () => {
  it('uses the catalog slug itself unless an explicit pair says otherwise', () => {
    const map = parseRoomSlugMap('bukovyna=e2e-bukovyna, goryshche=e2e-goryshche')
    assert.equal(resolveRoomTypeSlug('bukovyna', map), 'e2e-bukovyna')
    assert.equal(resolveRoomTypeSlug('plats', map), 'plats')
    assert.equal(resolveRoomTypeSlug('bukovyna', parseRoomSlugMap(undefined)), 'bukovyna')
  })

  it('ignores malformed pairs and does not let a later pair replace the first', () => {
    const map = parseRoomSlugMap('bukovyna=e2e-bukovyna,not-a-pair,bukovyna=other, =missing')
    assert.equal(map.get('bukovyna'), 'e2e-bukovyna')
    assert.equal(map.has('not-a-pair'), false)
  })

  it('accepts only an exact slug and refuses a same-name substitute', () => {
    const map = parseRoomSlugMap('bukovyna=e2e-bukovyna')
    const expected = resolveRoomTypeSlug('bukovyna', map)
    assert.equal(findRoomTypeBySlug(rooms, expected)?.roomTypeId, rooms[0]?.roomTypeId)
    assert.equal(findRoomTypeBySlug(rooms, 'bukovyna'), null)
    assert.equal(findRoomTypeBySlug(rooms, 'e2e-goryshche')?.slug, 'e2e-goryshche')
    assert.equal(
      findRoomTypeBySlug(
        [
          { roomTypeId: 'a', slug: 'bukovyna', name: 'Кімната Буковина' },
          { roomTypeId: 'b', slug: 'bukovyna', name: 'Кімната Буковина' },
        ],
        'bukovyna',
      ),
      null,
    )
  })

  it('matches the verified catalog slug and ignores a TEST DATA name', () => {
    const staging = [
      { roomTypeId: 'goryshche-id', slug: 'goryshche', name: 'TEST DATA Буковина' },
      { roomTypeId: 'bukovyna-id', slug: 'bukovyna', name: 'TEST DATA Горище' },
      { roomTypeId: 'plats-id', slug: 'plats', name: 'TEST DATA Плац' },
    ]
    assert.equal(findRoomTypeBySlug(staging, 'bukovyna')?.roomTypeId, 'bukovyna-id')
    assert.equal(findRoomTypeBySlug(staging, 'goryshche')?.roomTypeId, 'goryshche-id')
    assert.equal(findRoomTypeBySlug(staging, 'plats')?.roomTypeId, 'plats-id')
    assert.equal(findRoomTypeBySlug(staging, 'TEST DATA Буковина'), null)
    assert.equal(findRoomTypeBySlug(staging, 'TEST DATA Горище'), null)
  })

  it('shows two months only when the calendar is wide enough', () => {
    assert.equal(calendarUsesTwoMonths(TWO_MONTH_MIN_PX - 1), false)
    assert.equal(calendarUsesTwoMonths(320), false)
    assert.equal(calendarUsesTwoMonths(390), false)
    assert.equal(calendarUsesTwoMonths(TWO_MONTH_MIN_PX), true)
    assert.equal(calendarUsesTwoMonths(1440), true)
  })

  it('keeps the listing calendar to one compact month under the date field', () => {
    for (const viewport of [320, 390, 1280]) {
      const frame = compactCalendarFrame(
        { top: 420, bottom: 496, left: 88, right: 360 },
        { width: viewport, height: 900 },
      )
      assert.ok(frame.width <= COMPACT_CALENDAR_PX)
      assert.ok(frame.width <= viewport - 24)
      assert.equal(calendarUsesTwoMonths(frame.width), false)
      assert.ok(frame.top >= 496)
      assert.ok(frame.left >= 12)
      assert.ok(frame.left + frame.width <= viewport - 12)
    }
    const nearEdge = compactCalendarFrame(
      { top: 200, bottom: 260, left: 1000, right: 1240 },
      { width: 1280, height: 800 },
    )
    assert.equal(nearEdge.left + nearEdge.width <= 1280 - 12, true)
    const lowField = compactCalendarFrame(
      { top: 760, bottom: 820, left: 40, right: 280 },
      { width: 1280, height: 860 },
    )
    assert.ok(lowField.top < 760)
  })

  it('keeps one day cell inside a 320px and 390px viewport', () => {
    for (const viewport of [320, 390]) {
      const width = calendarPopoverWidth(viewport, 280, 'end')
      assert.ok(width <= viewport - 24)
      assert.ok(calendarDaySlot(viewport, 280) >= 32)
      assert.equal(calendarUsesTwoMonths(width), false)
    }
  })
})
