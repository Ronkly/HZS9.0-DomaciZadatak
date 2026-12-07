import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react'
import { basketApi } from './api/basketApi'
import { getApiErrorMessage } from './api/client'

const BasketContext = createContext(null)
const SESSION_KEY = 'bm-session'
const ACCOUNTS_KEY = 'bm-local-accounts'
let toastSeq = 0

const seedItems = [
  { item_id: 1, name: 'BG Maraton majica 2027', price: 2490, photo_path: '/static/img/majica-2027.png' },
  { item_id: 2, name: 'Muehova duks', price: 4990, photo_path: '/static/img/duks-mueh.png' },
  { item_id: 3, name: 'Trkačka kapa', price: 1790, photo_path: '/static/img/kapa.png' },
  { item_id: 4, name: 'Trkačke čarape', price: 990, photo_path: '/static/img/carape.png' },
  { item_id: 5, name: 'BG flašica 750 ml', price: 1290, photo_path: '/static/img/flasica-750.png' },
  { item_id: 6, name: 'Pojas za startni broj', price: 690, photo_path: '/static/img/pojas.png' },
  { item_id: 7, name: 'Medalja replika 2026', price: 990, photo_path: '/static/img/medalja-2026.png' },
  { item_id: 8, name: 'Senf', price: 1490, photo_path: '/static/img/senf.png' },
  { item_id: 9, name: 'Poster ruta Beograd', price: 890, photo_path: '/static/img/poster-ruta.png' },
]

const seedAccounts = [
  { id: 2, first_name: 'Senf', last_name: 'Mueholic', email: 'senf.mueholic@email.com', password: 'senf123', admin: true },
  { id: 3, first_name: 'Nikola', last_name: 'Petrović', email: 'nikola.petrovic@email.com', password: 'nikola123', admin: false },
  { id: 4, first_name: 'Ana', last_name: 'Kovačević', email: 'ana.kovacevic@email.com', password: 'ana12345', admin: false },
  { id: 5, first_name: 'Marko', last_name: 'Ilić', email: 'marko.ilic@email.com', password: 'marko123', admin: false },
  { id: 6, first_name: 'Jelena', last_name: 'Nikolić', email: 'jelena.nikolic@email.com', password: 'jelena123', admin: false },
  { id: 7, first_name: 'Stefan', last_name: 'Đorđević', email: 'stefan.djordjevic@email.com', password: 'stefan123', admin: false },
]

export function formatPrice(value) {
  return value.toLocaleString('de-DE')
}

