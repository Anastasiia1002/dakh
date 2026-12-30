import { Suspense, useEffect, useRef, useState } from 'react'
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom'
import { site } from '../data/catalog'
import { categoryLabel } from '../lib/catalog/categories'
import { trapTabKey } from '../lib/focusTrap'
import { DocumentHead } from './DocumentHead'
import { DakhLogo } from './BrandMarks'
import { PublicOfferLink } from './PublicOfferLink'
import { QuickActions } from './QuickActions'
import { PAGE_SHELL } from '../lib/layout'
import { ContactChannelIcon, PhoneIcon } from './ContactChannelIcon'
import { siteBtnPrimary } from '../lib/siteChrome'
import { normalizePublicPath } from '../lib/seo'
import { publicContactChannels } from '../lib/contactChannels'
import { usePublicHotelContacts } from '../lib/usePublicHotelContacts'
import type { ResolvedHotelContacts } from '../lib/publicHotelContacts'

const bookingEnabled = import.meta.env?.VITE_BOOKING_ENABLED === 'true'

const headerNav = [
  { to: '/rooms', label: categoryLabel('rooms') },
  { to: '/houses', label: categoryLabel('houses') },
  { to: '/menu', label: 'Ресторан' },
  { to: '/pro-nas', label: 'Про нас' },
  { to: '/kontakty', label: 'Контакти' },
]

const footerNav = [...headerNav, { to: '/moie-bronyuvannya', label: 'Моє бронювання' }]

const headerPhone =
  'header-phone relative inline-flex min-h-11 items-center justify-center gap-2 rounded-full bg-clay px-5 text-[0.95rem] font-medium text-linen shadow-[0_10px_22px_rgba(178,95,56,0.28)] transition hover:brightness-110 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-wood motion-reduce:transition-none'

function HeaderActions({
  className = '',
  onNavigate,
  contacts,
}: {
  className?: string
  onNavigate?: () => void
  contacts: ResolvedHotelContacts
}) {
  const phone = contacts.phones[0]
  const href = contacts.phoneHrefs[0]
  return (
    <div className={`flex flex-wrap items-center gap-2 ${className}`}>
      {phone && href ? (
      <a
        href={href}
        className={headerPhone}
        aria-label={`Подзвонити ${phone}`}
      >
        <span className="header-phone-icon inline-flex">
          <PhoneIcon className="size-4" />
        </span>
        Подзвонити
      </a>
      ) : null}
      {bookingEnabled ? (
        <Link to="/bronuvannya" onClick={onNavigate} className={`${siteBtnPrimary} px-5 lg:hidden`}>
          Забронювати
        </Link>
      ) : null}
    </div>
  )
}

function MenuIcon({ open }: { open: boolean }) {
  const bar = 'absolute left-0 h-0.5 w-5 bg-current transition duration-200'
  return (
    <span className="relative block h-4 w-5" aria-hidden="true">
      <span className={`${bar} ${open ? 'top-[7px] rotate-45' : 'top-0'}`} />
      <span className={`${bar} top-[7px] ${open ? 'opacity-0' : 'opacity-100'}`} />
      <span className={`${bar} ${open ? 'top-[7px] -rotate-45' : 'top-[14px]'}`} />
    </span>
  )
}

function ScrollToTop() {
  const { pathname } = useLocation()
  useEffect(() => {
    window.scrollTo(0, 0)
  }, [pathname])
  return null
}

