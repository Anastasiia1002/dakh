export type ActiveDateField = 'checkIn' | 'checkOut'

export const CHECK_IN_FIRST_COPY = 'Спочатку оберіть дату заїзду'
export const CHECK_OUT_AGAIN_COPY = 'Оберіть нову дату виїзду'

export type FieldCalendarIntent = {
  field: ActiveDateField
  open: boolean
  notice: string
  /** Date whose month to show. Empty means the current month. */
  monthIso: string
}

export function openFieldCalendar(input: {
  requested: ActiveDateField
  checkIn: string
  checkOut: string
  open: boolean
  activeField: ActiveDateField
}): FieldCalendarIntent {
  if (input.requested === 'checkOut' && !input.checkIn) {
    return {
      field: 'checkIn',
      open: true,
      notice: CHECK_IN_FIRST_COPY,
      monthIso: '',
    }
  }
  if (input.open && input.activeField === input.requested) {
    return { field: input.requested, open: false, notice: '', monthIso: '' }
  }
  if (input.requested === 'checkIn') {
    return { field: 'checkIn', open: true, notice: '', monthIso: input.checkIn }
  }
  return {
    field: 'checkOut',
    open: true,
    notice: '',
    monthIso: input.checkOut || input.checkIn,
  }
}

export type FieldDateSelection = {
  checkIn: string
  checkOut: string
  activeField: ActiveDateField
  close: boolean
  notice: string
  monthIso: string
}

export function selectFieldDate(input: {
  field: ActiveDateField
  iso: string
  checkIn: string
  checkOut: string
  allowCheckIn: (iso: string) => boolean
  isCheckoutValid: (checkIn: string, checkOut: string) => boolean
}): FieldDateSelection | null {
  if (input.field === 'checkIn') {
    if (input.iso === input.checkIn) {
      return {
        checkIn: '',
        checkOut: input.checkOut,
        activeField: 'checkIn',
        close: true,
        notice: '',
        monthIso: '',
      }
    }
    if (!input.allowCheckIn(input.iso)) return null
    if (input.checkOut && !input.isCheckoutValid(input.iso, input.checkOut)) {
      return {
        checkIn: input.iso,
        checkOut: '',
        activeField: 'checkOut',
        close: false,
        notice: CHECK_OUT_AGAIN_COPY,
        monthIso: input.iso,
      }
    }
    return {
      checkIn: input.iso,
      checkOut: input.checkOut,
      activeField: 'checkIn',
      close: true,
      notice: '',
      monthIso: '',
    }
  }

  if (!input.checkIn) {
    return {
      checkIn: input.checkIn,
      checkOut: input.checkOut,
      activeField: 'checkIn',
      close: false,
      notice: CHECK_IN_FIRST_COPY,
      monthIso: '',
    }
  }
  if (input.iso === input.checkIn) return null
  if (input.iso === input.checkOut) {
    return {
      checkIn: input.checkIn,
      checkOut: '',
      activeField: 'checkOut',
      close: true,
      notice: '',
      monthIso: '',
    }
  }
  if (!input.isCheckoutValid(input.checkIn, input.iso)) return null
  return {
    checkIn: input.checkIn,
    checkOut: input.iso,
    activeField: 'checkOut',
    close: true,
    notice: '',
    monthIso: '',
  }
}
