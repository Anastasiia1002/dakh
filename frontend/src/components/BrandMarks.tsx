import { Link } from 'react-router-dom'
import { asset } from '../lib/asset'

type Tone = 'wood' | 'linen' | 'clay'

const logoSrc: Record<Tone, string> = {
  wood: asset('images/dakh-logo-wood.webp'),
  clay: asset('images/dakh-logo-wood.webp'),
  linen: asset('images/dakh-logo.webp'),
}

const logoSrcSmall: Record<Tone, string> = {
  wood: asset('images/dakh-logo-wood-208.webp'),
  clay: asset('images/dakh-logo-wood-208.webp'),
  linen: asset('images/dakh-logo-208.webp'),
}

export function DakhLogo({
  tone = 'wood',
  compact = false,
}: {
  tone?: Tone
  compact?: boolean
}) {
  return (
    <Link to="/" className="inline-flex flex-col items-center">
      <img
        src={logoSrcSmall[tone]}
        srcSet={`${logoSrcSmall[tone]} 208w, ${logoSrc[tone]} 480w`}
        sizes={compact ? '104px' : '152px'}
        alt=""
        width={480}
        height={241}
        decoding="async"
        className={compact ? 'h-10 w-auto max-w-[6.5rem] sm:h-11 sm:max-w-none md:h-12' : 'h-[4.75rem] w-auto'}
      />
      <span className="sr-only">DAKH, на головну</span>
      {compact ? null : (
        <span className="mt-2 text-[0.58rem] font-medium tracking-[0.22em] uppercase text-wood">
          Вище даху тільки небо
        </span>
      )}
    </Link>
  )
}

export function Spot({ className = '' }: { className?: string }) {
  return (
    <svg viewBox="0 0 200 120" className={`pointer-events-none ${className}`} aria-hidden="true">
      <path
        d="M10 90 C40 20 90 10 140 40 C170 60 190 40 195 80 C160 110 70 130 10 90Z"
        fill="currentColor"
      />
    </svg>
  )
}
