import { useCallback, useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { ArrowRight, ArrowUpRight, FlaskConical, ShieldCheck, Snowflake, X } from 'lucide-react'
import resellerImg from '../assets/new-images/reseller-modal.webp'
import './ResellerModal.css'

/* "Authorised reseller" welcome modal.
   Opens once per visitor: on the first visit, a moment after the first paint.
   A flag in localStorage stops it reopening on refreshes and later visits.
   It is mounted once in App, so moving between pages does not reopen it. */

const OPEN_DELAY_MS = 1600
const SEEN_KEY = 'zyra:reseller-modal-seen'

/* Storage can throw (private mode, blocked cookies): treat that as unseen
   for reading and ignore it for writing. */
const hasSeen = () => {
  try {
    return window.localStorage.getItem(SEEN_KEY) === '1'
  } catch {
    return false
  }
}
const markSeen = () => {
  try {
    window.localStorage.setItem(SEEN_KEY, '1')
  } catch {
    /* nothing to do */
  }
}
const VERIFY_URL =
  'https://verify.janoshik.com/tests/163216-ALLUVI_RETATRUTIDE_40MG_KIT_TU3SQLQB9ZDQ'

const TRUST_POINTS = [
  { Icon: ShieldCheck, title: 'Genuine Alluvi batches', note: 'Supplied direct through our partnership' },
  { Icon: FlaskConical, title: 'Janoshik verified', note: 'Independent HPLC and MS on every lot' },
  { Icon: Snowflake, title: 'Sealed and shipped cold', note: 'Tamper-evident, temperature-kept' },
]

const FOCUSABLE = 'a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])'

const ResellerModal = () => {
  const [open, setOpen] = useState(false)
  const [closing, setClosing] = useState(false)
  const dialogRef = useRef(null)
  const lastFocusRef = useRef(null)
  const navigate = useNavigate()

  useEffect(() => {
    if (hasSeen()) return undefined
    const timer = window.setTimeout(() => {
      markSeen()
      setOpen(true)
    }, OPEN_DELAY_MS)
    return () => window.clearTimeout(timer)
  }, [])

  const close = useCallback(() => {
    setClosing(true)
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    window.setTimeout(() => {
      setOpen(false)
      setClosing(false)
    }, reduce ? 0 : 380)
  }, [])

  /* Lock page scroll, move focus in, trap Tab, close on Escape. */
  useEffect(() => {
    if (!open) return undefined
    lastFocusRef.current = document.activeElement
    const root = document.documentElement
    const prevOverflow = root.style.overflow
    root.style.overflow = 'hidden'
    /* Focus the dialog itself so no button looks pre-selected; Tab then
       moves into it. */
    dialogRef.current?.focus({ preventScroll: true })

    const onKey = (event) => {
      if (event.key === 'Escape') {
        event.preventDefault()
        close()
        return
      }
      if (event.key !== 'Tab' || !dialogRef.current) return
      const items = [...dialogRef.current.querySelectorAll(FOCUSABLE)]
      if (!items.length) return
      const first = items[0]
      const last = items[items.length - 1]
      const active = document.activeElement
      if (event.shiftKey && (active === first || active === dialogRef.current)) {
        event.preventDefault()
        last.focus()
      } else if (!event.shiftKey && active === last) {
        event.preventDefault()
        first.focus()
      }
    }
    document.addEventListener('keydown', onKey)

    return () => {
      document.removeEventListener('keydown', onKey)
      root.style.overflow = prevOverflow
      lastFocusRef.current?.focus?.({ preventScroll: true })
    }
  }, [open, close])

  const shopRange = () => {
    close()
    navigate('/', { state: { scrollTo: 'services' } })
  }

  if (!open) return null

  return (
    <div
      className={`rsm ${closing ? 'is-closing' : ''}`}
      data-lenis-prevent
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) close()
      }}
    >
      <div
        ref={dialogRef}
        className="rsm__dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby="rsm-title"
        aria-describedby="rsm-desc"
        tabIndex={-1}
      >
        <button type="button" className="rsm__close" onClick={close} aria-label="Close">
          <X size={18} strokeWidth={2.2} />
        </button>

        <figure className="rsm__media">
          <img src={resellerImg} alt="Smiling model pointing at an Alluvi Retatrutide pen" />
          <figcaption className="rsm__chip">
            <span className="rsm__chip-dot" aria-hidden="true" />
            <span>
              <strong>≥99% purity</strong>
              <small>Independently verified</small>
            </span>
          </figcaption>
        </figure>

        <div className="rsm__body">
          <p className="rsm__eyebrow">
            <span aria-hidden="true" className="rsm__eyebrow-line" />
            Official partner
          </p>

          <p className="rsm__brand" aria-label="Alluvi Healthcare">
            <span className="rsm__brand-name">ALLUVI<sup>®</sup></span>
            <span className="rsm__brand-sub">Healthcare</span>
          </p>

          <h2 id="rsm-title" className="rsm__title">
            Authorised reseller of <em>Alluvi</em> biohacking products.
          </h2>

          <p id="rsm-desc" className="rsm__text">
            Every pen on this site is a genuine Alluvi Healthcare kit, supplied through our authorised
            partnership, batch-verified by Janoshik Analytical and shipped sealed and cold.
          </p>

          <ul className="rsm__trust">
            {TRUST_POINTS.map(({ Icon, title, note }) => (
              <li key={title}>
                <span className="rsm__trust-icon" aria-hidden="true">
                  <Icon size={17} strokeWidth={2} />
                </span>
                <span>
                  <strong>{title}</strong>
                  <small>{note}</small>
                </span>
              </li>
            ))}
          </ul>

          <div className="rsm__actions">
            <button type="button" className="rsm__btn rsm__btn--primary" onClick={shopRange}>
              Shop the range
              <ArrowRight size={17} aria-hidden="true" />
            </button>
            <a
              className="rsm__btn rsm__btn--ghost"
              href={VERIFY_URL}
              target="_blank"
              rel="noopener noreferrer"
              onClick={close}
            >
              Verify a seal
              <ArrowUpRight size={17} aria-hidden="true" />
            </a>
          </div>

          <p className="rsm__fine">For research use only. Not for human or veterinary use.</p>
        </div>
      </div>
    </div>
  )
}

export default ResellerModal
