import { useEffect, useState } from 'react'
import Layout from './Components/Layout'
import { formatPrice, plural, useBasket } from './Store'
import './styles/articles.css'
import './styles/auth.css'
import './styles/admin-users.css'

const emptyForm = { name: '', price: '', photo_path: '' }

function Artikli() {
  const { items, createItem, updateItem, deleteItems } = useBasket()
  const [query, setQuery] = useState('')
  const [sort, setSort] = useState('default')
  const [selected, setSelected] = useState([])
  const [drawer, setDrawer] = useState(null)
  const [form, setForm] = useState(emptyForm)
  const [formError, setFormError] = useState(null)

  useEffect(() => {
    const onKey = (event) => {
      if (event.key === 'Escape') setDrawer(null)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  const needle = query.trim().toLowerCase()
  const visible = items
    .filter((item) => (
      `${item.name} ${item.photo_path}`.toLowerCase().includes(needle)
    ))
    .sort((a, b) => {
      if (sort === 'naziv') return a.name.localeCompare(b.name, 'sr')
      if (sort === 'asc') return a.price - b.price
      if (sort === 'desc') return b.price - a.price
      return a.item_id - b.item_id
    })

  const filtersActive = needle !== '' || sort !== 'default'
  const resetFilters = () => {
    setQuery('')
    setSort('default')
  }

  const toggleSelect = (id) => {
    setSelected((current) => (
      current.includes(id) ? current.filter((x) => x !== id) : [...current, id]
    ))
  }

  const openCreate = () => {
    setForm(emptyForm)
    setFormError(null)
    setDrawer({ mode: 'create' })
  }

  const openEdit = (item) => {
    setForm({ name: item.name, price: String(item.price), photo_path: item.photo_path })
    setFormError(null)
    setDrawer({ mode: 'edit', item })
  }

  const openView = (item) => setDrawer({ mode: 'view', item })

  const update = (key) => (event) => {
    setForm((current) => ({ ...current, [key]: event.target.value }))
    setFormError(null)
  }

  const saveForm = (event) => {
    event.preventDefault()
    const name = form.name.trim()
    const photo_path = form.photo_path.trim()
    const price = Number(form.price)
    if (!name) return setFormError('Naziv artikla ne može biti prazan.')
    if (!photo_path) return setFormError('Putanja slike ne može biti prazna.')
    if (form.price.trim() === '' || Number.isNaN(price) || price < 0) {
      return setFormError('Cena mora biti broj veći ili jednak nuli.')
    }
    if (drawer.mode === 'create') {
      createItem({ name, price, photo_path })
    } else {
      updateItem(drawer.item.item_id, { name, price, photo_path })
    }
    setDrawer(null)
  }

  const remove = (ids) => {
    deleteItems(ids)
    setSelected((current) => current.filter((id) => !ids.includes(id)))
    if (drawer?.item && ids.includes(drawer.item.item_id)) setDrawer(null)
  }

  const drawerItem = drawer?.item
    ? items.find((item) => item.item_id === drawer.item.item_id) || drawer.item
    : null

  return (
    <Layout>
      <section className="section-bar" aria-labelledby="items-title">
        <h1 id="items-title">Artikli</h1>
        <span className="micro">{plural(visible.length, 'artikal', 'artikla', 'artikala')}</span>
      </section>

      <div className="payment-banner info items-notice" role="status">
        <span>
          Lokalni režim: izmene artikala žive samo u memoriji browsera.
          Admin API (/api/admin/item/create, update, delete) još nije povezan.
        </span>
      </div>

      <div className="toolbar toolbar-admin" aria-label="Filteri artikala">
        <label className="search-field">
          <span className="search-ico" aria-hidden="true">.ico-pretraga</span>
          <input
            type="search"
            placeholder="Pretraži artikle…"
            aria-label="Pretraga artikala"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
          />
        </label>
        <select aria-label="Sortiranje artikala" value={sort} onChange={(event) => setSort(event.target.value)}>
          <option value="default">Podrazumevano</option>
          <option value="naziv">Naziv A-Z</option>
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
        <button className="button button-red" type="button" onClick={openCreate}>
          Novi artikal
        </button>
      </div>

      {selected.length > 0 && (
        <div className="bulk-bar" role="status">
          <span>{plural(selected.length, 'izabran', 'izabrana', 'izabrano')}</span>
          <button
            className="button button-ghost button-small"
            type="button"
            onClick={() => remove(selected)}
          >
            Obriši izabrane
          </button>
          <button
            className="button button-ghost button-small"
            type="button"
            onClick={() => setSelected([])}
          >
            Poništi izbor
          </button>
        </div>
      )}

      {items.length === 0 ? (
        <div className="empty-state">
          <span className="empty-icon">.png</span>
          <p>Nema artikala u ponudi.</p>
          <button className="button button-red" type="button" onClick={openCreate}>
            Novi artikal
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
        <ul className="item-list" aria-label="Artikli">
          {visible.map((item) => (
            <li className="item-row" key={item.item_id}>
              <input
                className="row-check"
                type="checkbox"
                checked={selected.includes(item.item_id)}
                onChange={() => toggleSelect(item.item_id)}
                aria-label={`Izaberi ${item.name}`}
              />
              <span className="item-thumb" title={item.photo_path}>.png</span>
              <span className="item-info">
                <strong>{item.name}</strong>
                <span className="micro">#{item.item_id} - {item.photo_path}</span>
              </span>
              <span className="item-price">{formatPrice(item.price)} RSD</span>
              <span className="row-actions">
                <button className="button button-outline button-small" type="button" onClick={() => openView(item)}>
                  Detalji
                </button>
                <button className="button button-outline button-small" type="button" onClick={() => openEdit(item)}>
                  Izmeni
                </button>
                <button className="button button-red button-small" type="button" onClick={() => remove([item.item_id])}>
                  Obriši
                </button>
              </span>
            </li>
          ))}
        </ul>
      )}

      {drawer && (
        <>
          <div className="drawer-scrim" aria-hidden="true" onClick={() => setDrawer(null)} />
          <aside
            className="drawer"
            role="dialog"
            aria-modal="true"
            aria-label={drawer.mode === 'view' ? 'Detalji artikla' : drawer.mode === 'edit' ? 'Izmena artikla' : 'Novi artikal'}
          >
            <div className="drawer-head">
              <h2>
                {drawer.mode === 'view' ? 'Detalji' : drawer.mode === 'edit' ? 'Izmena' : 'Novi artikal'}
              </h2>
              <button className="drawer-close" type="button" onClick={() => setDrawer(null)}>
                .ico-zatvori
              </button>
            </div>

            {drawer.mode === 'view' ? (
              <>
                <div className="item-preview" title={drawerItem.photo_path}>.png</div>
                <div className="view-row"><span className="micro">ID</span><span className="mono">#{drawerItem.item_id}</span></div>
                <div className="view-row"><span className="micro">Naziv</span><span>{drawerItem.name}</span></div>
                <div className="view-row"><span className="micro">Cena</span><span className="mono">{formatPrice(drawerItem.price)} RSD</span></div>
                <div className="view-row"><span className="micro">Slika</span><span className="mono">{drawerItem.photo_path}</span></div>
                <div className="drawer-actions">
                  <button className="button button-outline" type="button" onClick={() => openEdit(drawerItem)}>
                    Izmeni
                  </button>
                  <button className="button button-red" type="button" onClick={() => remove([drawerItem.item_id])}>
                    Obriši
                  </button>
                </div>
              </>
            ) : (
              <form className="auth-form" onSubmit={saveForm}>
                <label className="auth-field">
                  <span className="micro">Naziv</span>
                  <input
                    value={form.name}
                    onChange={update('name')}
                    placeholder="BG Maraton majica 2027"
                    required
                  />
                </label>

                <label className="auth-field">
                  <span className="micro">Cena (RSD)</span>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    value={form.price}
                    onChange={update('price')}
                    placeholder="2490"
                    required
                  />
                </label>

                <label className="auth-field">
                  <span className="micro">Putanja slike</span>
                  <input
                    value={form.photo_path}
                    onChange={update('photo_path')}
                    placeholder="/static/img/majica-2027.png"
                    required
                  />
                </label>

                <div className="item-preview" title={form.photo_path || '.png'}>.png</div>

                {formError && <p className="auth-status bad" role="status">{formError}</p>}

                <button className="button button-red auth-full" type="submit">
                  {drawer.mode === 'create' ? 'Napravi artikal' : 'Sačuvaj izmene'}
                </button>
              </form>
            )}
          </aside>
        </>
      )}
    </Layout>
  )
}

export default Artikli