import { useCallback, useEffect, useMemo, useState } from 'react'
import { WishlistContext } from './wishlist-context'
import { getProductById } from '../pages/dealsProducts'

/* Saved product ids, newest first, kept in this browser's localStorage. */
const KEY = 'zyra-wishlist'

const parse = (raw) => {
  try {
    const ids = JSON.parse(raw)
    // Ignore anything that is no longer in the catalogue.
    return Array.isArray(ids) ? [...new Set(ids)].filter((id) => getProductById(id)) : []
  } catch {
    return []
  }
}

const load = () => {
  try {
    return parse(localStorage.getItem(KEY))
  } catch {
    return [] // storage blocked: the list still works until the page reloads
  }
}

export function WishlistProvider({ children }) {
  const [ids, setIds] = useState(load)

  useEffect(() => {
    try {
      localStorage.setItem(KEY, JSON.stringify(ids))
    } catch { /* storage blocked or full */ }
  }, [ids])

  // Keep other open tabs in step.
  useEffect(() => {
    const onStorage = (e) => {
      if (e.key !== KEY) return
      setIds((prev) => {
        const next = parse(e.newValue)
        return next.join() === prev.join() ? prev : next
      })
    }
    window.addEventListener('storage', onStorage)
    return () => window.removeEventListener('storage', onStorage)
  }, [])

  const toggle = useCallback((id) => {
    setIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [id, ...prev]))
  }, [])

  /* Puts an item back where it was, for Undo. */
  const restore = useCallback((id, index) => {
    setIds((prev) => (prev.includes(id) ? prev : [...prev.slice(0, index), id, ...prev.slice(index)]))
  }, [])

  const value = useMemo(
    () => ({ ids, count: ids.length, has: (id) => ids.includes(id), toggle, restore }),
    [ids, toggle, restore],
  )

  return <WishlistContext.Provider value={value}>{children}</WishlistContext.Provider>
}
