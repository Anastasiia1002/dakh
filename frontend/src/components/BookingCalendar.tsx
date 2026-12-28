import { useEffect, useLayoutEffect, useMemo, useRef, useState, type RefObject } from 'react'
import {
  canUseAsCheckIn,
  canUseAsCheckOut,
  guestCountOf,
} from '../lib/publicBooking'
import {
  canFinishCheckOut,
  canStartCheckIn,
  dayAriaLabel,
  dayStatusCopy,
  dayVisual,
  visibleCalendarRange,
  type CalendarLoadStatus,
  type DayVisual,
} from '../lib/publicBooking/calendar'
import { openFieldCalendar, selectFieldDate, type ActiveDateField } from '../lib/publicBooking/fieldDates'
import { calendarPopoverWidth, calendarUsesTwoMonths, compactCalendarFrame } from '../lib/publicBooking/roomIdentity'
import { siteCard, siteField, siteLabel } from '../lib/siteChrome'
import { guestPanelFrame } from '../lib/publicBooking/guestPanel'
import { MAX_GUESTS, type PublicCalendarDay } from '../lib/publicBooking/types'
import { adultCountLabel, childCountLabel, guestCountLabel } from '../lib/ukrainian'
import {
  addMonths,
  formatDate,
  formatDayMonth,
  formatMonthTitle,
  monthCells,
  todayIso,
  weekdayMon0,
  weekdaysMon,
} from '../lib/format'

type Panel = 'dates' | 'guests' | null

function wideCalendarFrame(
  rect: { top: number; bottom: number; left: number; right: number; width: number },
  vw: number,
  vh: number,
  align: 'start' | 'end',
) {
  const margin = 12
  const widthWanted = calendarPopoverWidth(vw, rect.width, align)
  let width = widthWanted
  let left = align === 'end' ? rect.right - width : rect.left
  if (left + width > vw - margin) left = vw - margin - width
  if (left < margin) left = margin
  width = Math.min(width, vw - margin - left)
  const ideal = Math.min(480, vh - margin * 2)
  const below = vh - rect.bottom - margin
  const above = rect.top - margin
  let top
  let maxHeight
  if (below >= Math.min(ideal, 480)) {
    maxHeight = Math.min(ideal, below)
    top = rect.bottom + margin
  } else if (above >= Math.min(ideal, 480)) {
    maxHeight = Math.min(ideal, above)
    top = Math.max(margin, rect.top - margin - maxHeight)
  } else {
    maxHeight = ideal
    top = Math.min(Math.max(margin, rect.bottom + margin), vh - margin - maxHeight)
  }
  return {
    top: Math.round(top),
    left: Math.round(left),
    width: Math.round(width),
    maxHeight: Math.round(maxHeight),
  }
}

type Props = {
  checkIn: string
  checkOut: string
  adults: number
  kids: number
  nightPrices?: Record<string, string>
  loading?: boolean
  readOnly?: boolean
  live?: {
    status: CalendarLoadStatus
    hotelToday: string | null
    earliestCheckIn?: string | null
    days: Record<string, PublicCalendarDay>
    error?: string
    capacityNote?: string
  }
  onVisibleRange?: (range: { from: string; to: string }) => void
  /** Room-page card anchors the popover to its right edge so it can grow left. */
  align?: 'start' | 'end'
  /** Listing search keeps yesterday's separate fields and a compact calendar. */
  variant?: 'bar' | 'fields'
  blockedCheckIns?: ReadonlySet<string>
  blockedRanges?: ReadonlySet<string>
  notice?: string
  /** Adult cap for a specific physical unit. Search stays on MAX_GUESTS when omitted. */
  maxAdults?: number
  occupancyIssue?: string
  onPanelChange?: (open: boolean) => void
  onChange: (next: {
    checkIn?: string
    checkOut?: string
    adults?: number
    children?: number
  }) => void
}

