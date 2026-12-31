import { useEffect, useState } from 'react'
import {
  APPROVED_CONTACT_FALLBACK,
  loadPublicHotelContacts,
  type ResolvedHotelContacts,
} from './publicHotelContacts'

export function usePublicHotelContacts(): ResolvedHotelContacts {
  const [contacts, setContacts] = useState<ResolvedHotelContacts>(APPROVED_CONTACT_FALLBACK)
  useEffect(() => {
    let active = true
    void loadPublicHotelContacts().then((value) => {
      if (active) setContacts(value)
    })
    return () => {
      active = false
    }
  }, [])
  return contacts
}
