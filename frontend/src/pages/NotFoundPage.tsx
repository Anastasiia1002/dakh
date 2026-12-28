import { Link } from 'react-router-dom'
import { PAGE_SHELL } from '../lib/layout'
import { siteBtnPrimary, siteLink } from '../lib/siteChrome'

export function NotFoundPage() {
  return (
    <article className={`pb-24 pt-28 md:pt-32 ${PAGE_SHELL}`}>
      <p className="kicker text-clay">404</p>
      <h1 className="mt-3 max-w-xl font-display text-5xl leading-[1.08] text-wood md:text-6xl">
        Сторінку не знайдено
      </h1>
      <p className="mt-5 max-w-xl text-sm leading-relaxed text-wood/80">
        Цієї адреси немає на сайті DAKH. Можна повернутися на головну або відкрити номери, будиночки чи ресторан.
      </p>
      <div className="mt-8 flex flex-wrap gap-3">
        <Link to="/" className={siteBtnPrimary}>
          На головну
        </Link>
        <Link to="/rooms" className={`${siteLink} inline-flex min-h-11 items-center`}>
          Номери
        </Link>
        <Link to="/houses" className={`${siteLink} inline-flex min-h-11 items-center`}>
          Будиночки
        </Link>
        <Link to="/menu" className={`${siteLink} inline-flex min-h-11 items-center`}>
          Ресторан
        </Link>
      </div>
    </article>
  )
}
