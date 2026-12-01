import { PUBLIC_OFFER_DOCUMENT, PUBLIC_OFFER_LABEL, publicOfferPublished, type PublicOfferDocument } from '../lib/publicOffer'

export function PublicOfferPage({ document = PUBLIC_OFFER_DOCUMENT }: { document?: PublicOfferDocument }) {
  if (!publicOfferPublished(document)) return null
  return (
    <article className="mx-auto max-w-3xl px-6 pb-24 pt-28 md:pt-32">
      <header>
        <p className="kicker text-clay">DAKH</p>
        <h1 className="mt-3 font-display text-5xl leading-[1.08] text-clay md:text-6xl">{PUBLIC_OFFER_LABEL}</h1>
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
    </article>
  )
}
