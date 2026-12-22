import { useEffect, useRef, useState } from 'react'
import Lenis from 'lenis'
import { Check } from 'lucide-react'
import SiteFooter from '../components/SiteFooter'
import Seo from '../components/Seo'
import './ContactPage.css'

import heroImg from '../assets/new-images/hero-neworange.webp'

const Arrow = ({ size = 14 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
    <path d="M7 17 17 7" />
    <path d="M8 7h9v9" />
  </svg>
)

const ChannelIcon = ({ name }) => {
  const P = {
    width: 22,
    height: 22,
    viewBox: '0 0 24 24',
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth: 1.5,
    strokeLinecap: 'round',
    strokeLinejoin: 'round',
  }
  switch (name) {
    case 'email':
      return <svg {...P}><rect x="3" y="5" width="18" height="14" rx="2" /><path d="m3 7 9 6 9-6" /></svg>
    case 'clock':
      return <svg {...P}><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></svg>
    default: return null
  }
}

/* ---------- Hero ---------- */
const ContactHero = () => {
  const title = 'TALK'
  return (
    <header className="zl-banner zl-contact-banner">
      <div className="zl-banner__bg" aria-hidden="true" style={{ backgroundImage: `url(${heroImg})` }} />
      <div className="zl-banner__scrim" aria-hidden="true" />

      <div className="zl-banner__labels">
        <span>RESEARCH & COAs</span>
        <span>CUSTOM SYNTHESIS</span>
        <span>EMAIL SUPPORT</span>
        <span>REPLY IN 1H</span>
      </div>

      <h1 className="zl-banner__title" aria-label="Talk to us">
        {title.split('').map((ch, i) => (
          <span
            key={i}
            className="zl-banner__title-letter"
            style={{ animationDelay: `${600 + i * 110}ms` }}
            aria-hidden="true"
          >
            {ch}
          </span>
        ))}
        <span
          className="zl-banner__title-sub"
          style={{ animationDelay: `${600 + title.length * 110}ms` }}
          aria-hidden="true"
        >
          to us.
        </span>
      </h1>
    </header>
  )
}

/* ---------- Contact channels ---------- */
const channels = [
  {
    icon: 'email',
    label: 'research & coa',
    value: 'research@zyralabs.com',
    href: 'mailto:research@zyralabs.com',
    hint: 'CoA, batch records, HPLC traces.',
  },
  {
    icon: 'email',
    label: 'sales & wholesale',
    value: 'sales@zyralabs.com',
    href: 'mailto:sales@zyralabs.com',
    hint: 'Bulk pricing, tiered accounts, retainers.',
  },
]

const Channels = () => (
  <section className="zl-channels">
    <div className="zl-channels__head" data-reveal>
      <div className="zl-eyebrow">( 01 ) channels</div>
      <h2>Reach the <em>right</em> desk directly.</h2>
      <p>We keep the queue human. Every message goes to the right person on the first hop.</p>
    </div>
    <div className="zl-channels__grid">
      {channels.map((c, i) => (
        <a
          key={c.label}
          href={c.href}
          {...(c.external ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
          className="zl-channel"
          data-reveal
          style={{ '--reveal-delay': `${i * 80}ms` }}
        >
          <div className="zl-channel__icon">
            <ChannelIcon name={c.icon} />
          </div>
          <div className="zl-channel__body">
            <span className="zl-channel__label">{c.label}</span>
            <span className="zl-channel__value">{c.value}</span>
            <span className="zl-channel__hint">{c.hint}</span>
          </div>
          <span className="zl-channel__arrow"><Arrow /></span>
        </a>
      ))}
    </div>
  </section>
)

/* ---------- Contact form ---------- */
const topics = ['CoA request', 'Custom synthesis', 'Wholesale pricing', 'Shipping enquiry', 'Something else']

const ContactForm = () => {
  const [status, setStatus] = useState('idle')
  const [values, setValues] = useState({ name: '', email: '', company: '', topic: topics[0], message: '' })
  const [showModal, setShowModal] = useState(false)

  const onChange = (e) => setValues((v) => ({ ...v, [e.target.name]: e.target.value }))

  const onSubmit = (e) => {
    e.preventDefault()
    if (!values.name || !values.email || !values.message) return
    setStatus('sending')
    setTimeout(() => {
      setStatus('sent')
      setShowModal(true)
    }, 900)
  }

  const closeModal = () => {
    setShowModal(false)
    setStatus('idle')
    setValues({ name: '', email: '', company: '', topic: topics[0], message: '' })
  }

  useEffect(() => {
    if (!showModal) return undefined
    const prevOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const onKey = (e) => { if (e.key === 'Escape') closeModal() }
    window.addEventListener('keydown', onKey)
    return () => {
      document.body.style.overflow = prevOverflow
      window.removeEventListener('keydown', onKey)
    }
  }, [showModal])

  return (
    <section className="zl-form-block">
      <div className="zl-form-block__inner">
        <div className="zl-form-block__intro" data-reveal>
          <div className="zl-eyebrow zl-eyebrow--on-dark">( 02 ) message the lab</div>
          <h2>Send a note.<br /><em>Get a chemist</em> back.</h2>
          <p>Fill in a few details and we&apos;ll reply from the desk that&apos;s best equipped to help — usually within the hour during lab hours.</p>
          <ul className="zl-form-block__list">
            <li>
              <span className="zl-form-block__dot" /> Verified purity spec on request
            </li>
            <li>
              <span className="zl-form-block__dot" /> Documentation attached with reply
            </li>
            <li>
              <span className="zl-form-block__dot" /> No sales queue, no chatbot
            </li>
          </ul>
        </div>

        <form className="zl-form" onSubmit={onSubmit} data-reveal>
          <div className="zl-form__grid">
            <label className="zl-field">
              <span>Name</span>
              <input name="name" value={values.name} onChange={onChange} placeholder="Your full name" required autoComplete="name" />
            </label>
            <label className="zl-field">
              <span>Email</span>
              <input name="email" type="email" value={values.email} onChange={onChange} placeholder="you@lab.com" required autoComplete="email" />
            </label>
            <label className="zl-field">
              <span>Company / Institution</span>
              <input name="company" value={values.company} onChange={onChange} placeholder="Optional" autoComplete="organization" />
            </label>
            <label className="zl-field">
              <span>Topic</span>
              <div className="zl-select">
                <select name="topic" value={values.topic} onChange={onChange}>
                  {topics.map((t) => <option key={t}>{t}</option>)}
                </select>
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="m6 9 6 6 6-6" />
                </svg>
              </div>
            </label>
            <label className="zl-field zl-field--wide">
              <span>Message</span>
              <textarea name="message" rows={5} value={values.message} onChange={onChange} placeholder="Compound, quantity, timeline, anything specific we should know…" required />
            </label>
          </div>

          <div className="zl-form__foot">
            <p className="zl-form__note">Your details are used only to reply to this enquiry.</p>
            <button
              type="submit"
              className={`zl-btn zl-btn--primary zl-form__submit ${status === 'sending' ? 'is-sending' : ''} ${status === 'sent' ? 'is-sent' : ''}`}
              disabled={status !== 'idle'}
            >
              <span>
                {status === 'idle' && 'Send message'}
                {status === 'sending' && 'Sending…'}
                {status === 'sent' && 'Message sent — we\'ll reply shortly'}
              </span>
              {status !== 'sent' && <Arrow />}
            </button>
          </div>
        </form>
      </div>

      {showModal && (
        <div
          className="zl-modal"
          role="dialog"
          aria-modal="true"
          aria-labelledby="zl-contact-modal-title"
          onClick={closeModal}
        >
          <div className="zl-modal__card" onClick={(e) => e.stopPropagation()}>
            <div className="zl-modal__check" aria-hidden="true">
              <Check size={28} strokeWidth={2.4} />
            </div>
            <h2 id="zl-contact-modal-title" className="zl-modal__title">Message sent</h2>
            <p className="zl-modal__lead">
              Thanks {values.name || 'for reaching out'} — a chemist will reply to{' '}
              <span className="zl-modal__email">{values.email || 'your inbox'}</span> within the hour during lab hours.
            </p>
            <button type="button" className="zl-btn zl-btn--primary zl-modal__cta" onClick={closeModal}>
              Done
            </button>
          </div>
        </div>
      )}
    </section>
  )
}

/* ---------- Visit ---------- */
const Visit = () => (
  <section className="zl-visit">
    <div className="zl-visit__head" data-reveal>
      <div className="zl-eyebrow">( 03 ) response</div>
      <h2>What to <em>expect</em>.</h2>
      <p>Every enquiry reaches a real chemist — no ticket queue, no chatbot replies.</p>
    </div>

    <div className="zl-visit__grid">
      <aside className="zl-visit__info" data-reveal>
        <div className="zl-visit__info-card">
          <div className="zl-visit__info-icon"><ChannelIcon name="clock" /></div>
          <div>
            <h4>Response time</h4>
            <p>
              We reply to every enquiry within one business day.<br />
              Verified research clients can request a direct line to a chemist.
            </p>
          </div>
        </div>
      </aside>
    </div>
  </section>
)

/* ---------- Reveal + Lenis ---------- */
function useReveal(rootRef) {
  useEffect(() => {
    const root = rootRef.current
    if (!root) return undefined
    const els = [...root.querySelectorAll('[data-reveal]')]
    els.forEach((el) => {
      const r = el.getBoundingClientRect()
      if (r.top > window.innerHeight - 80) el.classList.add('zl-reveal-pre')
    })
    if (!('IntersectionObserver' in window)) {
      els.forEach((el) => el.classList.remove('zl-reveal-pre'))
      return undefined
    }
    const io = new IntersectionObserver(
      (entries) => {
        let batch = 0
        entries.forEach((e) => {
          if (!e.isIntersecting) return
          const el = e.target
          io.unobserve(el)
          if (!el.classList.contains('zl-reveal-pre')) return
          // Items entering together cascade in, unless they set their own delay.
          if (!el.style.getPropertyValue('--reveal-delay')) el.style.setProperty('--reveal-delay', `${batch * 80}ms`)
          batch += 1
          el.classList.add('zl-reveal-in')
          el.classList.remove('zl-reveal-pre')
          setTimeout(() => el.classList.remove('zl-reveal-in'), 1800)
        })
      },
      { threshold: 0, rootMargin: '0px' },
    )
    els.forEach((el) => io.observe(el))
    return () => io.disconnect()
  }, [rootRef])
}

function ContactPage() {
  const rootRef = useRef(null)

  useEffect(() => {
    if ('scrollRestoration' in window.history) {
      window.history.scrollRestoration = 'manual'
    }
    window.scrollTo(0, 0)
  }, [])

  useEffect(() => {
    const lenis = new Lenis({
      duration: 1.1,
      easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      smoothWheel: true,
    })
    let rafId
    const raf = (time) => {
      lenis.raf(time)
      rafId = requestAnimationFrame(raf)
    }
    rafId = requestAnimationFrame(raf)
    return () => {
      cancelAnimationFrame(rafId)
      lenis.destroy()
    }
  }, [])

  useReveal(rootRef)

  return (
    <div className="zl-page zl-contact" ref={rootRef}>
      <Seo
        title="Contact"
        path="/contact"
        description="Get in touch with Zyra Labs — request a certificate of analysis, ask about batch testing, or reach our research and sales teams by email."
      />
      <ContactHero />
      <Channels />
      <ContactForm />
      <Visit />
      <SiteFooter />
    </div>
  )
}

export default ContactPage
