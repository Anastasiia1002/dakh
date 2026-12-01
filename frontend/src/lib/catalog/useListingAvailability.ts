import { useEffect, useRef, useState } from 'react'
import { apiHotelSlug, type AccommodationCategory } from './categories'
import {
  eligibleRoomTypeIds,
  listingAvailabilityKey,
  listingAvailabilityQuery,
  listingDateNotice,
  listingStayGate,
  type ListingGate,
} from './listingAvailability'
import { errorCopy, isAbortError } from '../publicBooking/errors'
import { publicBookingClient } from '../publicBooking/client'
import { shouldApplyResponse } from '../publicBooking/stay'
import type { StayUrlState } from '../publicBooking/stayUrl'
import type { PublicRoomKind } from '../publicBooking/types'

export type ListingAvailabilityState =
  | { phase: 'catalog' }
  | { phase: 'need-dates'; notice: string }
  | { phase: 'loading' }
  | { phase: 'error'; message: string; retry: () => void }
  | { phase: 'empty' }
  | { phase: 'ready'; ids: ReadonlySet<string> }

function kindFor(category: AccommodationCategory): PublicRoomKind {
  return category === 'houses' ? 'COTTAGE' : 'ROOM'
}

export function useListingAvailability(category: AccommodationCategory, stay: StayUrlState): ListingAvailabilityState {
  const hotelSlug = apiHotelSlug(category)
  const kind = kindFor(category)
  const gate: ListingGate = hotelSlug ? listingStayGate(stay) : 'catalog'
  const key = listingAvailabilityKey({ hotelSlug: hotelSlug ?? '', kind, stay })
  const [attempt, setAttempt] = useState(0)
  const requestId = key ? `${key}|${attempt}` : ''
  const latestRequest = useRef(requestId)
  latestRequest.current = requestId
  const [settledRequest, setSettledRequest] = useState('')
  const [eligibleIds, setEligibleIds] = useState<ReadonlySet<string>>(() => new Set())
  const [error, setError] = useState('')

  useEffect(() => {
    const query = listingAvailabilityQuery({
      checkIn: stay.from,
      checkOut: stay.to,
      adults: stay.adults,
      children: stay.children,
      kind,
    })
    if (!requestId || !hotelSlug || !query) return
    const requested = requestId
    const controller = new AbortController()
    publicBookingClient
      .availability(query, { signal: controller.signal }, hotelSlug)
      .then((response) => {
        if (!shouldApplyResponse(requested, latestRequest.current)) return
        if (response.checkIn !== stay.from || response.checkOut !== stay.to) {
          setEligibleIds(new Set())
          setError('Не вдалося зв’язатися з сервером бронювання.')
          setSettledRequest(requested)
          return
        }
        setEligibleIds(eligibleRoomTypeIds(response.roomTypes))
        setError('')
        setSettledRequest(requested)
      })
      .catch((caught: unknown) => {
        if (isAbortError(caught) || !shouldApplyResponse(requested, latestRequest.current)) return
        setEligibleIds(new Set())
        setError(errorCopy(caught))
        setSettledRequest(requested)
      })
    return () => controller.abort()
  }, [hotelSlug, kind, requestId, stay.adults, stay.children, stay.from, stay.to])

  if (gate === 'catalog') return { phase: 'catalog' }
  if (gate === 'need-dates') return { phase: 'need-dates', notice: listingDateNotice(stay) }
  if (settledRequest !== requestId) return { phase: 'loading' }
  if (error) {
    return {
      phase: 'error',
      message: error,
      retry: () => setAttempt((value) => value + 1),
    }
  }
  if (eligibleIds.size === 0) return { phase: 'empty' }
  return { phase: 'ready', ids: eligibleIds }
}
