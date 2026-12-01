import { PAGE_SHELL } from '../lib/layout'
import {
  PUBLIC_OFFER_DOCUMENT,
  PUBLIC_OFFER_LABEL,
  publicOfferDateLabel,
  publicOfferPublished,
  type PublicOfferDocument,
} from '../lib/publicOffer'

export function PublicOfferPage({ document = PUBLIC_OFFER_DOCUMENT }: { document?: PublicOfferDocument }) {
  if (!publicOfferPublished(document)) return null
  const publishedOnLabel = publicOfferDateLabel(document.publishedOn)
  return (
    <article className={`pb-24 pt-28 md:pt-32 ${PAGE_SHELL}`}>
      <div className="max-w-3xl">
      <header>
        <p className="kicker text-clay">DAKH</p>
        <h1 className="mt-3 font-display text-5xl leading-[1.08] text-clay md:text-6xl">{PUBLIC_OFFER_LABEL}</h1>
        <p className="mt-8 border border-clay/40 px-4 py-3 text-sm leading-relaxed text-wood" role="note">
          {document.notice}
        </p>
        <p className="mt-4 text-sm text-wood/70">
          Опубліковано <time dateTime={document.publishedOn}>{publishedOnLabel}</time>. Версія {document.version}.
        </p>
      </header>
      <div className="mt-12 space-y-10">
        {document.sections.map((section) => (
          <section key={section.heading}>
            {section.heading ? <h2 className="font-display text-3xl text-clay">{section.heading}</h2> : null}
            {section.paragraphs.map((paragraph) => (
              <p key={paragraph} className="mt-4 text-sm leading-relaxed text-wood/80">
                {paragraph}
              </p>
            ))}
          </section>
        ))}
      </div>
      </div>
    </article>
  )
}
