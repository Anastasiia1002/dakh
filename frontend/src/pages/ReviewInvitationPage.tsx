import { useEffect, useId, useState } from 'react'
import { useParams } from 'react-router-dom'
import { PAGE_SHELL } from '../lib/layout'
import { siteBtnPrimary, siteField, sitePanel } from '../lib/siteChrome'
import { loadInvitation, submitInvitation } from '../lib/reviews/client'
import {
  ReviewApiError,
  criterionLabel,
  isInvitationToken,
  missingCriteria,
  ratingsInScale,
  submissionFailure,
  type InvitationView,
} from '../lib/reviews/contract'

type Phase =
  | { kind: 'loading' }
  | { kind: 'invalid' }
  | { kind: 'network'; invitation: InvitationView | null }
  | { kind: 'closed'; invitation: InvitationView }
  | { kind: 'form'; invitation: InvitationView }
  | { kind: 'submitting'; invitation: InvitationView }
  | { kind: 'validation'; invitation: InvitationView; message: string }
  | { kind: 'done' }

export function ReviewInvitationPage() {
  const { token = '' } = useParams()
  return <ReviewInvitation key={token} token={token} />
}

function ReviewInvitation({ token }: { token: string }) {
  const tokenValid = isInvitationToken(token)
  const [phase, setPhase] = useState<Phase>(tokenValid ? { kind: 'loading' } : { kind: 'invalid' })
  const [selected, setSelected] = useState<Map<string, number>>(new Map())
  const [comment, setComment] = useState('')

  useEffect(() => {
    const meta = document.createElement('meta')
    meta.name = 'referrer'
    meta.content = 'no-referrer'
    document.head.appendChild(meta)
    return () => meta.remove()
  }, [])

  useEffect(() => {
    if (!tokenValid) return
    let cancelled = false
    loadInvitation(token).then(
      (invitation) => {
        if (!cancelled) setPhase(phaseFor(invitation))
      },
      (error: unknown) => {
        if (!cancelled) setPhase(failurePhase(error, null))
      },
    )
    return () => {
      cancelled = true
    }
  }, [token, tokenValid])

  async function retryLoad() {
    if (!isInvitationToken(token)) {
      setPhase({ kind: 'invalid' })
      return
    }
    setPhase({ kind: 'loading' })
    try {
      setPhase(phaseFor(await loadInvitation(token)))
    } catch (error) {
      setPhase(failurePhase(error, null))
    }
  }

  async function submit(invitation: InvitationView) {
    const questionnaire = invitation.questionnaire
    if (!questionnaire) return
    if (comment.trim().length > 4000) {
      setPhase({ kind: 'validation', invitation, message: 'Коментар довший за 4000 символів.' })
      return
    }
    const missing = missingCriteria(questionnaire, selected)
    if (missing.length > 0 || !ratingsInScale(questionnaire, selected)) {
      setPhase({
        kind: 'validation',
        invitation,
        message: 'Оберіть оцінку для кожного пункту. Жодна оцінка не вибрана наперед.',
      })
      return
    }
    const ratings = questionnaire.criteria.map((criterion) => ({ criterion, value: selected.get(criterion) ?? 0 }))
    setPhase({ kind: 'submitting', invitation })
    try {
      await submitInvitation(token, ratings, comment)
      setPhase({ kind: 'done' })
    } catch (error) {
      const outcome = error instanceof ReviewApiError ? submissionFailure(error.status, error.code) : 'network'
      if (outcome === 'already') {
        setPhase({ kind: 'closed', invitation: { ...invitation, state: 'COMPLETED', completed: true } })
        return
      }
      if (outcome === 'closed') {
        setPhase({ kind: 'closed', invitation })
        return
      }
      if (outcome === 'validation' && error instanceof ReviewApiError) {
        setPhase({ kind: 'validation', invitation, message: validationCopy(error.code) })
        return
      }
      setPhase(failurePhase(error, invitation))
    }
  }

  return (
    <section className={`py-16 md:py-24 ${PAGE_SHELL}`}>
      <div className={`mx-auto max-w-xl ${sitePanel}`}>
        <p className="kicker text-clay">DAKH</p>
        <h1 className="mt-2 font-display text-4xl leading-tight text-wood md:text-5xl">Ваш відгук</h1>
        {phase.kind === 'loading' ? <p className="mt-6 text-wood/80" aria-busy="true">Відкриваємо запрошення…</p> : null}
        {phase.kind === 'invalid' ? <ClosedCopy title="Посилання недійсне." body="Перевірте адресу з листа. Нове посилання може надіслати команда DAKH." /> : null}
        {phase.kind === 'network' ? (
          <ClosedCopy
            title="Не вдалося з’єднатися."
            body="Спробуйте ще раз. Повторне надсилання того самого відгуку не створює другий запис."
            action="Спробувати ще раз"
            onAction={() => void (phase.invitation ? submit(phase.invitation) : retryLoad())}
          />
        ) : null}
        {phase.kind === 'closed' ? <ClosedCopy title={closedTitle(phase.invitation)} body={closedBody(phase.invitation)} /> : null}
        {phase.kind === 'done' ? (
          <ClosedCopy title="Дякуємо." body="Відгук надіслано. Він з’явиться на сайті після перегляду командою DAKH." />
        ) : null}
        {phase.kind === 'form' || phase.kind === 'validation' || phase.kind === 'submitting' ? (
          <ReviewForm
            invitation={phase.invitation}
            selected={selected}
            comment={comment}
            message={phase.kind === 'validation' ? phase.message : null}
            pending={phase.kind === 'submitting'}
            onSelect={(criterion, value) => {
              setSelected((current) => new Map(current).set(criterion, value))
            }}
            onComment={setComment}
            onSubmit={() => void submit(phase.invitation)}
          />
        ) : null}
      </div>
    </section>
  )
}

