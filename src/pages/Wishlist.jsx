import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Check, Heart, ShoppingBag, X } from 'lucide-react'
import { useCart } from '../context/cart-context'
import { useWishlist } from '../context/wishlist-context'
import { getProductById } from './dealsProducts'
import Seo from '../components/Seo'
import SiteFooter from '../components/SiteFooter'
import './Cart.css'
import './Wishlist.css'

/* Non-breaking hyphens, so names like TB-500 never split across two lines. */
const noBreak = (text) => text.replace(/-/g, '\u2011')

function WishCard({ product, onRemove }) {
  const { addToCart } = useCart()
  const [added, setAdded] = useState(false)

  const handleAdd = () => {
    addToCart({
      id: product.id,
      name: product.title,
      price: product.price,
      image: product.image,
      qty: 1,
    })
    setAdded(true)
    window.setTimeout(() => setAdded(false), 1800)
  }

  return (
    <li className="wl-card">
      <Link to={`/product/${product.id}`} className="wl-card__media" tabIndex={-1} aria-hidden="true">
        <img src={product.image} alt="" loading="lazy" />
      </Link>
      <button
        type="button"
        className="wish-btn wl-card__remove"
        onClick={onRemove}
        aria-label={`Remove ${product.title} from wishlist`}
      >
        <X size={18} />
      </button>
      <div className="wl-card__body">
        <h2 className="wl-card__title">
          <Link to={`/product/${product.id}`}>{noBreak(product.title)}</Link>
        </h2>
        <p className="wl-card__sub">{noBreak(product.subtitle)}</p>
        <p className="wl-card__price">{product.price}</p>
        <button
          type="button"
          className={`wl-card__add ${added ? 'is-added' : ''}`}
          onClick={handleAdd}
          aria-label={added ? `${product.title} added to cart` : `Add ${product.title} to cart`}
        >
          {added ? <Check size={17} /> : <ShoppingBag size={17} />}
          <span>{added ? 'Added' : 'Add to cart'}</span>
        </button>
      </div>
    </li>
  )
}

function Wishlist() {
  const { ids, count, toggle, restore } = useWishlist()
  const [removed, setRemoved] = useState(null)

  const remove = (product) => {
    setRemoved({ product, index: ids.indexOf(product.id) })
    toggle(product.id)
  }

  const undo = () => {
    restore(removed.product.id, removed.index)
    setRemoved(null)
  }

  return (
    <div className="zl-shop-page wl-page">
      <Seo title="Your wishlist" path="/wishlist" noindex />
      <div className="zl-shop-page__inner">
        <div className="zl-shop-page__head">
          <div>
            <p className="zl-eyebrow">Your wishlist</p>
            <h1 className="zl-shop-page__title">
              {count ? `${count} saved ${count === 1 ? 'item' : 'items'}` : 'Nothing saved yet'}
            </h1>
          </div>
          <Link to="/services" className="zl-shop-page__back">← Back to Shop</Link>
        </div>

        <div role="status">
          {removed && !ids.includes(removed.product.id) && (
            <p className="wl-undo">
              <span>{noBreak(removed.product.title)} removed.</span>
              <button type="button" onClick={undo}>Undo</button>
            </p>
          )}
        </div>

        {count === 0 ? (
          <div className="zl-cart-empty">
            <div className="zl-cart-empty__icon" aria-hidden="true">
              <Heart size={24} strokeWidth={1.6} />
            </div>
            <p className="zl-cart-empty__title">Save products for later</p>
            <p className="zl-cart-empty__sub">
              Tap the heart on any product and it will be kept here, in this browser.
            </p>
            <Link to="/services" className="zl-btn-solid">Browse products</Link>
          </div>
        ) : (
          <ul className="wl-grid">
            {ids.map((id) => {
              const product = getProductById(id)
              return <WishCard key={id} product={product} onRemove={() => remove(product)} />
            })}
          </ul>
        )}
      </div>
      <SiteFooter />
    </div>
  )
}

export default Wishlist