export function BookingCalendar({
  checkIn,
  checkOut,
  adults,
  kids,
  loading = false,
  readOnly = false,
  live,
  onVisibleRange,
  align = 'start',
  variant = 'bar',
  blockedCheckIns,
  blockedRanges,
  notice = '',
  maxAdults,
  occupancyIssue = '',
  onPanelChange,
  onChange,
}: Props) {
  const now = new Date()
  const root = useRef<HTMLDivElement>(null)
  const [panel, setPanel] = useState<Panel>(null)
  const guestButton = useRef<HTMLButtonElement>(null)
  const checkInButton = useRef<HTMLButtonElement>(null)
  const checkOutButton = useRef<HTMLButtonElement>(null)
  const pendingFocus = useRef('')
  const [activeField, setActiveField] = useState<ActiveDateField>('checkIn')
  const [fieldNotice, setFieldNotice] = useState('')
  const [place, setPlace] = useState<{ top: number; left: number; width: number; maxHeight: number } | null>(null)
  const [guestPlace, setGuestPlace] = useState<{ top: number; left: number; width: number; maxHeight: number } | null>(null)
  const [hover, setHover] = useState('')
  const [focusIso, setFocusIso] = useState('')
  const [cursor, setCursor] = useState(() => {
    if (checkIn && /^\d{4}-\d{2}-\d{2}$/.test(checkIn)) {
      const year = Number(checkIn.slice(0, 4))
      const monthIndex = Number(checkIn.slice(5, 7)) - 1
      if (Number.isInteger(year) && monthIndex >= 0 && monthIndex <= 11) {
        return { year, monthIndex }
      }
    }
    return {
      year: now.getFullYear(),
      monthIndex: now.getMonth(),
    }
  })

  const pickingOut = Boolean(checkIn && !checkOut)
  const previewOut = pickingOut ? hover : ''
  const guestTotal = guestCountOf(adults, kids)

  useEffect(() => {
    function onDoc(event: MouseEvent) {
      if (!root.current?.contains(event.target as Node)) setPanel(null)
    }
    function onKey(event: KeyboardEvent) {
      if (event.key === 'Escape') setPanel(null)
    }
    document.addEventListener('mousedown', onDoc)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('mousedown', onDoc)
      document.removeEventListener('keydown', onKey)
    }
  }, [])

  const months = [cursor, addMonths(cursor.year, cursor.monthIndex, 1)]
  const canGoBack =
    cursor.year > now.getFullYear() ||
    (cursor.year === now.getFullYear() && cursor.monthIndex > now.getMonth())

  useEffect(() => {
    onVisibleRange?.(visibleCalendarRange(cursor.year, cursor.monthIndex))
  }, [cursor, onVisibleRange])

  useEffect(() => {
    if (variant === 'fields') return
    const month = monthOf(checkIn)
    if (!month) return
    setCursor((current) => (current.year === month.year && current.monthIndex === month.monthIndex ? current : month))
  }, [checkIn, variant])

  useLayoutEffect(() => {
    const iso = pendingFocus.current
    if (!iso || panel !== 'dates') return
    const button = root.current?.querySelector<HTMLButtonElement>(`[data-date="${iso}"]`)
    if (!button || button.getClientRects().length === 0) return
    button.focus()
    pendingFocus.current = ''
  }, [cursor, panel])

  useEffect(() => {
    onPanelChange?.(panel !== null)
  }, [onPanelChange, panel])

  useLayoutEffect(() => {
    if (panel !== 'dates') return
    function updatePlace() {
      const field = variant === 'fields'
        ? (activeField === 'checkOut' ? checkOutButton.current : checkInButton.current)
        : null
      const el = field ?? root.current
      if (!el) return
      const rect = el.getBoundingClientRect()
      const vw = window.innerWidth
      const vh = window.innerHeight
      const next = variant === 'fields'
        ? compactCalendarFrame(
            { top: rect.top, bottom: rect.bottom, left: rect.left, right: rect.right },
            { width: vw, height: vh },
          )
        : wideCalendarFrame(rect, vw, vh, align)
      setPlace((current) =>
        current &&
        current.top === next.top &&
        current.left === next.left &&
        current.width === next.width &&
        current.maxHeight === next.maxHeight
          ? current
          : next,
      )
    }
    updatePlace()
    window.addEventListener('resize', updatePlace)
    window.addEventListener('scroll', updatePlace, true)
    return () => {
      window.removeEventListener('resize', updatePlace)
      window.removeEventListener('scroll', updatePlace, true)
    }
  }, [panel, align, variant, activeField])

  useLayoutEffect(() => {
    if (panel !== 'guests') return
    function updateGuestPlace() {
      const el = guestButton.current
      if (!el) return
      const rect = el.getBoundingClientRect()
      const next = guestPanelFrame(
        { top: rect.top, bottom: rect.bottom, left: rect.left, right: rect.right },
        { width: window.innerWidth, height: window.innerHeight },
      )
      setGuestPlace((current) =>
        current &&
        current.top === next.top &&
        current.left === next.left &&
        current.width === next.width &&
        current.maxHeight === next.maxHeight
          ? current
          : next,
      )
    }
    updateGuestPlace()
    window.addEventListener('resize', updateGuestPlace)
    window.addEventListener('scroll', updateGuestPlace, true)
    return () => {
      window.removeEventListener('resize', updateGuestPlace)
      window.removeEventListener('scroll', updateGuestPlace, true)
    }
  }, [panel])

  const dateLabel =
    checkIn && checkOut
      ? `${formatDayMonth(checkIn)} — ${formatDayMonth(checkOut)}`
      : checkIn
        ? `${formatDayMonth(checkIn)} — Дата виїзду`
        : 'Дата заїзду — Дата виїзду'

  const guestLabel = `${adultCountLabel(adults)} · ${childCountLabel(kids)} · 1 номер`
  const nextCheckout = checkIn ? shiftIso(checkIn, 1) : ''
  const fieldTabIso = activeField === 'checkOut'
    ? checkOut || focusIso || (nextCheckout.slice(0, 7) === checkIn.slice(0, 7) ? nextCheckout : checkIn)
    : focusIso || checkIn

  function allowCheckIn(iso: string) {
    if (readOnly || blockedCheckIns?.has(iso)) return false
    if (live) return canStartCheckIn(live.status, live.hotelToday, live.days, iso, blockedCheckIns, live.earliestCheckIn)
    return canUseAsCheckIn(iso)
  }

  function allowCheckOut(iso: string) {
    if (readOnly || blockedCheckIns?.has(checkIn) || blockedRanges?.has(`${checkIn}|${iso}`)) return false
    if (live) return canFinishCheckOut(live.status, live.hotelToday, live.days, checkIn, iso, blockedRanges, live.earliestCheckIn)
    return canUseAsCheckOut(checkIn, iso)
  }

  function isCheckoutValid(nextIn: string, nextOut: string) {
    if (readOnly || !nextIn || !nextOut) return false
    if (blockedCheckIns?.has(nextIn) || blockedRanges?.has(`${nextIn}|${nextOut}`)) return false
    if (live) return canFinishCheckOut(live.status, live.hotelToday, live.days, nextIn, nextOut, blockedRanges, live.earliestCheckIn)
    return canUseAsCheckOut(nextIn, nextOut)
  }

  function showMonth(iso: string) {
    const month = monthOf(iso)
    if (!month) {
      setCursor({ year: now.getFullYear(), monthIndex: now.getMonth() })
      return
    }
    setCursor(month)
  }

  function revealDate(iso: string) {
    const month = monthOf(iso)
    if (!month) return
    const currentMonth = now.getFullYear() * 12 + now.getMonth()
    if (month.year * 12 + month.monthIndex < currentMonth) return
    pendingFocus.current = iso
    setFocusIso(iso)
    setCursor(month)
  }

  function selectDay(iso: string) {
    if (pickingOut) {
      if (allowCheckOut(iso)) {
        onChange({ checkOut: iso })
        setPanel(null)
        setHover('')
        return
      }
      if (allowCheckIn(iso)) {
        onChange({ checkIn: iso, checkOut: '' })
      }
      return
    }
    if (!allowCheckIn(iso)) return
    onChange({ checkIn: iso, checkOut: '' })
  }

  function selectFieldDay(iso: string) {
    const next = selectFieldDate({
      field: activeField,
      iso,
      checkIn,
      checkOut,
      allowCheckIn,
      isCheckoutValid,
    })
    if (!next) return
    onChange({ checkIn: next.checkIn, checkOut: next.checkOut })
    setActiveField(next.activeField)
    setFieldNotice(next.notice)
    if (next.monthIso) showMonth(next.monthIso)
    setPanel(next.close ? null : 'dates')
    setHover('')
  }

  function inRange(iso: string) {
    const end = checkOut || previewOut
    if (!checkIn || !end || end <= checkIn) return false
    return iso >= checkIn && iso < end
  }

  function openDates(which: ActiveDateField) {
    const intent = openFieldCalendar({
      requested: which,
      checkIn,
      checkOut,
      open: panel === 'dates',
      activeField,
    })
    setActiveField(intent.field)
    setPanel(intent.open ? 'dates' : null)
    if (intent.notice) setFieldNotice(intent.notice)
    else if (intent.open) setFieldNotice('')
    if (intent.open) showMonth(intent.monthIso)
  }

  const adultCap = Math.max(1, Math.min(maxAdults ?? MAX_GUESTS, MAX_GUESTS - kids))
  const childCap = Math.max(0, MAX_GUESTS - Math.min(adults, maxAdults ?? adults))

  return (
    <div ref={root} className="@container relative">
      {variant === 'fields' ? (
        <div className={`${siteCard} grid grid-cols-2 gap-3 p-4 md:p-5 lg:grid-cols-4`}>
          <DateField
            buttonRef={checkInButton}
            label="Заїзд"
            value={checkIn}
            expanded={panel === 'dates' && activeField === 'checkIn'}
            onClick={() => openDates('checkIn')}
          />
          <DateField
            buttonRef={checkOutButton}
            label="Виїзд"
            value={checkOut}
            expanded={panel === 'dates' && activeField === 'checkOut'}
            onClick={() => openDates('checkOut')}
          />
          <CountField
            label="Дорослі"
            value={adults}
            min={1}
            max={adultCap}
            onChange={(value) => onChange({ adults: value })}
          />
          <CountField
            label="Діти"
            value={kids}
            min={0}
            max={childCap}
            onChange={(value) => onChange({ children: value })}
          />
        </div>
      ) : (
      <div className="grid overflow-hidden rounded-[1.6rem] border border-[#c4a35a] bg-linen @min-[20rem]:grid-cols-2">
        <button
          type="button"
          aria-expanded={panel === 'dates'}
          onClick={() => setPanel((value) => (value === 'dates' ? null : 'dates'))}
          className="flex min-h-14 items-center justify-between gap-4 px-5 py-4 text-left @min-[20rem]:border-r @min-[20rem]:border-[#c4a35a]"
        >
          <span>
            <span className="block text-[0.68rem] font-medium tracking-[0.14em] uppercase text-wood/80">
              Виберіть дати
            </span>
            <span className="mt-1 block text-sm">{dateLabel}</span>
          </span>
          <CalendarIcon />
        </button>
        <button
          ref={guestButton}
          type="button"
          aria-expanded={panel === 'guests'}
          aria-haspopup="dialog"
          onClick={() => setPanel((value) => (value === 'guests' ? null : 'guests'))}
          className="flex min-h-14 items-center justify-between gap-4 border-t border-[#c4a35a] px-5 py-4 text-left @min-[20rem]:border-t-0"
        >
          <span>
            <span className="block text-[0.68rem] font-medium tracking-[0.14em] uppercase text-wood/80">
              Виберіть місткість
            </span>
            <span className="mt-1 block text-sm text-balance">{guestLabel}</span>
          </span>
          <PersonIcon />
        </button>
      </div>
      )}
      {notice ? (
        <p className="mt-3 text-sm text-clay" role="alert">
          {notice}
        </p>
      ) : null}
      {variant === 'fields' && fieldNotice && panel !== 'dates' ? (
        <p className="mt-3 text-sm text-clay" role="status">
          {fieldNotice}
        </p>
      ) : null}

      {panel === 'dates' && place ? (
      <div
        data-calendar
        className={`fixed z-50 max-w-[calc(100vw-1.5rem)] overflow-x-hidden overflow-y-auto overscroll-contain border border-wood/10 bg-linen shadow-[0_16px_40px_rgba(91,56,43,0.12)] ${variant === 'fields' ? 'rounded-2xl p-3' : 'p-3 sm:p-5'}`}
        style={{ top: place.top, left: place.left, width: place.width, maxHeight: place.maxHeight }}
        data-active-field={variant === 'fields' ? activeField : 'range'}
      >
          {variant === 'fields' && fieldNotice ? (
            <p className="mb-3 text-sm text-clay" role="status">
              {fieldNotice}
            </p>
          ) : null}
          <div className={`grid gap-x-10 gap-y-8 ${calendarUsesTwoMonths(place.width) ? 'grid-cols-2' : 'grid-cols-1'}`}>
            <MonthGrid
              year={months[0].year}
              monthIndex={months[0].monthIndex}
              checkIn={checkIn}
              checkOut={checkOut}
              previewOut={variant === 'fields' ? '' : previewOut}
              pickingOut={pickingOut}
              fieldMode={variant === 'fields' ? activeField : 'range'}
              live={live}
              inRange={inRange}
              allowCheckIn={allowCheckIn}
              allowCheckOut={allowCheckOut}
              onHover={setHover}
              onFocusDate={setFocusIso}
              onRevealDate={revealDate}
              tabIso={variant === 'fields' ? fieldTabIso : focusIso || checkIn}
              fallbackTab
              onSelect={variant === 'fields' ? selectFieldDay : selectDay}
              dense={variant === 'fields'}
              showPrev
              showNext
              narrowNextOnly={calendarUsesTwoMonths(place.width)}
              canGoBack={canGoBack}
              onPrev={() => setCursor((value) => addMonths(value.year, value.monthIndex, -1))}
              onNext={() => setCursor((value) => addMonths(value.year, value.monthIndex, 1))}
            />
            <MonthGrid
              className={calendarUsesTwoMonths(place.width) ? '' : 'hidden'}
              year={months[1].year}
              monthIndex={months[1].monthIndex}
              checkIn={checkIn}
              checkOut={checkOut}
              previewOut={variant === 'fields' ? '' : previewOut}
              pickingOut={pickingOut}
              fieldMode={variant === 'fields' ? activeField : 'range'}
              live={live}
              inRange={inRange}
              allowCheckIn={allowCheckIn}
              allowCheckOut={allowCheckOut}
              onHover={setHover}
              onFocusDate={setFocusIso}
              onRevealDate={revealDate}
              tabIso={variant === 'fields' ? fieldTabIso : focusIso || checkIn}
              onSelect={variant === 'fields' ? selectFieldDay : selectDay}
              dense={variant === 'fields'}
              showPrev={false}
              showNext
              canGoBack={canGoBack}
              onPrev={() => setCursor((value) => addMonths(value.year, value.monthIndex, -1))}
              onNext={() => setCursor((value) => addMonths(value.year, value.monthIndex, 1))}
            />
          </div>
          {live ? (
            <CalendarLegend
              status={live.status}
              error={live.error}
              capacityNote={live.capacityNote}
              loadingQuote={loading}
              detail={hoverDetail(live, hover)}
            />
          ) : (
            <p className="mt-4 text-[0.72rem] text-wood/80">
              Минулі дні та перебування довше ніж 30 ночей обрати не можна.
              {loading ? ' Перевіряємо наявність…' : ''}
            </p>
          )}
          {variant === 'fields' ? null : <p className="mt-1 text-sm text-wood/80">{dateLabel}</p>}
      </div>
      ) : null}

      {panel === 'guests' && guestPlace ? (
        <div
          role="dialog"
          aria-label="Кількість гостей"
          className="fixed z-50 overflow-y-auto overscroll-contain border border-wood/10 bg-linen p-5 shadow-[0_16px_40px_rgba(91,56,43,0.12)]"
          style={{
            top: guestPlace.top,
            left: guestPlace.left,
            width: guestPlace.width,
            maxHeight: guestPlace.maxHeight,
          }}
        >
          <Stepper
            label="Дорослі"
            value={adults}
            min={1}
            max={Math.max(1, Math.min(maxAdults ?? MAX_GUESTS, MAX_GUESTS - kids))}
            onChange={(value) => onChange({ adults: value })}
          />
          <Stepper
            label="Діти"
            value={kids}
            min={0}
            max={Math.max(0, MAX_GUESTS - Math.min(adults, maxAdults ?? adults))}
            onChange={(value) => onChange({ children: value })}
          />
          <Stepper label="Помешкання" value={1} min={1} max={1} onChange={() => undefined} />
          {occupancyIssue ? (
            <p className="mt-3 text-sm text-clay" role="alert">
              {occupancyIssue}
            </p>
          ) : (
            <p className="mt-3 text-[0.72rem] text-wood/80">
              Разом {guestCountLabel(guestTotal)}. Одна заявка — одне помешкання.
            </p>
          )}
        </div>
      ) : null}
    </div>
  )
}

