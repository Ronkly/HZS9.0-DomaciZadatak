import { useState } from 'react'
import Layout from './Components/Layout'
import { formatPrice, plural, useBasket } from './Store'

const items = [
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

function App() {
  const [query, setQuery] = useState('')
  const [sort, setSort] = useState('default')
  const { entries, addItem, removeItem } = useBasket()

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