export function Layout() {
  const { pathname } = useLocation()
  const contacts = usePublicHotelContacts()
  const [menuPath, setMenuPath] = useState(pathname)
  const [open, setOpen] = useState(false)
  const menuButtonRef = useRef<HTMLButtonElement>(null)
  const menuRef = useRef<HTMLDivElement>(null)
  if (menuPath !== pathname) {
    setMenuPath(pathname)
    setOpen(false)
  }
  const path = normalizePublicPath(pathname)
  const overHero =
    path === '/' ||
    path === '/menu' ||
    path === '/rooms' ||
    path === '/houses' ||
    path === '/pro-nas' ||
    path.startsWith('/rooms/') ||
    path.startsWith('/houses/')
  const tone = overHero ? 'linen' : 'wood'

  useEffect(() => {
    if (!open) return
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    menuRef.current?.querySelector<HTMLElement>('a, button')?.focus()
    function onKey(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        setOpen(false)
        menuButtonRef.current?.focus()
        return
      }
      if (menuRef.current) trapTabKey(event, menuRef.current)
    }
    function onPointerDown(event: PointerEvent) {
      const target = event.target
      if (!(target instanceof Node)) return
      if (menuRef.current?.contains(target) || menuButtonRef.current?.contains(target)) return
      setOpen(false)
    }
    function closeOnDesktop(event: MediaQueryListEvent) {
      if (event.matches) setOpen(false)
    }
    const desktop = window.matchMedia('(min-width: 1024px)')
    document.addEventListener('keydown', onKey)
    document.addEventListener('pointerdown', onPointerDown)
    desktop.addEventListener('change', closeOnDesktop)
    return () => {
      document.body.style.overflow = previousOverflow
      document.removeEventListener('keydown', onKey)
      document.removeEventListener('pointerdown', onPointerDown)
      desktop.removeEventListener('change', closeOnDesktop)
    }
  }, [open])

  return (
    <div className="min-h-screen min-h-dvh bg-linen text-wood">
      <DocumentHead />
      <ScrollToTop />
      <a href="#main" className="skip-link">
        Перейти до змісту
      </a>
      <header
        className={
          overHero
            ? `absolute inset-x-0 top-0 pt-[env(safe-area-inset-top)] text-linen ${open ? 'z-[60]' : 'z-30'}`
            : `sticky top-0 border-b border-wood/10 bg-linen pt-[env(safe-area-inset-top)] text-wood ${open ? 'z-[60]' : 'z-30'}`
        }
      >
        <div className={`${PAGE_SHELL} flex items-center justify-between gap-2 py-4 sm:gap-3 sm:py-5 lg:gap-5`}>
          <DakhLogo tone={tone} compact />
          <nav className="hidden min-w-0 flex-wrap items-center justify-end gap-x-5 gap-y-2 text-sm font-medium tracking-[0.08em] uppercase lg:flex xl:gap-x-7">
            {headerNav.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                className={({ isActive }) =>
                  `border-b ${isActive ? 'border-current' : 'border-transparent hover:border-current/40'}`
                }
              >
                {item.label}
              </NavLink>
            ))}
          </nav>
          <div className="flex shrink-0 items-center gap-2">
            <HeaderActions className="hidden lg:flex" contacts={contacts} />
            <button
              ref={menuButtonRef}
              type="button"
              className="inline-flex h-11 w-11 shrink-0 items-center justify-center lg:hidden"
              aria-expanded={open}
              aria-controls="site-menu"
              aria-haspopup="true"
              aria-label={open ? 'Закрити меню' : 'Відкрити меню'}
              onClick={() => setOpen((value) => !value)}
            >
              <MenuIcon open={open} />
            </button>
          </div>
        </div>
        {open ? (
          <div
            id="site-menu"
            ref={menuRef}
            role="dialog"
            aria-modal="true"
            aria-label="Меню сайту"
            className="relative z-[60] mx-4 mb-4 overflow-hidden rounded-[1.6rem] border border-wood/10 bg-[#fbf8f1] px-5 py-4 text-wood shadow-[0_24px_50px_rgba(91,56,43,0.12)] sm:mx-6 lg:hidden"
          >
            {headerNav.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                onClick={() => setOpen(false)}
                className="flex min-h-11 items-center py-2 text-base font-medium"
              >
                {item.label}
              </NavLink>
            ))}
            <HeaderActions className="mt-4 w-full flex-col items-stretch [&_a]:w-full" onNavigate={() => setOpen(false)} contacts={contacts} />
          </div>
        ) : null}
      </header>

      <main id="main" tabIndex={-1} inert={open || undefined}>
        <Suspense
          fallback={
            overHero ? (
              <div className="flex min-h-[92svh] items-start bg-wood px-6 pt-32 text-sm text-linen/90">
                Завантажуємо сторінку…
              </div>
            ) : (
              <p className="min-h-[70svh] px-6 pt-32 text-sm text-wood/80">Завантажуємо сторінку…</p>
            )
          }
        >
          <Outlet />
        </Suspense>
      </main>
      <QuickActions />

      <footer className="relative mt-24 overflow-hidden border-t border-wood/10 bg-beige pb-[env(safe-area-inset-bottom)]" inert={open || undefined}>
        <div className={`${PAGE_SHELL} grid gap-12 py-16 md:grid-cols-3`}>
          <div>
            <DakhLogo />
            <p className="mt-6 max-w-xs text-sm leading-relaxed text-wood/80">
              Простір для відпочинку і ресторан DAKH у Мигові. Тут не треба поспішати.
            </p>
          </div>
          <div className="text-sm">
            <p className="kicker mb-3 text-wood/80">Навігація</p>
            {footerNav.map((item) => (
              <Link key={item.to} to={item.to} className="block min-h-11 py-2 sm:min-h-0 sm:py-1">
                {item.label}
              </Link>
            ))}
            {bookingEnabled ? (
              <Link to="/bronuvannya" className="block min-h-11 py-2 sm:min-h-0 sm:py-1">
                Бронювання
              </Link>
            ) : null}
            <PublicOfferLink className="block min-h-11 py-2 sm:min-h-0 sm:py-1" />
          </div>
          <div className="text-sm">
            <p className="kicker mb-3 text-wood/80">Контакти</p>
            {contacts.phones.length > 0 ? (
              <>
                <p className="text-[0.68rem] text-wood/80">Телефон</p>
                {contacts.phones.map((phone, index) => (
                  <a key={phone} href={contacts.phoneHrefs[index]} className="block min-h-11 py-2">
                    {phone}
                  </a>
                ))}
              </>
            ) : null}
            {contacts.email ? (
              <>
                <p className="mt-3 text-[0.68rem] text-wood/80">Пошта</p>
                <a href={`mailto:${contacts.email}`} className="block min-h-11 break-all py-2">
                  {contacts.email}
                </a>
              </>
            ) : null}
            {contacts.address ? (
              <>
                <p className="mt-3 text-[0.68rem] text-wood/80">Адреса</p>
                <a href={site.map.place} target="_blank" rel="noreferrer" className="mt-1 block min-h-11 py-2">
                  {contacts.address}
                  {contacts.city || contacts.country ? (
                    <>
                      <br />
                      {[contacts.city, contacts.country].filter(Boolean).join(', ')}
                    </>
                  ) : null}
                </a>
              </>
            ) : null}
            {contacts.receptionHours ? (
              <>
                <p className="mt-3 text-[0.68rem] text-wood/80">Рецепція</p>
                <p className="mt-1 min-h-11 py-2">{contacts.receptionHours}</p>
              </>
            ) : null}
            {publicContactChannels(contacts).length > 0 ? (
              <div className="mt-4 flex flex-wrap gap-2">
                {publicContactChannels(contacts).map((channel) => (
                  <a
                    key={channel.id}
                    href={channel.href}
                    className="inline-flex size-11 items-center justify-center rounded-full border border-wood/15 text-wood"
                    aria-label={channel.label}
                    {...(channel.external ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
                  >
                    <ContactChannelIcon id={channel.id} className="size-5" />
                  </a>
                ))}
              </div>
            ) : null}
          </div>
        </div>
        <div className={`${PAGE_SHELL} flex justify-between gap-4 border-t border-wood/10 py-5 text-[0.72rem] text-wood/80`}>
          <span>© {new Date().getFullYear()} DAKH. Усі права захищені.</span>
          <span>
            {contacts.checkIn || contacts.checkOut
              ? `Заїзд ${contacts.checkIn ?? '—'} · виїзд ${contacts.checkOut ?? '—'}`
              : null}
          </span>
        </div>
      </footer>
    </div>
  )
}