function shiftIso(iso: string, days: number) {
  const date = new Date(`${iso}T00:00:00Z`)
  date.setUTCDate(date.getUTCDate() + days)
  return date.toISOString().slice(0, 10)
}

function moveCalendarFocus(current: HTMLButtonElement, days: number) {
  const iso = current.dataset.date
  if (!iso) return null
  const nextIso = shiftIso(iso, days)
  const next = current.closest('[data-calendar]')?.querySelector<HTMLButtonElement>(`[data-date="${nextIso}"]`)
  if (next && next.getClientRects().length > 0) {
    next.focus()
    return null
  }
  return nextIso
}

function monthOf(iso: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(iso)) return null
  const year = Number(iso.slice(0, 4))
  const monthIndex = Number(iso.slice(5, 7)) - 1
  if (!Number.isInteger(year) || monthIndex < 0 || monthIndex > 11) return null
  return { year, monthIndex }
}

function MonthGrid({
  year,
  monthIndex,
  checkIn,
  checkOut,
  previewOut,
  pickingOut,
  fieldMode = 'range',
  live,
  inRange,
  allowCheckIn,
  allowCheckOut,
  onHover,
  onFocusDate,
  onRevealDate,
  tabIso,
  fallbackTab = false,
  onSelect,
  dense = false,
  showPrev,
  showNext,
  narrowNextOnly = false,
  canGoBack,
  onPrev,
  onNext,
  className = '',
}: {
  year: number
  monthIndex: number
  checkIn: string
  checkOut: string
  previewOut: string
  pickingOut: boolean
  fieldMode?: 'range' | ActiveDateField
  live?: Props['live']
  inRange: (iso: string) => boolean
  allowCheckIn: (iso: string) => boolean
  allowCheckOut: (iso: string) => boolean
  onHover: (iso: string) => void
  onFocusDate: (iso: string) => void
  onRevealDate?: (iso: string) => void
  tabIso: string
  fallbackTab?: boolean
  onSelect: (iso: string) => void
  dense?: boolean
  showPrev: boolean
  showNext: boolean
  narrowNextOnly?: boolean
  canGoBack: boolean
  onPrev: () => void
  onNext: () => void
  className?: string
}) {
  const cells = useMemo(() => monthCells(year, monthIndex), [year, monthIndex])
  const rangeEnd = checkOut || previewOut

  return (
    <div className={`min-w-0 ${className}`}>
      <div className={`${dense ? 'mb-2' : 'mb-4'} flex items-center justify-between gap-3`}>
        {showPrev ? (
          <button
            type="button"
            aria-label="Попередній місяць"
            disabled={!canGoBack}
            onClick={onPrev}
            className="inline-flex h-11 w-11 shrink-0 items-center justify-center text-lg disabled:opacity-20"
          >
            ‹
          </button>
        ) : (
          <span className="h-11 w-11 shrink-0" />
        )}
        <p className="min-w-0 flex-1 whitespace-nowrap text-center text-base font-medium">
          {formatMonthTitle(year, monthIndex)}
        </p>
        {showNext ? (
          <button
            type="button"
            aria-label="Наступний місяць"
            onClick={onNext}
            className={`inline-flex h-11 w-11 shrink-0 items-center justify-center text-lg ${narrowNextOnly ? 'invisible' : ''}`}
          >
            ›
          </button>
        ) : (
          <span className="h-11 w-11 shrink-0" />
        )}
      </div>
      <div className="grid grid-cols-7 text-center">
        {weekdaysMon.map((day) => (
          <span key={day} className={`${dense ? 'pb-1' : 'pb-2'} text-[0.65rem] uppercase tracking-[0.08em] text-wood/40`}>
            {day}
          </span>
        ))}
        {cells.map((iso, index) => {
          if (!iso) return <span key={`empty-${index}`} className={dense ? 'h-10' : 'aspect-square'} />
          const visual: DayVisual | 'open' = live
            ? dayVisual(live.status, live.hotelToday, live.days, iso)
            : iso < todayIso()
              ? 'past'
              : 'open'
          const activeIso = fieldMode === 'checkIn' ? checkIn : fieldMode === 'checkOut' ? checkOut : ''
          const otherIso = fieldMode === 'checkIn' ? checkOut : fieldMode === 'checkOut' ? checkIn : ''
          const clearsActive = Boolean(activeIso) && iso === activeIso
          const checkoutOnly = Boolean(
            live && (fieldMode === 'checkOut' || pickingOut) && allowCheckOut(iso) && visual !== 'available' && visual !== 'past',
          )
          const selectable = clearsActive
            ? true
            : fieldMode === 'checkOut'
              ? allowCheckOut(iso)
              : fieldMode === 'checkIn'
                ? allowCheckIn(iso)
                : pickingOut
                  ? allowCheckOut(iso) || allowCheckIn(iso)
                  : allowCheckIn(iso)
          const isIn = iso === checkIn
          const isOut = Boolean(rangeEnd) && iso === rangeEnd && iso !== checkIn
          const edge = fieldMode === 'range' ? isIn || isOut : false
          const role = fieldMode === 'range' ? 'none' : iso === activeIso ? 'active' : iso === otherIso ? 'other' : 'none'
          const mid = inRange(iso) && !edge && role === 'none'
          const showBar = Boolean(rangeEnd && rangeEnd > checkIn && (mid || isIn || isOut))
          const reason = live?.days[iso]?.reason ?? null
          const beforeCheckIn = fieldMode === 'checkOut' && Boolean(checkIn) && iso <= checkIn
          const explanation = beforeCheckIn
            ? 'Виїзд лише після заїзду'
            : live && visual !== 'open'
              ? dayStatusCopy(visual, reason)
              : visual === 'past'
                ? 'Минула дата'
                : ''
          return (
            <button
              key={iso}
              type="button"
              aria-disabled={!selectable}
              aria-label={
                beforeCheckIn
                  ? `${formatDate(iso)}, виїзд лише після заїзду`
                  : !selectable && (visual === 'available' || visual === 'open')
                    ? `${formatDate(iso)}, заїзд недоступний`
                    : live
                      ? dayAriaLabel(iso, visual === 'open' ? 'unknown' : visual, checkoutOnly, reason)
                      : `${formatDate(iso)}${visual === 'past' ? ', минула дата' : ''}`
              }
              title={explanation && !selectable ? explanation : undefined}
              aria-pressed={fieldMode === 'range' ? edge || undefined : role === 'active' || undefined}
              data-date={iso}
              data-endpoint={role === 'other' ? 'other' : undefined}
              data-availability={live ? visual : undefined}
              tabIndex={iso === tabIso || (fallbackTab && !tabIso && iso === cells.find(Boolean)) ? 0 : -1}
              onMouseEnter={() => onHover(iso)}
              onMouseLeave={() => onHover('')}
              onFocus={() => {
                onHover(iso)
                onFocusDate(iso)
              }}
              onClick={() => {
                if (selectable) onSelect(iso)
              }}
              onKeyDown={(event) => {
                if (event.key === 'Enter' || event.key === ' ') {
                  event.preventDefault()
                  if (selectable) onSelect(iso)
                  return
                }
                const weekIndex = weekdayMon0(iso)
                const step =
                  event.key === 'ArrowRight'
                    ? 1
                    : event.key === 'ArrowLeft'
                      ? -1
                      : event.key === 'ArrowDown'
                        ? 7
                        : event.key === 'ArrowUp'
                          ? -7
                          : event.key === 'Home'
                            ? -weekIndex
                            : event.key === 'End'
                              ? 6 - weekIndex
                              : 0
                if (!step) return
                event.preventDefault()
                const hidden = moveCalendarFocus(event.currentTarget, step)
                if (hidden) onRevealDate?.(hidden)
              }}
              className={`relative min-w-0 touch-manipulation focus-visible:z-10 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-clay ${dense ? 'h-10' : 'aspect-square'} ${selectable ? '' : 'cursor-not-allowed'}`}
            >
              {showBar ? (
                <span
                  aria-hidden="true"
                  className={`pointer-events-none absolute inset-y-2 bg-beige/80 ${isIn ? 'left-1/2 right-0' : isOut ? 'right-1/2 left-0' : 'inset-x-0'}`}
                />
              ) : null}
              <span className={numberClass(visual, edge, role, selectable)}>{Number(iso.slice(8))}</span>
            </button>
          )
        })}
      </div>
    </div>
  )
}