function ReviewForm({
  invitation,
  selected,
  comment,
  message,
  pending,
  onSelect,
  onComment,
  onSubmit,
}: {
  invitation: InvitationView
  selected: ReadonlyMap<string, number>
  comment: string
  message: string | null
  pending: boolean
  onSelect: (criterion: string, value: number) => void
  onComment: (value: string) => void
  onSubmit: () => void
}) {
  const questionnaire = invitation.questionnaire
  const commentId = useId()
  if (!questionnaire) return null
  return (
    <form
      className="mt-6 space-y-8"
      onSubmit={(event) => {
        event.preventDefault()
        onSubmit()
      }}
    >
      <p className="text-[0.95rem] leading-relaxed text-wood/80">{intro(invitation)}</p>
      {questionnaire.criteria.map((criterion) => (
        <RatingScale
          key={criterion}
          label={criterionLabel(criterion)}
          min={questionnaire.scaleMin}
          max={questionnaire.scaleMax}
          value={selected.get(criterion) ?? null}
          onChange={(value) => onSelect(criterion, value)}
        />
      ))}
      <div>
        <label htmlFor={commentId} className="text-sm font-medium text-wood">
          Коментар, якщо хочете
        </label>
        <textarea
          id={commentId}
          value={comment}
          maxLength={4000}
          rows={4}
          className={`${siteField} mt-2`}
          onChange={(event) => onComment(event.target.value)}
        />
      </div>
      {message ? (
        <p className="text-sm text-clay" role="alert">
          {message}
        </p>
      ) : null}
      <button type="submit" className={siteBtnPrimary} disabled={pending}>
        {pending ? 'Надсилаємо…' : 'Надіслати відгук'}
      </button>
    </form>
  )
}

function RatingScale({
  label,
  min,
  max,
  value,
  onChange,
}: {
  label: string
  min: number
  max: number
  value: number | null
  onChange: (value: number) => void
}) {
  const values = Array.from({ length: max - min + 1 }, (_, index) => min + index)
  return (
    <fieldset>
      <legend className="text-sm font-medium text-wood">{label}</legend>
      <p className="mt-1 text-xs text-wood/60">
        Від {min} до {max}. Нічого не вибрано, доки не натиснете.
      </p>
      <div className="mt-3 flex flex-wrap gap-2">
        {values.map((score) => {
          const checked = value === score
          return (
            <label
              key={score}
              className={`inline-flex min-h-11 min-w-11 cursor-pointer items-center justify-center rounded-full border px-3 text-sm font-medium has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-wood ${
                checked ? 'border-clay bg-clay text-linen' : 'border-wood/15 bg-linen text-wood'
              }`}
            >
              <input
                type="radio"
                className="sr-only"
                name={label}
                value={score}
                checked={checked}
                aria-label={`${label}: ${score}`}
                onChange={() => onChange(score)}
              />
              {score}
            </label>
          )
        })}
      </div>
    </fieldset>
  )
}

function ClosedCopy({
  title,
  body,
  action,
  onAction,
}: {
  title: string
  body: string
  action?: string
  onAction?: () => void
}) {
  return (
    <div className="mt-6 space-y-4">
      <p className="text-lg text-wood">{title}</p>
      <p className="text-sm leading-relaxed text-wood/75">{body}</p>
      {action && onAction ? (
        <button type="button" className={siteBtnPrimary} onClick={onAction}>
          {action}
        </button>
      ) : null}
    </div>
  )
}

function phaseFor(invitation: InvitationView): Phase {
  if (invitation.state === 'OPEN' && invitation.questionnaire) return { kind: 'form', invitation }
  return { kind: 'closed', invitation }
}

function failurePhase(error: unknown, invitation: InvitationView | null): Phase {
  if (error instanceof ReviewApiError && (error.status === 404 || error.code === 'INVITATION_NOT_FOUND')) {
    return { kind: 'invalid' }
  }
  return { kind: 'network', invitation }
}

function intro(invitation: InvitationView) {
  if (invitation.contextKind === 'restaurant-visit') {
    return 'Розкажіть, як минув візит до ресторану. Оцінки зберігає сервер.'
  }
  return 'Розкажіть, як минуло перебування. Оцінки зберігає сервер.'
}

function closedTitle(invitation: InvitationView) {
  if (invitation.state === 'COMPLETED' || invitation.completed) return 'Відгук уже надіслано.'
  if (invitation.state === 'EXPIRED') return 'Час запрошення минув.'
  if (invitation.state === 'REVOKED') return 'Запрошення відкликано.'
  return 'Запрошення закрите.'
}

function closedBody(invitation: InvitationView) {
  if (invitation.state === 'COMPLETED' || invitation.completed) return 'Повторно надсилати його не потрібно.'
  if (invitation.state === 'EXPIRED') return 'Посилання більше не приймає новий відгук.'
  if (invitation.state === 'REVOKED') return 'Це посилання більше не діє.'
  return 'Нове запрошення, якщо воно потрібне, надішле команда DAKH.'
}

function validationCopy(code: string) {
  if (code === 'COMMENT_TOO_LONG') return 'Коментар довший за 4000 символів.'
  if (code === 'INCOMPLETE_RATINGS') return 'Потрібна оцінка для кожного пункту.'
  if (code === 'INVALID_RATING' || code === 'INVALID_CRITERION') return 'Оцінка не входить у шкалу цього запрошення.'
  return 'Перевірте оцінки і спробуйте ще раз.'
}
