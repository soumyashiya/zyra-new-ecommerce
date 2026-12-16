import { useWishlist } from '../context/wishlist-context'

/* Heart toggle used on product cards, the catalogue and the product page. */
function WishlistButton({ product, className = 'wish-btn', size = 22 }) {
  const { has, toggle } = useWishlist()
  const saved = has(product.id)
  return (
    <button
      type="button"
      className={`${className}${saved ? ' is-liked' : ''}`}
      onClick={() => toggle(product.id)}
      aria-pressed={saved}
      aria-label={`Save ${product.title} to wishlist`}
    >
      <svg width={size} height={size} viewBox="0 0 24 24" fill={saved ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1-1.1a5.5 5.5 0 0 0-7.8 7.8l1 1.1L12 21l7.8-7.5 1-1.1a5.5 5.5 0 0 0 0-7.8z" />
      </svg>
    </button>
  )
}

export default WishlistButton
