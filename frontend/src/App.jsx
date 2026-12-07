import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router'
import Layout from './Components/Layout'
import { formatPrice, useBasket } from './Store'
import { readCheckoutCart, takeCheckoutCart } from './checkoutStorage'
import { getCheckoutReturnInfo } from './stripe'
import './styles/store.css'
import './styles/payment.css'

function App() {
  const [query, setQuery] = useState('')
  const [sort, setSort] = useState('default')
  const [payment, setPayment] = useState(() => getCheckoutReturnInfo())
  const [receipt, setReceipt] = useState(() => {
    if (payment?.status !== 'success_redirect') return null
    const savedEntries = readCheckoutCart()
    if (!savedEntries || savedEntries.length === 0) return null
    return {
      entries: savedEntries,
      total: savedEntries.reduce((sum, entry) => sum + entry.price, 0),
    }
  })
  const handledPayment = useRef(false)
  const navigate = useNavigate()
  const { entries, items, addItem, removeItem, clearBasket, restoreBasket, notify } = useBasket()

  useEffect(() => {
    if (handledPayment.current || !payment) return
    handledPayment.current = true
    const savedEntries = takeCheckoutCart()
    const hasSavedEntries = Boolean(savedEntries && savedEntries.length > 0)

    if (payment.status === 'success_redirect') {
      if (!hasSavedEntries) notify('Plaćanje uspešno. Hvala na kupovini!')
      clearBasket(true)
    } else if (hasSavedEntries) {
      restoreBasket(savedEntries)
      notify('Plaćanje je otkazano. Korpa je vraćena.')
    } else {
      notify('Plaćanje je otkazano.')
    }

    navigate('/', { replace: true })
  }, [payment, clearBasket, restoreBasket, notify, navigate])

  useEffect(() => {
    if (!receipt) return undefined
    const onKey = (event) => {
      if (event.key === 'Escape') {
        setReceipt(null)
        setPayment(null)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [receipt])

  const closeReceipt = () => {
    setReceipt(null)
    setPayment(null)
  }

  const dismissPayment = () => {
    setPayment(null)
    navigate('/', { replace: true })
  }

  const needle = query.trim().toLowerCase()
  const visible = items
    .filter((item) => item.name.toLowerCase().includes(needle))
    .sort((a, b) => {
      if (sort === 'asc') return a.price - b.price
      if (sort === 'desc') return b.price - a.price
      return a.item_id - b.item_id
    })

  const filtersActive = needle !== '' || sort !== 'default'
  const resetFilters = () => {
    setQuery('')
    setSort('default')
  }

  return (
    <Layout>
      {receipt && (
        <div className="receipt-overlay" role="presentation" onClick={closeReceipt}>
          <section
            className="receipt-card"
            role="dialog"
            aria-modal="true"
            aria-labelledby="receipt-title"
            onClick={(event) => event.stopPropagation()}
          >
            <header className="receipt-head">
              <span className="micro">Lokalna potvrda, artikala: {receipt.entries.length}</span>
              <h2 id="receipt-title">Plaćanje uspešno</h2>
              <p>Korpa je učitana iz lokalnog skladišta i obrisana. Ovo je pregled kupljenih artikala.</p>
            </header>
            <ul className="receipt-list" aria-label="Kupljeni artikli">
              {receipt.entries.map((item) => (
                <li key={item.item_id}>
                  <span>{item.name}</span>
                  <span className="price">{formatPrice(item.price)} RSD</span>
                </li>
              ))}
            </ul>
            <div className="receipt-total">
              <span className="micro">Ukupno</span>
              <strong className="price">{formatPrice(receipt.total)} RSD</strong>
            </div>
            <div className="receipt-actions">
              <button
                className="button button-dark"
                type="button"
                onClick={closeReceipt}
                autoFocus
              >
                Nastavi kupovinu
              </button>
            </div>
          </section>
        </div>
      )}

      {payment && !receipt && (
        <div
          className={`payment-banner ${payment.status === 'success_redirect' ? 'ok' : 'warn'}`}
          role="status"
        >
          <span>
            {payment.status === 'success_redirect' && payment.sessionId !== 'local-demo'
              ? `Plaćanje uspešno. Stripe sesija: ${payment.sessionId || 'nepoznata'}.`
              : payment.status === 'success_redirect'
                ? 'Plaćanje uspešno. Hvala na kupovini!'
                : 'Plaćanje je otkazano.'}
          </span>
          <button className="banner-close" type="button" onClick={dismissPayment}>Zatvori</button>
        </div>
      )}

      <section className="section-bar" aria-labelledby="shop-title">
        <h1 id="shop-title">Prodavnica</h1>
        <span className="micro">Artikala: {visible.length}</span>
      </section>

      <div className="toolbar" aria-label="Filteri proizvoda">
        <label className="search-field">
          <span className="search-ico" aria-hidden="true">.ico-pretraga</span>
          <input
            type="search"
            placeholder="Pretraži merch…"
            aria-label="Pretraga"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
          />
        </label>
        <select
          aria-label="Sortiranje"
          value={sort}
          onChange={(event) => setSort(event.target.value)}
        >
          <option value="default">Podrazumevano</option>
          <option value="asc">Cena rastuće</option>
          <option value="desc">Cena opadajuće</option>
        </select>
        <button
          className="button button-outline"
          type="button"
          disabled={!filtersActive}
          onClick={resetFilters}
        >
          Poništi
        </button>
      </div>

      {visible.length === 0 ? (
        <div className="empty-state">
          <span className="empty-icon">.ico-pretraga</span>
          <p>Nema rezultata za „{query.trim()}“.</p>
          <button className="button button-dark" type="button" onClick={resetFilters}>
            Poništi filtere
          </button>
        </div>
      ) : (
        <section className="product-grid" aria-label="Artikli">
          {visible.map((item) => {
            const inBasket = entries.some((entry) => entry.item_id === item.item_id)
            return (
              <article className="product-card" key={item.item_id}>
                <div className="product-visual" title={item.photo_path}>
                  <span className="image-placeholder">.png</span>
                </div>
                <div className="product-content">
                  <h2>{item.name}</h2>
                  <div className="product-bottom">
                    <span className="price">{formatPrice(item.price)} RSD</span>
                    <button
                      className={`add-button${inBasket ? ' in-basket' : ''}`}
                      type="button"
                      aria-label={inBasket
                        ? `Ukloni ${item.name} iz korpe`
                        : `Dodaj ${item.name} u korpu`}
                      onClick={() => (inBasket ? removeItem(item) : addItem(item))}
                    >
                      {inBasket ? '−' : '+'}
                    </button>
                  </div>
                  <span className={`product-flag${inBasket ? ' on' : ''}`}>
                    {inBasket ? 'U korpi' : 'Dostupno'}
                  </span>
                </div>
              </article>
            )
          })}
        </section>
      )}
    </Layout>
  )
}

export default App