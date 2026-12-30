import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { publicBookingClient } from './client'
import {
  calendarMatchesParty,
  capacityExplanation,
  indexCalendarDays,
  isCalendarResponse,
  type CalendarLoadStatus,
} from './calendar'
import { CATALOG_MAP_MISSING_COPY } from '../catalog/categories'
import { isPublicApiConfigured } from './config'
import { errorCopy, isAbortError, isPublicApiError, retryAfterSeconds } from './errors'
import { calendarQueryFromParty, guestComposition, shouldApplyResponse } from './stay'
import type { PublicCalendarDay, PublicCalendarRoomType } from './types'

const MAX_CALENDAR_RETRIES = 3

export function useAvailabilityCalendar(
  range: { from: string; to: string } | null,
  party: { adults: number; children: number },
  roomTypeId: string,
  hotelSlug?: string,
  reloadKey = 0,
) {
  const configured = isPublicApiConfigured()
  const requestedHotel = hotelSlug?.trim() ?? ''
  const from = range?.from ?? ''
  const to = range?.to ?? ''
  const hotelMissing = Boolean(from && to && configured && !requestedHotel)
  const split = useMemo(
    () => guestComposition(party.adults, party.children),
    [party.adults, party.children],
  )
  const requestKey =
    from && to && configured && requestedHotel && split
      ? `${requestedHotel}|${from}|${to}|${split.guestCount}|${split.adults}|${split.children}|${roomTypeId}|${reloadKey}`
      : ''
  const latestKey = useRef(requestKey)
  const [roomTypes, setRoomTypes] = useState<PublicCalendarRoomType[]>([])
  const [hotelToday, setHotelToday] = useState<string | null>(null)
  const [earliestCheckIn, setEarliestCheckIn] = useState<string | null | undefined>(undefined)
  const [readyKey, setReadyKey] = useState('')
  const [error, setError] = useState('')

  useLayoutEffect(() => {
    latestKey.current = requestKey
  }, [requestKey])

  useEffect(() => {
    if (!requestKey || !from || !to || !split) return
    const requestedKey = requestKey
    const query = calendarQueryFromParty({
      from,
      to,
      adults: split.adults,
      children: split.children,
      roomTypeId,
    })
    if (!query) return
    const controller = new AbortController()
    let retryTimer = 0
    let attempts = 0

    const fail = (reason: unknown) => {
      if (isAbortError(reason) || !shouldApplyResponse(requestedKey, latestKey.current)) return
      setRoomTypes([])
      setHotelToday(null)
      setEarliestCheckIn(undefined)
      setError(errorCopy(reason))
      setReadyKey(requestedKey)
    }

    const load = () => {
      attempts += 1
      publicBookingClient
        .calendar(query, { signal: controller.signal }, requestedHotel)
        .then((response) => {
          if (!shouldApplyResponse(requestedKey, latestKey.current)) return
          if (
            !isCalendarResponse(response) ||
            response.from !== from ||
            response.to !== to ||
            !calendarMatchesParty(response, split)
          ) {
            setRoomTypes([])
            setHotelToday(null)
            setEarliestCheckIn(undefined)
            setError('Не вдалося дізнатися наявність. Дати не показано як вільні.')
            setReadyKey(requestedKey)
            return
          }
          setRoomTypes(response.roomTypes)
          setHotelToday(response.hotelToday)
          setEarliestCheckIn(response.earliestCheckIn)
          setError('')
          setReadyKey(requestedKey)
        })
        .catch((reason: unknown) => {
          if (isAbortError(reason) || !shouldApplyResponse(requestedKey, latestKey.current)) return
          const wait = retryAfterSeconds(reason)
          if (isPublicApiError(reason) && reason.error === 'RATE_LIMITED' && wait != null && attempts < MAX_CALENDAR_RETRIES) {
            retryTimer = window.setTimeout(load, Math.max(1, wait) * 1000)
            return
          }
          fail(reason)
        })
    }

    load()
    return () => {
      window.clearTimeout(retryTimer)
      controller.abort()
    }
  }, [from, requestKey, requestedHotel, roomTypeId, split, to])

  const status: CalendarLoadStatus = hotelMissing
    ? 'error'
    : !requestKey
      ? 'loading'
      : readyKey !== requestKey
        ? 'loading'
        : error
          ? 'error'
          : 'ready'
  const visibleError = hotelMissing ? CATALOG_MAP_MISSING_COPY : error
  const days = useMemo<Record<string, PublicCalendarDay>>(
    () => (status === 'ready' ? indexCalendarDays(roomTypes, roomTypeId) : {}),
    [roomTypeId, roomTypes, status],
  )

  return {
    status,
    hotelToday: status === 'ready' ? hotelToday : null,
    earliestCheckIn: status === 'ready' ? earliestCheckIn : undefined,
    days,
    roomTypes: status === 'ready' ? roomTypes : [],
    error: status === 'error' ? visibleError : '',
    capacityNote: status === 'ready' ? capacityExplanation(roomTypes, roomTypeId) : '',
    readyKey,
  }
}
