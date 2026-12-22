import { Suspense, lazy, startTransition, useEffect, useState } from 'react'
import { Routes, Route, useLocation } from 'react-router-dom'
import Header from './components/Header'
import ResellerModal from './components/ResellerModal'
import './App.css'

/* Route-level code splitting.
   Each page is its own async chunk, so the initial load only ships the landing
   route (Deals) + shared chrome instead of all 14 pages. React.lazy + Suspense
   streams the rest on navigation. The landing route is imported statically
   because it is the most common entry point and its LCP shouldn't wait on a
   second network round-trip. */
import Deals from './pages/Deals'

const ProductDetail = lazy(() => import('./pages/ProductDetail'))
const Cart = lazy(() => import('./pages/Cart'))
const Wishlist = lazy(() => import('./pages/Wishlist'))
const Checkout = lazy(() => import('./pages/Checkout'))
const OrderConfirmation = lazy(() => import('./pages/OrderConfirmation'))
const Signin = lazy(() => import('./pages/Signin'))
const ForgotPassword = lazy(() => import('./pages/ForgotPassword'))
const ResetPassword = lazy(() => import('./pages/ResetPassword'))
const Orders = lazy(() => import('./pages/Orders'))
const TrackOrder = lazy(() => import('./pages/TrackOrder'))
const PaymentCapture = lazy(() => import('./pages/PaymentCapture'))
const About = lazy(() => import('./pages/About'))
const ServicesPage = lazy(() => import('./pages/ServicesPage'))
const ContactPage = lazy(() => import('./pages/ContactPage'))
const PressRelease = lazy(() => import('./pages/PressRelease'))
const RefundPolicy = lazy(() => import('./pages/RefundPolicy'))
const ShippingPolicy = lazy(() => import('./pages/ShippingPolicy'))
const PrivacyPolicy = lazy(() => import('./pages/PrivacyPolicy'))
const TermsOfService = lazy(() => import('./pages/TermsOfService'))

/* Page-to-page transition, in the same spirit as the reseller modal: the
   current page eases out, the scroll resets while nothing is on screen, then
   the new page rises and comes into focus. While the old page is leaving, the
   router keeps rendering it (`shown`); changes within the same page (search,
   state) render straight away. Reduced motion skips the exit wait. */
const ROUTE_EXIT_MS = 340

function usePageTransition() {
  const location = useLocation()
  const [shown, setShown] = useState(location)
  const leaving = location.pathname !== shown.pathname
  const view = leaving ? shown : location

  useEffect(() => {
    if (location.pathname === shown.pathname) return undefined
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    /* A transition, so if the next page's code is still loading React keeps
       the faded-out old page in place instead of flashing the fallback; the
       new page then rises in as soon as it is ready. */
    const timer = window.setTimeout(
      () => startTransition(() => setShown(location)),
      reduce ? 0 : ROUTE_EXIT_MS,
    )
    return () => window.clearTimeout(timer)
  }, [location, shown.pathname])

  /* Reset scroll to the top when the new page goes on screen, so each page
     opens at its hero. Skipped when a route was entered with
     location.state.scrollTo, so the landing route can honor a cross-page
     anchor jump instead. */
  const { pathname: viewPath, state: viewState } = view
  useEffect(() => {
    if (viewState && viewState.scrollTo) return
    window.scrollTo({ top: 0, left: 0, behavior: 'instant' })
  }, [viewPath, viewState])

  return { view, leaving }
}

/* Minimal, brand-toned fallback shown while a route chunk loads.
   Deliberately empty of layout so it never causes a visible flash on
   fast connections; the dark background matches the app shell. */
function RouteFallback() {
  return <div className="route-fallback" role="status" aria-live="polite" aria-label="Loading" />
}

/* Some routes (auth screens) intentionally render without the site chrome
   — no header, no default main padding — for a focused, distraction-free UI. */
const CHROMELESS_ROUTES = new Set(['/signin', '/forgot-password', '/reset-password'])

/* Pages that open like the reseller modal's bottom sheet on phones: they
   slide up over the page and slide back down when left (see index.css). */
const SHEET_ROUTES = new Set(['/cart', '/wishlist'])

function App() {
  const { view, leaving } = usePageTransition()
  const chromeless = CHROMELESS_ROUTES.has(view.pathname)

  return (
    <div className="app">
      <a className="skip-link" href="#main-content">Skip to main content</a>
      {!chromeless && <Header />}
      {!chromeless && <ResellerModal />}
      <main id="main-content" className={`main ${chromeless ? 'main--bare' : ''}`}>
        <Suspense fallback={<RouteFallback />}>
          <div
            key={view.pathname}
            className={`route-view${SHEET_ROUTES.has(view.pathname) ? ' route-view--sheet' : ''}${leaving ? ' is-leaving' : ''}`}
          >
          <Routes location={view}>
            <Route path="/" element={<Deals />} />
            <Route path="/about" element={<About />} />
            <Route path="/services" element={<ServicesPage />} />
            <Route path="/contact" element={<ContactPage />} />
            <Route path="/product/:id" element={<ProductDetail />} />
            <Route path="/cart" element={<Cart />} />
            <Route path="/wishlist" element={<Wishlist />} />
            <Route path="/checkout" element={<Checkout />} />
            <Route path="/order-confirmation" element={<OrderConfirmation />} />
            <Route path="/signin" element={<Signin />} />
            <Route path="/forgot-password" element={<ForgotPassword />} />
            <Route path="/reset-password" element={<ResetPassword />} />
            <Route path="/orders" element={<Orders />} />
            <Route path="/track-order" element={<TrackOrder />} />
            <Route path="/payment-capture/:token" element={<PaymentCapture />} />
            <Route path="/press-release" element={<PressRelease />} />
            <Route path="/refund-policy" element={<RefundPolicy />} />
            <Route path="/shipping-policy" element={<ShippingPolicy />} />
            <Route path="/privacy-policy" element={<PrivacyPolicy />} />
            <Route path="/terms-of-service" element={<TermsOfService />} />
            <Route path="*" element={<Deals />} />
          </Routes>
          </div>
        </Suspense>
      </main>
    </div>
  )
}

export default App
