import { Link } from 'react-router-dom'
import { PUBLIC_OFFER_PATH } from '../../lib/publicOffer'

export function OfferConsentField({
  accepted,
  error,
  onAccepted,
  onOpenOffer,
}: {
  accepted: boolean
  error: string
  onAccepted: (accepted: boolean) => void
  onOpenOffer: () => void
}) {
  const errorId = 'offer-consent-error'
  return (
    <div>
      <label className="flex items-start gap-3 text-sm leading-relaxed text-wood">
        <input
          type="checkbox"
          name="public-offer-consent"
          checked={accepted}
          onChange={(event) => onAccepted(event.target.checked)}
          aria-invalid={Boolean(error)}
          aria-describedby={error ? errorId : undefined}
          className="mt-0.5 size-5 shrink-0 accent-clay"
        />
        <span>
          Я ознайомився / ознайомилася з{' '}
          <Link
            to={PUBLIC_OFFER_PATH}
            className="text-clay underline underline-offset-4"
            onClick={() => onOpenOffer()}
          >
            договором публічної оферти
          </Link>{' '}
          та погоджуюся з його умовами
        </span>
      </label>
      {error ? (
        <p id={errorId} className="mt-3 text-sm text-clay" role="alert">
          {error}
        </p>
      ) : null}
    </div>
  )
}
