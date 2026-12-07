const CHECKOUT_CART_KEY = 'bm-checkout-cart'
const CHECKOUT_ADDRESS_KEY = 'bm-checkout-address'

function isCartEntry(entry) {
  return Boolean(
    entry &&
    typeof entry === 'object' &&
    Number.isFinite(entry.item_id) &&
    typeof entry.name === 'string' &&
    Number.isFinite(entry.price)
  )
}

export function saveCheckoutCart(entries) {
  if (!Array.isArray(entries) || entries.length === 0) return false
  try {
    localStorage.setItem(
      CHECKOUT_CART_KEY,
      JSON.stringify({ savedAt: new Date().toISOString(), entries })
    )
    return true
  } catch (error) {
    console.error('Neuspešno čuvanje korpe pre plaćanja.', error)
    return false
  }
}

export function readCheckoutCart() {
  const parsed = readCheckoutData()
  if (!parsed) return null

  const entries = Array.isArray(parsed) ? parsed : parsed?.entries
  if (!Array.isArray(entries)) return null
  return entries.filter(isCartEntry)
}

export function readCheckoutAddress() {
  try {
    return localStorage.getItem(CHECKOUT_ADDRESS_KEY) || ''
  } catch (error) {
    console.error('Neuspešno čitanje sačuvane adrese.', error)
    return ''
  }
}

function readCheckoutData() {
  let raw
  try {
    raw = localStorage.getItem(CHECKOUT_CART_KEY)
  } catch (error) {
    console.error('Neuspešno čitanje sačuvane korpe.', error)
    return null
  }
  if (!raw) return null
  try {
    return JSON.parse(raw)
  } catch (error) {
    console.error('Sačuvana korpa nije ispravnog formata.', error)
    return null
  }
}

export function saveCheckoutAddress(address) {
  try {
    if (address) {
      localStorage.setItem(CHECKOUT_ADDRESS_KEY, address)
    } else {
      localStorage.removeItem(CHECKOUT_ADDRESS_KEY)
    }
    return true
  } catch (error) {
    console.error('Neuspešno čuvanje adrese za isporuku.', error)
    return false
  }
}

export function takeCheckoutCart() {
  const entries = readCheckoutCart()
  clearCheckoutCart()
  return entries
}

export function clearCheckoutCart() {
  try {
    localStorage.removeItem(CHECKOUT_CART_KEY)
  } catch (error) {
    console.error('Neuspešno brisanje sačuvane korpe.', error)
  }
}
