//Promeni će se posle za api, ovo je samo privremeno test fronta

import { createContext, useContext, useEffect, useRef, useState } from 'react'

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
  const [toasts, setToasts] = useState([])
  const timers = useRef(new Map())

  useEffect(() => () => {
    timers.current.forEach(clearTimeout)
    timers.current.clear()
  }, [])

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

  const addItem = (item) => {
    if (entries.some((entry) => entry.item_id === item.item_id)) {
      pushToast(`${item.name} je već u korpi.`)
      return false
    }
    insert(item)
    pushToast(`Dodato u korpu: ${item.name}`, () => extract(item.item_id))
    return true
  }

  const removeItem = (item) => {
    extract(item.item_id)
    pushToast(`Uklonjeno iz korpe: ${item.name}`, () => insert(item))
  }

  const clearBasket = () => {
    const previous = entries
    setEntries([])
    pushToast('Korpa je ispražnjena.', () => setEntries(previous))
  }

  const value = {
    entries,
    count: entries.length,
    total: entries.reduce((sum, entry) => sum + entry.price, 0),
    addItem,
    removeItem,
    clearBasket,
    toasts,
    dismissToast,
  }

  return <BasketContext.Provider value={value}>{children}</BasketContext.Provider>
}

export function useBasket() {
  return useContext(BasketContext)
}