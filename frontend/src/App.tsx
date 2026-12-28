import { lazy } from 'react'
import { Navigate, Route, Routes, useLocation } from 'react-router-dom'
import { Layout } from './components/Layout'
import { catalogRedirect } from './lib/catalog/routes'
import { PUBLIC_OFFER_DOCUMENT, PUBLIC_OFFER_PATH, publicOfferPublished } from './lib/publicOffer'
import { BookingPage } from './pages/BookingPage'
import { HomePage } from './pages/HomePage'
import { PublicOfferPage } from './pages/PublicOfferPage'

const AboutPage = lazy(async () => ({ default: (await import('./pages/AboutPage')).AboutPage }))
const HotelPage = lazy(async () => ({ default: (await import('./pages/HotelPage')).HotelPage }))
const ConfirmationPage = lazy(async () => ({ default: (await import('./pages/ConfirmationPage')).ConfirmationPage }))
const ContactPage = lazy(async () => ({ default: (await import('./pages/ContactPage')).ContactPage }))
const MenuPage = lazy(async () => ({ default: (await import('./pages/MenuPage')).MenuPage }))
const MyBookingPage = lazy(async () => ({ default: (await import('./pages/MyBookingPage')).MyBookingPage }))
const RoomPage = lazy(async () => ({ default: (await import('./pages/RoomPage')).RoomPage }))
const ReviewInvitationPage = lazy(async () => ({ default: (await import('./pages/ReviewInvitationPage')).ReviewInvitationPage }))
const NotFoundPage = lazy(async () => ({ default: (await import('./pages/NotFoundPage')).NotFoundPage }))

function LegacyRedirect() {
  const location = useLocation()
  return <Navigate to={catalogRedirect(location.pathname) ?? '/rooms'} replace />
}

export default function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route path="/" element={<HomePage />} />
        <Route path="/rooms" element={<HotelPage category="rooms" />} />
        <Route path="/rooms/:slug" element={<RoomPage category="rooms" />} />
        <Route path="/houses" element={<HotelPage category="houses" />} />
        <Route path="/houses/:slug" element={<RoomPage category="houses" />} />
        <Route path="/hotel" element={<Navigate to="/rooms" replace />} />
        <Route path="/hotel/:slug" element={<LegacyRedirect />} />
        <Route path="/sunny-park" element={<Navigate to="/houses" replace />} />
        <Route path="/sunny-park/:slug" element={<LegacyRedirect />} />
        <Route path="/gotel" element={<Navigate to="/rooms" replace />} />
        <Route path="/gotel/:slug" element={<LegacyRedirect />} />
        <Route path="/restoran" element={<Navigate to="/menu" replace />} />
        <Route path="/menu" element={<MenuPage />} />
        <Route path="/pro-nas" element={<AboutPage />} />
        <Route path="/bronuvannya/pidtverdzhennya/:token" element={<ConfirmationPage />} />
        <Route path="/bronuvannya/pidtverdzhennya" element={<ConfirmationPage />} />
        <Route path="/bronuvannya" element={<BookingPage />} />
        <Route path="/moie-bronyuvannya" element={<MyBookingPage />} />
        <Route path="/my-booking" element={<Navigate to="/moie-bronyuvannya" replace />} />
        <Route path="/kontakty" element={<ContactPage />} />
        <Route path="/review/:token" element={<ReviewInvitationPage />} />
        {publicOfferPublished(PUBLIC_OFFER_DOCUMENT) ? (
          <Route path={PUBLIC_OFFER_PATH} element={<PublicOfferPage document={PUBLIC_OFFER_DOCUMENT} />} />
        ) : null}
        {publicOfferPublished(PUBLIC_OFFER_DOCUMENT) ? (
          <Route path={`${PUBLIC_OFFER_PATH}/`} element={<PublicOfferPage document={PUBLIC_OFFER_DOCUMENT} />} />
        ) : null}
        <Route path="/prozhivannya" element={<Navigate to="/rooms" replace />} />
        <Route path="/prozhivannya/:slug" element={<Navigate to="/rooms" replace />} />
        <Route path="/spa" element={<Navigate to="/menu" replace />} />
        <Route path="*" element={<NotFoundPage />} />
      </Route>
    </Routes>
  )
}