function Stepper({
  label,
  value,
  min,
  max,
  onChange,
}: {
  label: string
  value: number
  min: number
  max: number
  onChange: (value: number) => void
}) {
  const overMax = value > max
  function applyTyped(raw: string) {
    if (!/^\d+$/.test(raw.trim())) return
    const parsed = Number(raw)
    if (!Number.isInteger(parsed) || parsed < min || parsed > max) return
    onChange(parsed)
  }
  return (
    <div className="flex items-center justify-between gap-3 border-b border-wood/10 py-3 last:border-0">
      <span className="text-sm">{label}</span>
      <div className="flex items-center gap-3">
        <button
          type="button"
          aria-label={`Менше: ${label}`}
          disabled={value <= min}
          onClick={() => onChange(value - 1)}
          className="h-11 w-11 border border-wood/20 disabled:opacity-30"
        >
          −
        </button>
        {overMax ? (
          <span className="w-8 text-center text-sm text-clay" aria-invalid="true">
            {value}
          </span>
        ) : (
          <input
            type="number"
            inputMode="numeric"
            min={min}
            max={max}
            value={value}
            aria-label={label}
            onChange={(event) => applyTyped(event.target.value)}
            className="h-11 w-12 border border-wood/20 bg-linen text-center text-sm text-wood [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none"
          />
        )}
        <button
          type="button"
          aria-label={`Більше: ${label}`}
          disabled={value >= max}
          onClick={() => onChange(value + 1)}
          className="h-11 w-11 border border-wood/20 disabled:opacity-30"
        >
          +
        </button>
      </div>
    </div>
  )
}

