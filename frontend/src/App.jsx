import { useEffect, useState } from 'react'
import Layout from './Components/Layout'
import { formatPrice, plural, useBasket } from './Store'
import { getApiErrorMessage } from './api/client'
import { itemApi } from './api/itemApi'

function App() {
  const [items, setItems] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [reloadKey, setReloadKey] = useState(0)
  const [query, setQuery] = useState('')
  const [sort, setSort] = useState('default')
  const { entries, addItem, removeItem } = useBasket()

  useEffect(() => {
    let cancelled = false

    itemApi.list()
      .then((data) => {
        if (!cancelled) setItems(data)
      })
      .catch((requestError) => {
        if (!cancelled) setError(getApiErrorMessage(requestError))
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })

    return () => {
      cancelled = true
    }
  }, [reloadKey])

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
      {payment && (
        <div
          className={`payment-banner ${payment.status === 'success_redirect' ? 'ok' : 'warn'}`}
          role="status"
        >
          <span>
            {payment.status === 'success_redirect'
              ? `Plaćanje uspešno. Stripe sesija: ${payment.sessionId || 'nepoznata'}.`
              : 'Plaćanje je otkazano. Korpa je sačuvana.'}
          </span>
          <button className="banner-close" type="button" onClick={dismissPayment}>Zatvori</button>
        </div>
      )}

      <section className="section-bar" aria-labelledby="shop-title">
        <h1 id="shop-title">Prodavnica</h1>
        <span className="micro">{plural(visible.length, 'artikal', 'artikla', 'artikala')}</span>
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

      {loading ? (
        <div className="empty-state" role="status">
          <p>Загружаем товары…</p>
        </div>
      ) : error ? (
        <div className="empty-state" role="alert">
          <p>Не удалось загрузить товары: {error}</p>
          <button
            className="button button-dark"
            type="button"
            onClick={() => {
              setError('')
              setLoading(true)
              setReloadKey((key) => key + 1)
            }}
          >
            Попробовать снова
          </button>
        </div>
      ) : visible.length === 0 ? (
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
                  {item.photo_path ? (
                    <img src={itemApi.getPhotoUrl(item.photo_path)} alt={item.name} />
                  ) : (
                    <span className="image-placeholder">.png</span>
                  )}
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