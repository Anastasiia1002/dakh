import { useEffect, useId, useRef, useState, type ReactNode } from 'react'
import { Link, useLocation, useSearchParams } from 'react-router-dom'
import { ContactChannelIcon } from './ContactChannelIcon'
import { widgetContactChannels, type ContactChannel } from '../lib/contactChannels'
import { normalizePublicPath } from '../lib/seo'
import { stayUrlFromSearch, withStayUrl } from '../lib/publicBooking/stayUrl'

const bookingEnabled = import.meta.env?.VITE_BOOKING_ENABLED === 'true'

function hideQuickActions(pathname: string) {
  const path = normalizePublicPath(pathname)
  return (
    path === '/bronuvannya' ||
    path.startsWith('/bronuvannya/') ||
    path === '/kontakty' ||
    path === '/moie-bronyuvannya' ||
    path === '/my-booking'
  )
}

function stayDetailPath(pathname: string) {
  const path = normalizePublicPath(pathname)
  return path.startsWith('/rooms/') || path.startsWith('/houses/')
}

const fabClass =
  'group pointer-events-auto relative inline-flex size-[52px] items-center justify-center rounded-full bg-wood text-linen shadow-[0_10px_28px_rgba(91,56,43,0.22)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-clay'

const launcherClass =
  'group pointer-events-auto relative inline-flex size-[52px] items-center justify-center rounded-full bg-clay text-linen shadow-[0_10px_28px_rgba(178,95,56,0.38)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-wood'

function useFineHover() {
  const [fineHover, setFineHover] = useState(false)
  useEffect(() => {
    const media = window.matchMedia('(hover: hover) and (pointer: fine)')
    const update = () => setFineHover(media.matches)
    update()
    media.addEventListener('change', update)
    return () => media.removeEventListener('change', update)
  }, [])
  return fineHover
}

function ActionTooltip({ label }: { label: string }) {
  return (
    <span
      role="tooltip"
      className="pointer-events-none absolute top-1/2 right-full z-10 mr-2 -translate-y-1/2 whitespace-nowrap rounded-full border border-wood/10 bg-[#fbf8f1] px-3 py-1.5 text-sm font-medium text-wood opacity-0 shadow-[0_14px_28px_rgba(91,56,43,0.16)] transition-opacity group-hover:opacity-100 group-focus:opacity-100 group-focus-visible:opacity-100"
    >
      {label}
    </span>
  )
}

function CalendarDays({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
      <path d="M8 2v4M16 2v4" strokeLinecap="round" strokeLinejoin="round" />
      <rect width="18" height="18" x="3" y="4" rx="2" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M3 10h18M8 14h.01M12 14h.01M16 14h.01M8 18h.01M12 18h.01M16 18h.01" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

function ChatIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
      <path
        d="M7 8h10M7 12h6M5 19.5V6.2A2.2 2.2 0 0 1 7.2 4h9.6A2.2 2.2 0 0 1 19 6.2v7.6A2.2 2.2 0 0 1 16.8 16H8.5L5 19.5Z"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  )
}

function CloseIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="1.75" aria-hidden="true">
      <path d="M6 6l12 12M18 6 6 18" strokeLinecap="round" />
    </svg>
  )
}

function IconAction({
  label,
  className,
  href,
  to,
  children,
}: {
  label: string
  className: string
  href?: string
  to?: string
  children: ReactNode
}) {
  const content = (
    <>
      {children}
      <ActionTooltip label={label} />
    </>
  )
  if (to) {
    return (
      <Link to={to} className={className} aria-label={label}>
        {content}
      </Link>
    )
  }
  return (
    <a href={href} className={className} aria-label={label}>
      {content}
    </a>
  )
}

function ChannelButton({ channel, onSelect }: { channel: ContactChannel; onSelect: () => void }) {
  return (
    <a
      role="menuitem"
      href={channel.href}
      target={channel.external ? '_blank' : undefined}
      rel={channel.external ? 'noreferrer' : undefined}
      className={fabClass}
      aria-label={channel.label}
      onClick={onSelect}
    >
      <ContactChannelIcon id={channel.id} className="size-6" />
      <ActionTooltip label={channel.label} />
    </a>
  )
}