function numberClass(
  visual: DayVisual | 'open',
  edge: boolean,
  role: 'active' | 'other' | 'none' = 'none',
  selectable = true,
) {
  const base = 'pointer-events-none relative z-10 mx-auto flex aspect-square w-[78%] items-center justify-center rounded-full text-sm leading-none'
  if (edge || role === 'active') return `${base} bg-clay font-semibold text-linen`
  if (role === 'other') return `${base} border border-clay font-semibold text-wood`
  if (!selectable) return `${base} font-medium text-wood/30`
  if (visual === 'available' || visual === 'open') return `${base} font-semibold text-wood`
  if (visual === 'booked') return `${base} font-semibold text-clay/75 line-through decoration-clay decoration-2`
  if (visual === 'past') return `${base} font-medium text-wood/30`
  return `${base} font-medium text-wood/40`
}

function hoverDetail(
  live: NonNullable<Props['live']>,
  iso: string,
) {
  if (!iso || live.status !== 'ready') return ''
  const visual = dayVisual(live.status, live.hotelToday, live.days, iso)
  if (visual === 'available') return ''
  return dayStatusCopy(visual, live.days[iso]?.reason ?? null)
}

function CalendarLegend({
  status,
  error,
  capacityNote,
  loadingQuote,
  detail,
}: {
  status: CalendarLoadStatus
  error?: string
  capacityNote?: string
  loadingQuote: boolean
  detail: string
}) {
  const message =
    status === 'error'
      ? error || 'Не вдалося дізнатися наявність. Дати не показано як вільні.'
      : status === 'loading'
        ? 'Перевіряємо наявність. Дати ще не можна обирати.'
        : detail || capacityNote || 'Виїзд можна поставити на ранок наступного бронювання. Ця ніч у проживання не входить.'
  return (
    <div className="mt-4">
      <ul className="flex flex-wrap gap-x-4 gap-y-1 text-[0.72rem] text-wood/80">
        <li className="flex items-center gap-2">
          <span className="font-semibold text-wood" aria-hidden="true">
            12
          </span>
          Вільно
        </li>
        <li className="flex items-center gap-2">
          <span className="font-semibold text-clay/75 line-through" aria-hidden="true">
            12
          </span>
          Зайнято
        </li>
        <li className="flex items-center gap-2">
          <span className="font-medium text-wood/80" aria-hidden="true">
            12
          </span>
          Недоступно
        </li>
      </ul>
      <p className="mt-2 text-[0.72rem] text-wood/80" role={status === 'error' ? 'alert' : 'status'}>
        {message}
        {loadingQuote && status === 'ready' ? ' Уточнюємо ціну…' : ''}
      </p>
    </div>
  )
}

