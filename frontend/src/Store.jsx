import { createContext, useContext, useEffect, useRef, useState } from 'react'
import { basketApi } from './api/basketApi'
import { getApiErrorMessage } from './api/client'

const BasketContext = createContext(null)
let toastSeq = 0

export function formatPrice(value) {
  return value.toLocaleString('de-DE')
}

export function plural(n, one, few, many) {
  const d = n % 10
  const h = n % 100
  if (d === 1 && h !== 11) return `${n} ${one}`
  if (d >= 2 && d <= 4 && (h < 12 || h > 14)) return `${n} ${few}`
  return `${n} ${many}`
}

export function BasketProvider({ children }) {
  const [entries, setEntries] = useState([])
  const [jwt, setJwt] = useState(() => localStorage.getItem('jwt_token'))
  const [basketError, setBasketError] = useState('')
  const [toasts, setToasts] = useState([])
  const timers = useRef(new Map())

  useEffect(() => () => {
    timers.current.forEach(clearTimeout)
    timers.current.clear()
  }, [])

  useEffect(() => {
    if (!jwt) return undefined

    let cancelled = false
    basketApi.read(jwt)
      .then(({ items }) => {
        if (!cancelled) {
          setEntries(items)
          setBasketError('')
        }
      })
      .catch((error) => {
        if (!cancelled) setBasketError(getApiErrorMessage(error))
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

  const value = {
    entries,
    count: entries.length,
    total: entries.reduce((sum, entry) => sum + entry.price, 0),
    addItem,
    removeItem,
    clearBasket,
    jwt,
    signIn,
    basketError,
    toasts,
    dismissToast,
  }

  return <BasketContext.Provider value={value}>{children}</BasketContext.Provider>
}

export function useBasket() {
  return useContext(BasketContext)
}