import { CHECK_IN_FIRST_COPY } from '../publicBooking/fieldDates'
import { availabilityQueryFromParty, guestCountOf, stayIsSearchable, stayNights } from '../publicBooking/stay'
import type { StayUrlState } from '../publicBooking/stayUrl'
import { MAX_NIGHTS } from '../publicBooking/types'
import type { PublicAvailabilityQuery, PublicAvailabilityRoomType, PublicRoomKind } from '../publicBooking/types'

export const LISTING_EMPTY_COPY = 'На обрані дати вільних помешкань немає'
export const LISTING_CHECKING_COPY = 'Перевіряємо наявність на обрані дати…'
export const LISTING_CHECK_OUT_COPY = 'Оберіть дату виїзду.'

export type ListingGate = 'catalog' | 'need-dates' | 'search'

/**
 * No dates: the catalog may be shown.
 * A started but invalid stay explains what is missing and does not request availability.
 * A searchable stay is the only state that may hide cards.
 */
export function listingStayGate(stay: StayUrlState): ListingGate {
  if (!stay.from && !stay.to) return 'catalog'
  if (!stayIsSearchable(stay.from, stay.to, guestCountOf(stay.adults, stay.children))) return 'need-dates'
  return 'search'
}

export function listingDateNotice(stay: StayUrlState): string {
  if (!stay.from) return CHECK_IN_FIRST_COPY
  if (!stay.to) return LISTING_CHECK_OUT_COPY
  const nights = stayNights(stay.from, stay.to)
  if (nights < 1 || stay.to <= stay.from) return 'Виїзд має бути пізніше за заїзд.'
  if (nights > MAX_NIGHTS) return 'Перебування довше ніж 30 ночей обрати не можна.'
  return 'Оберіть дату заїзду і дату виїзду.'
}

export function listingAvailabilityQuery(input: {
  checkIn: string
  checkOut: string
  adults: number
  children: number
  kind: PublicRoomKind
}): PublicAvailabilityQuery | null {
  return availabilityQueryFromParty(input)
}

/** Cache identity. A change of hotel, kind, dates, or guest split is a different request. */
export function listingAvailabilityKey(input: {
  hotelSlug: string
  kind: PublicRoomKind
  stay: StayUrlState
}): string {
  if (listingStayGate(input.stay) !== 'search' || !input.hotelSlug) return ''
  const guests = guestCountOf(input.stay.adults, input.stay.children)
  return [
    input.hotelSlug,
    input.kind,
    input.stay.from,
    input.stay.to,
    input.stay.adults,
    input.stay.children,
    guests,
  ].join('|')
}

/**
 * Eligible listing ids are the room-type ids the server returned for this stay.
 * Catalog cards use that same id. Another unit's availableCount never adds a card.
 * A count of zero is not eligibility.
 */
export function eligibleRoomTypeIds(
  roomTypes: readonly Pick<PublicAvailabilityRoomType, 'roomTypeId' | 'availableCount'>[] | null | undefined,
): ReadonlySet<string> {
  const ids = new Set<string>()
  if (!roomTypes) return ids
  for (const room of roomTypes) {
    if (!room || typeof room.roomTypeId !== 'string' || room.roomTypeId.length === 0) continue
    if (!Number.isInteger(room.availableCount) || room.availableCount < 1) continue
    ids.add(room.roomTypeId)
  }
  return ids
}

export function accommodationsForAvailability<T extends { id: string }>(
  items: readonly T[],
  eligibleIds: ReadonlySet<string>,
): T[] {
  return items.filter((item) => eligibleIds.has(item.id))
}
