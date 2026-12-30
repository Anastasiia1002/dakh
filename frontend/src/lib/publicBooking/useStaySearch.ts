import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { publicBookingClient } from './client'
import { CATALOG_MAP_MISSING_COPY } from '../catalog/categories'
import { isBookingEnabled, isPublicApiConfigured } from './config'
import { errorCopy, isAbortError, isPublicApiError, retryAfterSeconds, stayRejection, STAY_RANGE_COPY, type StayRejectionKind } from './errors'
import {
  availabilityMatchesSearch,
  availabilitySearchStatus,
  CAPACITY_BLOCK_COPY,
  findRatePlan,
  MISSING_PUBLIC_PRICE_COPY,
  availabilityQueryFromParty,
  guestCountOf,
  offerableRatePlans,
  publicQuoteBody,
  quoteMatchesSearch,
  quoteRequestKey,
  roomAcceptsAdults,
  shouldApplyResponse,
  shouldRequestQuote,
  stayIsSearchable,
} from './stay'
import { serviceSelectionKey } from './publicServices'
import type {
  PublicAvailabilityResponse,
  PublicAvailabilityRoomType,
  PublicQuoteResponse,
  PublicServiceSelection,
} from './types'

const EMPTY_SERVICE_LINES: readonly PublicServiceSelection[] = []

type Status = 'idle' | 'loading' | 'ready' | 'empty' | 'error'

export type StayRejectionEvent = {
  id: number
  kind: StayRejectionKind
  message: string
  checkIn: string
  checkOut: string
  guestCount: number
}

