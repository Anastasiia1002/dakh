import { Link } from 'react-router-dom'
import { PUBLIC_OFFER_DOCUMENT, PUBLIC_OFFER_LABEL, PUBLIC_OFFER_PATH, publicOfferPublished, type PublicOfferDocument } from '../lib/publicOffer'
import { siteLink } from '../lib/siteChrome'

export function PublicOfferLink({
  document = PUBLIC_OFFER_DOCUMENT,
  className = '',
}: {
  document?: PublicOfferDocument
  className?: string
}) {
  if (!publicOfferPublished(document)) return null
  return (
    <Link to={PUBLIC_OFFER_PATH} className={className || `inline-flex min-h-11 items-center ${siteLink}`}>
      {PUBLIC_OFFER_LABEL}
    </Link>
  )
}

export function PublicOfferReference({
  document = PUBLIC_OFFER_DOCUMENT,
  className = '',
}: {
  document?: PublicOfferDocument
  className?: string
}) {
  if (!publicOfferPublished(document)) return null
  return (
    <p className={className || 'text-sm leading-relaxed'}>
      Базова редакція:{' '}
      <PublicOfferLink document={document} className="font-medium text-clay underline underline-offset-4" />.
    </p>
  )
}
