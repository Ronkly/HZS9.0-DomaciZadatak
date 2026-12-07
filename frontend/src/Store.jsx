//Promeni će se posle za api, ovo je samo privremeno test fronta

import { createContext, useContext, useEffect, useRef, useState } from 'react'
import { clearCheckoutCart } from './checkoutStorage'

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
  const [items, setItems] = useState(seedItems)
  const [accounts, setAccounts] = useState(() => {
    try {
      const saved = localStorage.getItem(ACCOUNTS_KEY)
      if (saved === null) return seedAccounts
      const parsed = JSON.parse(saved)
      if (Array.isArray(parsed)) return parsed
      console.error('Sačuvani lokalni nalozi nisu ispravnog formata.')
    } catch (error) {
      console.error('Neuspešno učitavanje lokalnih naloga.', error)
    }
    return seedAccounts
  })
  const [toasts, setToasts] = useState([])
  const [session, setSessionState] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem(SESSION_KEY))
    } catch {
      return null
    }
  })
  const timers = useRef(new Map())

  useEffect(() => () => {
    timers.current.forEach(clearTimeout)
    timers.current.clear()
  }, [])

  useEffect(() => {
    try {
      localStorage.setItem(ACCOUNTS_KEY, JSON.stringify(accounts))
    } catch (error) {
      console.error('Neuspešno čuvanje lokalnih naloga.', error)
    }
  }, [accounts])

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

  const clearBasket = (silent = false) => {
    const previous = entries
    setEntries([])
    clearCheckoutCart()
    if (!silent) pushToast('Korpa je ispražnjena.', () => setEntries(previous))
  }

  const restoreBasket = (savedEntries) => {
    if (!Array.isArray(savedEntries)) return
    const catalog = new Map(items.map((item) => [item.item_id, item]))
    const restored = savedEntries
      .filter((entry) => entry && catalog.has(entry.item_id))
      .map((entry) => catalog.get(entry.item_id))
    setEntries(restored)
  }

  const createItem = (data) => {
    const item = {
      item_id: Math.max(0, ...items.map((i) => i.item_id)) + 1,
      ...data,
    }
    setItems((current) => [...current, item])
    pushToast(`Artikal napravljen: ${item.name}`, () => {
      setItems((current) => current.filter((i) => i.item_id !== item.item_id))
    })
    return item
  }

  const updateItem = (item_id, data) => {
    const previousItems = items
    const previousEntries = entries
    setItems((current) => current.map((i) => (
      i.item_id === item_id ? { ...i, ...data } : i
    )))
    setEntries((current) => current.map((e) => (
      e.item_id === item_id ? { ...e, ...data } : e
    )))
    pushToast(`Artikal izmenjen: ${data.name}`, () => {
      setItems(previousItems)
      setEntries(previousEntries)
    })
  }

  const deleteItems = (ids) => {
    const previousItems = items
    const previousEntries = entries
    const names = items
      .filter((i) => ids.includes(i.item_id))
      .map((i) => i.name)
      .join(', ')
    setItems((current) => current.filter((i) => !ids.includes(i.item_id)))
    setEntries((current) => current.filter((e) => !ids.includes(e.item_id)))
    pushToast(`Obrisano: ${names}`, () => {
      setItems(previousItems)
      setEntries(previousEntries)
    })
  }

  const registerAccount = (data) => {
    const email = data.email.trim().toLowerCase()
    if (accounts.some((account) => account.email.toLowerCase() === email)) return null
    const account = {
      id: Math.max(0, ...accounts.map((entry) => entry.id)) + 1,
      admin: false,
      ...data,
      email,
    }
    setAccounts((current) => [...current, account])
    return account
  }

  const authenticate = (email, password) => {
    const needle = email.trim().toLowerCase()
    return accounts.find((account) => account.email === needle && account.password === password) || null
  }

  const setSession = (value) => {
    setSessionState(value)
    try {
      if (value) localStorage.setItem(SESSION_KEY, JSON.stringify(value))
      else localStorage.removeItem(SESSION_KEY)
    } catch {
      return console.warn('Neuspešno čuvanje sesije u localStorage. Moguće je da je prostor popunjen ili da je pristup zabranjen.')
    }
  }

  const value = {
    entries,
    count: entries.length,
    total: entries.reduce((sum, entry) => sum + entry.price, 0),
    addItem,
    removeItem,
    clearBasket,
    restoreBasket,
    items,
    createItem,
    updateItem,
    deleteItems,
    registerAccount,
    authenticate,
    toasts,
    dismissToast,
    notify: pushToast,
    session,
    setSession,
  }

  return <BasketContext.Provider value={value}>{children}</BasketContext.Provider>
}

export function useBasket() {
  return useContext(BasketContext)
}