export function useStaySearch(
  checkIn: string,
  checkOut: string,
  adults: number,
  children: number,
  roomTypeId: string,
  ratePlanId: string,
  hotelSlug?: string,
  kind?: 'ROOM' | 'COTTAGE',
  quoteBlocked = false,
  serviceLines: readonly PublicServiceSelection[] = EMPTY_SERVICE_LINES,
) {
  const guestCount = guestCountOf(adults, children)
  const configured = isPublicApiConfigured()
  const bookingEnabled = isBookingEnabled()
  const searchable = stayIsSearchable(checkIn, checkOut, guestCount)
  const requestedHotel = hotelSlug?.trim() ?? ''
  const hotelMissing = searchable && configured && !requestedHotel
  const availabilityKey =
    searchable && configured && requestedHotel
      ? `${requestedHotel}|${checkIn}|${checkOut}|${guestCount}|${adults}|${children}|${kind ?? ''}`
      : ''

  const latestAvailabilityKey = useRef(availabilityKey)
  const latestQuoteKey = useRef('')

  const [availability, setAvailability] = useState<PublicAvailabilityResponse | null>(null)
  const [availabilityReadyKey, setAvailabilityReadyKey] = useState('')
  const [availabilityError, setAvailabilityError] = useState('')

  const [quote, setQuote] = useState<PublicQuoteResponse | null>(null)
  const [quoteReadyKey, setQuoteReadyKey] = useState('')
  const [quoteError, setQuoteError] = useState('')
  const [stayRejectionState, setStayRejectionState] = useState<StayRejectionEvent | null>(null)
  const rejectionSerial = useRef(0)
  const rejectedQuoteKeys = useRef(new Set<string>())

  const servicesKey = serviceSelectionKey(serviceLines)
  const search = { checkIn, checkOut, guestCount, adults, children, roomTypeId, ratePlanId, servicesKey }

  const currentAvailability =
    availabilityReadyKey === availabilityKey && availability && availabilityMatchesSearch(availability, search)
      ? availability
      : null

  const listedRoom: PublicAvailabilityRoomType | undefined = currentAvailability?.roomTypes.find(
    (room) => room.roomTypeId === roomTypeId,
  )
  const capacityBlocked = Boolean(listedRoom && !roomAcceptsAdults(listedRoom, adults))
  // Keep the same room object while availability is unchanged. A new object each
  // render restarts the quote request and the API rate limit blocks booking.
  const selectedRoom = useMemo<PublicAvailabilityRoomType | undefined>(() => {
    if (!listedRoom) return undefined
    return { ...listedRoom, ratePlans: capacityBlocked ? [] : offerableRatePlans(listedRoom.ratePlans) }
  }, [capacityBlocked, listedRoom])
  const selectedPlan = findRatePlan(selectedRoom, ratePlanId)
  const quoteKey =
    !quoteBlocked && searchable && configured && selectedPlan
      ? quoteRequestKey({
          hotel: requestedHotel,
          checkIn,
          checkOut,
          adults,
          children,
          roomTypeId,
          ratePlanId: selectedPlan.ratePlanId,
          kind,
          servicesKey,
        })
      : ''

  const quoteRequest = useRef({
    checkIn,
    checkOut,
    adults,
    children,
    guestCount,
    roomTypeId,
    requestedHotel,
    servicesKey,
    serviceLines,
    ratePlanId: selectedPlan?.ratePlanId ?? '',
  })

  useLayoutEffect(() => {
    latestAvailabilityKey.current = availabilityKey
    latestQuoteKey.current = quoteKey
    quoteRequest.current = {
      checkIn,
      checkOut,
      adults,
      children,
      guestCount,
      roomTypeId,
      requestedHotel,
      servicesKey,
      serviceLines,
      ratePlanId: selectedPlan?.ratePlanId ?? '',
    }
  }, [adults, availabilityKey, checkIn, checkOut, children, guestCount, quoteKey, requestedHotel, roomTypeId, selectedPlan, serviceLines, servicesKey])

  useEffect(() => {
    if (!availabilityKey) return

    const requestedKey = availabilityKey
    const availabilityQuery = availabilityQueryFromParty({ checkIn, checkOut, adults, children, kind })
    if (!availabilityQuery) return
    const controller = new AbortController()
    let retryTimer = 0
    let attempts = 0

    const failAvailability = (error: unknown) => {
      const rejection = stayRejection(error)
      setAvailability(null)
      setAvailabilityError(rejection?.message ?? errorCopy(error))
      setAvailabilityReadyKey(requestedKey)
      if (rejection && rejection.kind !== 'guests') {
        rejectionSerial.current += 1
        setStayRejectionState({
          id: rejectionSerial.current,
          kind: rejection.kind,
          message: rejection.message,
          checkIn,
          checkOut,
          guestCount,
        })
      }
    }

    const loadAvailability = () => {
      attempts += 1
      publicBookingClient
        .availability(availabilityQuery, { signal: controller.signal }, requestedHotel)
        .then((response) => {
          if (!shouldApplyResponse(requestedKey, latestAvailabilityKey.current)) return
          setAvailability(response)
          setAvailabilityError('')
          setAvailabilityReadyKey(requestedKey)
        })
        .catch((error: unknown) => {
          if (isAbortError(error) || !shouldApplyResponse(requestedKey, latestAvailabilityKey.current)) return
          const wait = retryAfterSeconds(error)
          if (isPublicApiError(error) && error.error === 'RATE_LIMITED' && wait != null && attempts < 3) {
            retryTimer = window.setTimeout(loadAvailability, Math.max(1, wait) * 1000)
            return
          }
          failAvailability(error)
        })
    }

    loadAvailability()

    return () => {
      window.clearTimeout(retryTimer)
      controller.abort()
    }
  }, [adults, availabilityKey, checkIn, checkOut, children, guestCount, kind, requestedHotel])

  useEffect(() => {
    // Quote key already includes dates, guests, room, plan and extras.
    // Depending on plan or service object identity aborted every new render,
    // so the price never settled and «Забронювати» did nothing.
    if (!shouldRequestQuote(bookingEnabled, quoteKey)) return
    const input = quoteRequest.current
    if (!input.ratePlanId) return

    const requestedKey = quoteKey
    if (rejectedQuoteKeys.current.has(requestedKey)) {
      setQuote(null)
      setQuoteError(STAY_RANGE_COPY)
      setQuoteReadyKey(requestedKey)
      return
    }
    const body = publicQuoteBody({
      checkIn: input.checkIn,
      checkOut: input.checkOut,
      adults: input.adults,
      children: input.children,
      roomTypeId: input.roomTypeId,
      ratePlanId: input.ratePlanId,
      services: input.serviceLines,
    })
    if (!body) return
    const controller = new AbortController()
    let retryTimer = 0
    let attempts = 0

    const failQuote = (error: unknown) => {
      const rejection = stayRejection(error)
      setQuote(null)
      setQuoteError(rejection?.message ?? errorCopy(error))
      setQuoteReadyKey(requestedKey)
      if (!rejection) return
      // A closed booking window can open later the same day. Remember only
      // stay-length failures so a refreshed eligible date can be quoted again.
      if (rejection.kind === 'range') rejectedQuoteKeys.current.add(requestedKey)
      rejectionSerial.current += 1
      setStayRejectionState({
        id: rejectionSerial.current,
        kind: rejection.kind,
        message: rejection.message,
        checkIn: input.checkIn,
        checkOut: input.checkOut,
        guestCount: input.guestCount,
      })
    }

    const requestQuote = () => {
      attempts += 1
      publicBookingClient
        .quote(body, { signal: controller.signal }, input.requestedHotel)
        .then((response) => {
          if (!shouldApplyResponse(requestedKey, latestQuoteKey.current)) return
          if (
            !quoteMatchesSearch(response, {
              checkIn: input.checkIn,
              checkOut: input.checkOut,
              guestCount: input.guestCount,
              adults: input.adults,
              children: input.children,
              roomTypeId: input.roomTypeId,
              ratePlanId: input.ratePlanId,
              servicesKey: input.servicesKey,
            })
          ) {
            setQuote(null)
            setQuoteError(
              serviceSelectionKey(response.services) === input.servicesKey
                ? 'Сервер повернув інший склад гостей. Спробуйте ще раз.'
                : 'Сервер повернув інший набір послуг. Спробуйте ще раз.',
            )
            setQuoteReadyKey(requestedKey)
            return
          }
          setQuote(response)
          setQuoteError('')
          setQuoteReadyKey(requestedKey)
        })
        .catch((error: unknown) => {
          if (isAbortError(error) || !shouldApplyResponse(requestedKey, latestQuoteKey.current)) return
          const wait = retryAfterSeconds(error)
          if (isPublicApiError(error) && error.error === 'RATE_LIMITED' && wait != null && attempts < 4) {
            retryTimer = window.setTimeout(requestQuote, (wait + 1) * 1000)
            return
          }
          failQuote(error)
        })
    }

    requestQuote()

    return () => {
      window.clearTimeout(retryTimer)
      controller.abort()
    }
  }, [bookingEnabled, quoteKey])

  const currentQuote =
    quoteReadyKey === quoteKey && quote && quoteMatchesSearch(quote, search) ? quote : null

  const availabilityStatus: Status = availabilitySearchStatus({
    searchable,
    configured,
    settled: hotelMissing || availabilityReadyKey === availabilityKey,
    error: hotelMissing ? CATALOG_MAP_MISSING_COPY : availabilityError,
    roomCount: currentAvailability?.roomTypes.length ?? 0,
  })

  const quoteStatus: Status = !bookingEnabled || !searchable || !roomTypeId || quoteBlocked
    ? 'idle'
    : !configured
      ? 'error'
      : !selectedRoom
        ? 'idle'
        : selectedRoom.ratePlans.length === 0
          ? 'error'
          : !selectedPlan
            ? 'idle'
            : quoteReadyKey !== quoteKey
              ? 'loading'
              : quoteError
                ? 'error'
                : currentQuote
                  ? 'ready'
                  : 'idle'

  const nightPrices = useMemo(() => {
    const prices: Record<string, string> = {}
    if (!currentQuote) return prices
    for (const night of currentQuote.nights) {
      prices[night.date] = night.price
    }
    return prices
  }, [currentQuote])

  return {
    configured,
    searchable,
    availability: currentAvailability,
    availabilityStatus,
    availabilityError: configured ? availabilityError : errorCopy(new Error('PUBLIC_API_NOT_CONFIGURED')),
    selectedRoom,
    selectedPlan,
    quote: currentQuote,
    quoteStatus,
    stayRejection: stayRejectionState,
    quoteError: capacityBlocked
      ? CAPACITY_BLOCK_COPY
      : listedRoom && selectedRoom && selectedRoom.ratePlans.length === 0
        ? MISSING_PUBLIC_PRICE_COPY
        : quoteError,
    nightPrices,
  }
}