export function QuickActions() {
  const { pathname } = useLocation()
  const [params] = useSearchParams()
  const stay = stayUrlFromSearch(params)
  const channels = widgetContactChannels()
  const fineHover = useFineHover()
  const [hoverOpen, setHoverOpen] = useState(false)
  const [focusOpen, setFocusOpen] = useState(false)
  const [tapOpen, setTapOpen] = useState(false)
  const contactRef = useRef<HTMLDivElement>(null)
  const buttonRef = useRef<HTMLButtonElement>(null)
  const menuId = useId()
  const open = tapOpen || hoverOpen || focusOpen

  function closeMenu() {
    setHoverOpen(false)
    setFocusOpen(false)
    setTapOpen(false)
    queueMicrotask(() => buttonRef.current?.focus())
  }

  useEffect(() => {
    setHoverOpen(false)
    setFocusOpen(false)
    setTapOpen(false)
  }, [pathname])

  useEffect(() => {
    if (!open) return
    function onKey(event: KeyboardEvent) {
      if (event.key !== 'Escape') return
      event.preventDefault()
      closeMenu()
    }
    function onPointerDown(event: PointerEvent) {
      const target = event.target
      if (!(target instanceof Node)) return
      if (contactRef.current?.contains(target)) return
      setTapOpen(false)
    }
    document.addEventListener('keydown', onKey)
    document.addEventListener('pointerdown', onPointerDown)
    return () => {
      document.removeEventListener('keydown', onKey)
      document.removeEventListener('pointerdown', onPointerDown)
    }
  }, [open])

  if (hideQuickActions(pathname)) return null

  const stayDetail = stayDetailPath(pathname)
  const bookTo = withStayUrl('/bronuvannya', stay)
  const bottomClass =
    stayDetail && bookingEnabled
      ? 'bottom-[max(5.25rem,calc(env(safe-area-inset-bottom)+4.4rem))] lg:bottom-[max(0.85rem,env(safe-area-inset-bottom))]'
      : 'bottom-[max(0.85rem,env(safe-area-inset-bottom))]'

  return (
    <div
      className={`pointer-events-none fixed right-[max(0.75rem,env(safe-area-inset-right))] ${bottomClass} z-40 flex max-w-[calc(100vw-1.5rem-env(safe-area-inset-left)-env(safe-area-inset-right))] flex-col items-end gap-3`}
    >
      <div
        ref={contactRef}
        className="pointer-events-auto relative flex flex-col items-end gap-3"
        onPointerEnter={() => {
          if (fineHover) setHoverOpen(true)
        }}
        onPointerLeave={() => {
          setHoverOpen(false)
          if (fineHover) setTapOpen(false)
        }}
        onFocusCapture={() => setFocusOpen(true)}
        onBlurCapture={(event) => {
          const next = event.relatedTarget
          if (next instanceof Node && contactRef.current?.contains(next)) return
          setFocusOpen(false)
        }}
      >
        <div
          id={menuId}
          role="menu"
          aria-label="Зв’язатися з DAKH"
          aria-hidden={!open}
          inert={!open}
          className={`flex flex-col items-end gap-3 motion-safe:transition-[opacity,transform] motion-safe:duration-200 motion-reduce:transition-none ${
            open ? 'translate-y-0 opacity-100' : 'pointer-events-none hidden translate-y-1.5 opacity-0'
          }`}
        >
          {channels.map((channel) => (
            <ChannelButton key={channel.id} channel={channel} onSelect={() => setTapOpen(false)} />
          ))}
        </div>
        <button
          ref={buttonRef}
          type="button"
          className={launcherClass}
          aria-label={open ? 'Закрити контакти' : 'Зв’язатися'}
          aria-expanded={open}
          aria-controls={menuId}
          aria-haspopup="menu"
          onClick={() => {
            setTapOpen((current) => !current)
          }}
        >
          {open ? <CloseIcon className="size-6" /> : <ChatIcon className="size-6" />}
          {open ? null : <ActionTooltip label="Зв’язатися" />}
        </button>
      </div>
      {bookingEnabled && !stayDetail ? (
        <IconAction label="Забронювати" to={bookTo} className={fabClass}>
          <CalendarDays className="size-6" />
        </IconAction>
      ) : null}
    </div>
  )
}
