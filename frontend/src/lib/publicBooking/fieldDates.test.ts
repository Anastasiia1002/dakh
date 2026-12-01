import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { canUseAsCheckIn, canUseAsCheckOut } from './stay'
import {
  CHECK_IN_FIRST_COPY,
  CHECK_OUT_AGAIN_COPY,
  openFieldCalendar,
  selectFieldDate,
} from './fieldDates'

const allowCheckIn = (iso: string) => canUseAsCheckIn(iso)
const isCheckoutValid = (checkIn: string, checkOut: string) => canUseAsCheckOut(checkIn, checkOut)

describe('separate check-in and check-out fields', () => {
  it('keeps 24 December when checkout becomes 26 December', () => {
    const next = selectFieldDate({
      field: 'checkOut',
      iso: '2026-12-26',
      checkIn: '2026-12-24',
      checkOut: '',
      allowCheckIn,
      isCheckoutValid,
    })
    assert.deepEqual(next, {
      checkIn: '2026-12-24',
      checkOut: '2026-12-26',
      activeField: 'checkOut',
      close: true,
      notice: '',
      monthIso: '',
    })
  })

  it('refuses 23 and 24 December as checkout after a 24 December check-in', () => {
    for (const iso of ['2026-12-23', '2026-12-24']) {
      assert.equal(canUseAsCheckOut('2026-12-24', iso), false)
      assert.equal(
        selectFieldDate({
          field: 'checkOut',
          iso,
          checkIn: '2026-12-24',
          checkOut: '2026-12-26',
          allowCheckIn,
          isCheckoutValid,
        }),
        null,
      )
    }
  })

  it('clears only checkout when its selected day is clicked again', () => {
    const next = selectFieldDate({
      field: 'checkOut',
      iso: '2026-12-26',
      checkIn: '2026-12-24',
      checkOut: '2026-12-26',
      allowCheckIn,
      isCheckoutValid,
    })
    assert.equal(next?.checkIn, '2026-12-24')
    assert.equal(next?.checkOut, '')
  })

  it('clears only check-in when its selected day is clicked again', () => {
    const next = selectFieldDate({
      field: 'checkIn',
      iso: '2026-12-24',
      checkIn: '2026-12-24',
      checkOut: '2026-12-26',
      allowCheckIn,
      isCheckoutValid,
    })
    assert.equal(next?.checkIn, '')
    assert.equal(next?.checkOut, '2026-12-26')
  })

  it('clears an invalid checkout when check-in moves past it and asks for a new departure', () => {
    const next = selectFieldDate({
      field: 'checkIn',
      iso: '2026-12-27',
      checkIn: '2026-12-24',
      checkOut: '2026-12-26',
      allowCheckIn,
      isCheckoutValid,
    })
    assert.deepEqual(next, {
      checkIn: '2026-12-27',
      checkOut: '',
      activeField: 'checkOut',
      close: false,
      notice: CHECK_OUT_AGAIN_COPY,
      monthIso: '2026-12-27',
    })
  })

  it('keeps a later checkout when check-in moves earlier', () => {
    const next = selectFieldDate({
      field: 'checkIn',
      iso: '2026-12-22',
      checkIn: '2026-12-24',
      checkOut: '2026-12-26',
      allowCheckIn,
      isCheckoutValid,
    })
    assert.equal(next?.checkIn, '2026-12-22')
    assert.equal(next?.checkOut, '2026-12-26')
    assert.equal(next?.notice, '')
  })

  it('guides an empty check-in back from the checkout field', () => {
    const opened = openFieldCalendar({
      requested: 'checkOut',
      checkIn: '',
      checkOut: '2026-12-26',
      open: false,
      activeField: 'checkOut',
    })
    assert.equal(opened.field, 'checkIn')
    assert.equal(opened.open, true)
    assert.equal(opened.notice, CHECK_IN_FIRST_COPY)
    const selected = selectFieldDate({
      field: 'checkOut',
      iso: '2026-12-28',
      checkIn: '',
      checkOut: '2026-12-26',
      allowCheckIn,
      isCheckoutValid,
    })
    assert.equal(selected?.checkIn, '')
    assert.equal(selected?.checkOut, '2026-12-26')
    assert.equal(selected?.notice, CHECK_IN_FIRST_COPY)
  })

  it('opens checkout on its own month and an empty checkout on the check-in month', () => {
    const selected = openFieldCalendar({
      requested: 'checkOut',
      checkIn: '2026-12-24',
      checkOut: '2027-01-02',
      open: false,
      activeField: 'checkIn',
    })
    assert.equal(selected.monthIso, '2027-01-02')
    const empty = openFieldCalendar({
      requested: 'checkOut',
      checkIn: '2026-12-24',
      checkOut: '',
      open: false,
      activeField: 'checkIn',
    })
    assert.equal(empty.monthIso, '2026-12-24')
    assert.equal(empty.field, 'checkOut')
  })
})