function fieldDate(iso: string) {
  const [year, month, day] = iso.split('-')
  return `${day}.${month}.${year}`
}

function DateField({
  buttonRef,
  label,
  value,
  expanded,
  onClick,
}: {
  buttonRef: RefObject<HTMLButtonElement | null>
  label: string
  value: string
  expanded: boolean
  onClick: () => void
}) {
  return (
    <label className="text-sm">
      <span className={`mb-1 block ${siteLabel}`}>{label}</span>
      <button
        ref={buttonRef}
        type="button"
        aria-expanded={expanded}
        aria-haspopup="dialog"
        onClick={onClick}
        className={`${siteField} flex items-center justify-between gap-3 text-left`}
      >
        <span className={value ? '' : 'text-wood/80'}>{value ? fieldDate(value) : 'дд.мм.рррр'}</span>
        <CalendarIcon />
      </button>
    </label>
  )
}

function CountField({
  label,
  value,
  min,
  max,
  onChange,
}: {
  label: string
  value: number
  min: number
  max: number
  onChange: (value: number) => void
}) {
  return (
    <label className="text-sm">
      <span className={`mb-1 block ${siteLabel}`}>{label}</span>
      <input
        type="number"
        inputMode="numeric"
        min={min}
        max={max}
        value={value}
        onChange={(event) => {
          const parsed = Number(event.target.value)
          if (!Number.isInteger(parsed)) return
          onChange(Math.min(max, Math.max(min, parsed)))
        }}
        className={`${siteField} [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none`}
      />
    </label>
  )
}

function CalendarIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-5 w-5 shrink-0 text-wood/80" fill="none" aria-hidden="true">
      <rect x="3.5" y="5" width="17" height="15" rx="1.5" stroke="currentColor" strokeWidth="1.4" />
      <path d="M3.5 9.5 H20.5 M8 3.5 V7 M16 3.5 V7" stroke="currentColor" strokeWidth="1.4" />
    </svg>
  )
}

function PersonIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-5 w-5 shrink-0 text-wood/80" fill="none" aria-hidden="true">
      <circle cx="12" cy="8" r="3.2" stroke="currentColor" strokeWidth="1.4" />
      <path d="M5 19.5 C6.2 15.8 8.6 14 12 14 C15.4 14 17.8 15.8 19 19.5" stroke="currentColor" strokeWidth="1.4" />
    </svg>
  )
}