export function BasketProvider({ children }) {
  const [entries, setEntries] = useState([])
  const [jwt, setJwt] = useState(() => localStorage.getItem('jwt_token'))
  const [basketError, setBasketError] = useState('')
  const [toasts, setToasts] = useState([])
  const [session, setSessionState] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem(SESSION_KEY))
    } catch {
      return null
    }
  })
  const timers = useRef(new Map())
  const basketReadVersion = useRef(0)

  const setSession = (nextSession) => {
    setSessionState(nextSession)
    if (nextSession) {
      localStorage.setItem(SESSION_KEY, JSON.stringify(nextSession))
    } else {
      localStorage.removeItem(SESSION_KEY)
    }
  }

  const signOut = () => {
    localStorage.removeItem('jwt_token')
    setJwt(null)
    setSession(null)
    setBasketError('')
  }

  useEffect(() => () => {
    timers.current.forEach(clearTimeout)
    timers.current.clear()
  }, [])

  useEffect(() => {
    if (!jwt) return undefined

    let cancelled = false
    const requestVersion = ++basketReadVersion.current
    basketApi.read(jwt)
      .then(({ items }) => {
        if (!cancelled && requestVersion === basketReadVersion.current) {
          setEntries(items)
          setBasketError('')
        }
      })
      .catch((error) => {
        if (!cancelled && requestVersion === basketReadVersion.current) {
          setBasketError(getApiErrorMessage(error))
        }
      })

    return () => {
      cancelled = true
    }
  }, [jwt])

  const dismissToast = (id) => {
    const timer = timers.current.get(id)
    if (timer) clearTimeout(timer)
    timers.current.delete(id)
    setToasts((current) => current.filter((toast) => toast.id !== id))
  }

  const pushToast = (text, undo) => {
    const id = ++toastSeq
    setToasts((current) => [...current.slice(-2), { id, text, undo }])
    timers.current.set(id, setTimeout(() => dismissToast(id), 5000))
  }

  const insert = (item) => {
    setEntries((current) => (
      current.some((entry) => entry.item_id === item.item_id)
        ? current
        : [...current, item]
    ))
  }

  const extract = (item_id) => {
    setEntries((current) => current.filter((entry) => entry.item_id !== item_id))
  }

  const signIn = async (token) => {
    const { items: savedItems } = await basketApi.read(token)
    const savedIds = new Set(savedItems.map((item) => item.item_id))
    for (const item of entries) {
      if (!savedIds.has(item.item_id)) {
        await basketApi.add(item.item_id, token)
      }
    }
    const { items } = await basketApi.read(token)
    localStorage.setItem('jwt_token', token)
    setJwt(token)
    setEntries(items)
    setBasketError('')
  }

  const addItem = async (item) => {
    if (entries.some((entry) => entry.item_id === item.item_id)) {
      pushToast(`${item.name} je već u korpi.`)
      return false
    }

    if (jwt) {
      try {
        await basketApi.add(item.item_id, jwt)
        setEntries((current) => (
          current.some((entry) => entry.item_id === item.item_id)
            ? current
            : [...current, item]
        ))
        setBasketError('')
      } catch (error) {
        pushToast(`Nije moguće dodati artikal: ${getApiErrorMessage(error)}`)
        return false
      }
    } else {
      insert(item)
    }

    pushToast(`Dodato u korpu: ${item.name}`, () => removeItem(item))
    return true
  }

  const removeItem = async (item) => {
    if (jwt) {
      try {
        await basketApi.remove(item.item_id, jwt)
        extract(item.item_id)
        setBasketError('')
      } catch (error) {
        pushToast(`Nije moguće ukloniti artikal: ${getApiErrorMessage(error)}`)
        return
      }
    } else {
      extract(item.item_id)
    }
    pushToast(`Uklonjeno iz korpe: ${item.name}`, () => addItem(item))
  }

  const clearBasket = async () => {
    const previous = entries
    if (jwt) {
      try {
        await basketApi.clear(jwt)
        setEntries([])
        setBasketError('')
      } catch (error) {
        pushToast(`Nije moguće isprazniti korpu: ${getApiErrorMessage(error)}`)
        return
      }
    } else {
      setEntries([])
    }
    pushToast('Korpa je ispražnjena.', jwt ? undefined : () => setEntries(previous))
  }

  const refreshBasket = useCallback(async () => {
    if (!jwt) {
      throw new Error('Sign in before refreshing the basket')
    }

    const requestVersion = ++basketReadVersion.current
    try {
      const { items } = await basketApi.read(jwt)
      if (requestVersion === basketReadVersion.current) {
        setEntries(items)
        setBasketError('')
      }
    } catch (error) {
      if (requestVersion === basketReadVersion.current) {
        setBasketError(getApiErrorMessage(error))
      }
      throw error
    }
  }, [jwt])

  const value = {
    entries,
    count: entries.length,
    total: entries.reduce((sum, entry) => sum + entry.price, 0),
    addItem,
    removeItem,
    clearBasket,
    refreshBasket,
    jwt,
    signIn,
    basketError,
    toasts,
    dismissToast,
    notify: pushToast,
    session,
    setSession,
    signOut,
  }

  return <BasketContext.Provider value={value}>{children}</BasketContext.Provider>
}

export function useBasket() {
  return useContext(BasketContext)
}