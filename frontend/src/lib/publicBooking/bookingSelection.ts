export type RoomListStatus = 'idle' | 'loading' | 'ready' | 'empty' | 'error'
export type RoomPlace = 'room' | 'house'

export const ROOM_SELECTION_HEADING: Record<RoomPlace, string> = {
  room: 'Оберіть помешкання',
  house: 'Оберіть помешкання',
}

export const ROOM_SELECTION_INSTRUCTION = 'Одне помешкання. Обране підсвічується.'

export const COTTAGE_EMPTY_COPY =
  'На обрані дати немає доступних пропозицій для будиночків. Спробуйте інший період.'

export const COTTAGE_CAPACITY_EMPTY_COPY =
  'На обрані дати немає будиночків, які вміщують стільки дорослих. Спробуйте зменшити кількість гостей.'

export function cottageEmptyCopy(input: { adults: number; cottages: readonly { maxGuests: number }[] }) {
  const published = input.cottages
  if (published.length > 0 && published.every((cottage) => cottage.maxGuests < input.adults)) {
    return COTTAGE_CAPACITY_EMPTY_COPY
  }
  return COTTAGE_EMPTY_COPY
}

export type RoomListPresentation = {
  state: 'need-dates' | 'loading' | 'error' | 'empty' | 'ready'
  message: string
}

export function roomListPresentation(input: {
  searchable: boolean
  status: RoomListStatus
  error: string
  place: RoomPlace
}): RoomListPresentation {
  if (!input.searchable) {
    return {
      state: 'need-dates',
      message: 'Оберіть дати заїзду й виїзду, щоб побачити вільні помешкання.',
    }
  }
  if (input.status === 'loading' || input.status === 'idle') {
    return {
      state: 'loading',
      message: 'Шукаємо вільні помешкання…',
    }
  }
  if (input.status === 'error') {
    return {
      state: 'error',
      message: input.error || 'Не вдалося завантажити вільні помешкання.',
    }
  }
  if (input.status === 'empty') {
    return {
      state: 'empty',
      message:
        input.place === 'house'
          ? COTTAGE_EMPTY_COPY
          : 'На обрані дати немає доступних пропозицій. Спробуйте інший період.',
    }
  }
  return { state: 'ready', message: '' }
}

export function roomOptionFrame(selected: boolean) {
  return selected
    ? 'border-2 border-clay bg-linen shadow-[0_16px_36px_rgba(91,56,43,0.12)]'
    : 'border border-wood/15 bg-linen hover:border-clay/50'
}

export function roomOptionMark(selected: boolean) {
  return selected ? 'Обрано' : 'Обрати'
}

export function bookableAvailabilityRooms<T extends { kind: 'ROOM' | 'COTTAGE'; availableCount: number; maxGuests: number }>(
  rooms: readonly T[],
  adults: number,
  accepts: (room: T, adults: number) => boolean,
) {
  return rooms.filter((room) => room.availableCount > 0 && accepts(room, adults))
}

export function groupAvailabilityRooms<T extends { kind: 'ROOM' | 'COTTAGE' }>(rooms: readonly T[]) {
  return {
    rooms: rooms.filter((room) => room.kind === 'ROOM'),
    houses: rooms.filter((room) => room.kind === 'COTTAGE'),
  }
}

export function bookingSubmitBlockReason(input: {
  bookingEnabled: boolean
  step: string
  busy: boolean
  searchable: boolean
  roomSelected: boolean
  availabilityStatus: RoomListStatus
  quoteStatus: RoomListStatus
  quoteReady: boolean
  guestValid: boolean
  roomRejected: boolean
  roomMissing: boolean
  detail?: string
}): string | null {
  if (!input.bookingEnabled || input.step !== 'collect') return null
  if (input.busy) return 'Надсилаємо заявку…'
  if (input.roomRejected || input.roomMissing) {
    return 'Це помешкання не підтверджене для цих дат. Оберіть інші дати або інше помешкання.'
  }
  if (!input.searchable) return 'Спочатку оберіть дати заїзду й виїзду.'
  if (input.availabilityStatus === 'loading' || input.quoteStatus === 'loading') {
    return 'Рахуємо суму. Натисніть «Забронювати» — надішлемо заявку після відповіді сервера.'
  }
  if (input.availabilityStatus === 'error' || input.quoteStatus === 'error') {
    const detail = input.detail?.trim()
    return detail || 'Заявку не можна надіслати, доки сервер не підтвердить наявність і суму.'
  }
  if (!input.roomSelected) return 'Оберіть помешкання у списку. Без вибору кнопку надсилання вимкнено.'
  if (!input.quoteReady) return 'Розрахунок ще не готовий або застарів. Нову суму запитає сервер.'
  if (!input.guestValid) return 'Заповніть ім’я, телефон і пошту, щоб увімкнути надсилання.'
  return null
}
