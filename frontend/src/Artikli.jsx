import { useEffect, useRef, useState } from 'react'
import Layout from './Components/Layout'
import { formatPrice, useBasket } from './Store'
import { getApiErrorMessage } from './api/client'
import { adminApi } from './api/adminApi'
import { itemApi } from './api/itemApi'
import itemIcon from './Assets/Artikal.webp'
import closeIcon from './Assets/close-x.svg'
import searchIcon from './Assets/search-button.svg'
import './styles/articles.css'
import './styles/auth.css'
import './styles/admin-users.css'

const emptyForm = { name: '', price: '', photo_path: '' }
const maxImageSizeBytes = 90 * 1024 * 1024

function Artikli() {
  const { jwt } = useBasket()
  const [items, setItems] = useState([])
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState('')
  const [actionError, setActionError] = useState('')
  const [reloadKey, setReloadKey] = useState(0)
  const [query, setQuery] = useState('')
  const [sort, setSort] = useState('default')
  const [selected, setSelected] = useState([])
  const [drawer, setDrawer] = useState(null)
  const [form, setForm] = useState(emptyForm)
  const [formError, setFormError] = useState(null)
  const [mutating, setMutating] = useState(false)
  const [selectedImage, setSelectedImage] = useState(null)
  const [uploadingImage, setUploadingImage] = useState(false)
  const imageInputRef = useRef(null)

  useEffect(() => {
    let cancelled = false

    itemApi.list()
      .then((data) => {
        if (!cancelled) setItems(data)
      })
      .catch((error) => {
        if (!cancelled) setLoadError(getApiErrorMessage(error))
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })

    return () => {
      cancelled = true
    }
  }, [reloadKey])

  useEffect(() => {
    const onKey = (event) => {
      if (event.key === 'Escape' && !mutating && !uploadingImage) setDrawer(null)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [mutating, uploadingImage])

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
    setActionError('')
    setSelectedImage(null)
    setDrawer({ mode: 'create' })
  }

  const openEdit = (item) => {
    setForm({ name: item.name, price: String(item.price), photo_path: item.photo_path })
    setFormError(null)
    setActionError('')
    setSelectedImage(null)
    setDrawer({ mode: 'edit', item })
  }

  const openView = (item) => setDrawer({ mode: 'view', item })

  const update = (key) => (event) => {
    setForm((current) => ({ ...current, [key]: event.target.value }))
    setFormError(null)
  }

  const uploadImage = async () => {
    if (!selectedImage) return
    if (!jwt) {
      setFormError('Sesija je istekla. Prijavi se ponovo kao administrator.')
      return
    }
    if (!/\.(gif|jpe?g|png|webp)$/i.test(selectedImage.name)) {
      setFormError('Dozvoljeni formati su GIF, JPEG, JPG, PNG i WebP.')
      return
    }
    if (selectedImage.size > maxImageSizeBytes) {
      setFormError('Slika ne sme biti veća od 90 MB.')
      return
    }

    setUploadingImage(true)
    setFormError(null)
    try {
      const result = await adminApi.upload(selectedImage, jwt)
      if (!result.success || !result.filename) {
        throw new Error('Server nije vratio naziv otpremljene slike.')
      }

      setForm((current) => ({
        ...current,
        photo_path: `/api/static/uploads/${result.filename}`,
      }))
      setSelectedImage(null)
      if (imageInputRef.current) imageInputRef.current.value = ''
    } catch (error) {
      setFormError(getApiErrorMessage(error))
    } finally {
      setUploadingImage(false)
    }
  }

  const saveForm = async (event) => {
    event.preventDefault()
    if (selectedImage) {
      return setFormError('Najpre otpremi izabranu sliku ili ukloni njen izbor.')
    }
    const name = form.name.trim()
    const photo_path = form.photo_path.trim()
    const price = Number(form.price)
    if (!name) return setFormError('Naziv artikla ne može biti prazan.')
    if (!photo_path) return setFormError('Putanja slike ne može biti prazna.')
    if (form.price.trim() === '' || Number.isNaN(price) || price < 0) {
      return setFormError('Cena mora biti broj veći ili jednak nuli.')
    }
    if (!jwt) {
      return setFormError('Sesija je istekla. Prijavi se ponovo kao administrator.')
    }

    setMutating(true)
    setFormError(null)
    setActionError('')
    try {
      if (drawer.mode === 'create') {
        await adminApi.itemCreate({ name, price, photo_path }, jwt)
      } else {
        await adminApi.itemUpdate({
          item_id: drawer.item.item_id,
          name,
          price,
          photo_path,
        }, jwt)
      }

      setDrawer(null)
      try {
        setItems(await itemApi.list())
      } catch (error) {
        setActionError(`Promena je sačuvana, ali artikli nisu osveženi: ${getApiErrorMessage(error)}`)
      }
    } catch (error) {
      setFormError(getApiErrorMessage(error))
    } finally {
      setMutating(false)
    }
  }

  const remove = async (ids) => {
    if (!jwt) {
      setActionError('Sesija je istekla. Prijavi se ponovo kao administrator.')
      return
    }

    setMutating(true)
    setActionError('')
    try {
      const results = await Promise.allSettled(
        ids.map((item_id) => adminApi.itemDelete(item_id, jwt))
      )
      const failedRequest = results.find((result) => result.status === 'rejected')

      try {
        const refreshedItems = await itemApi.list()
        setItems(refreshedItems)
        const remainingIds = new Set(refreshedItems.map((item) => item.item_id))
        setSelected((current) => current.filter((id) => remainingIds.has(id)))
        if (drawer?.item && !remainingIds.has(drawer.item.item_id)) setDrawer(null)
      } catch (error) {
        setActionError(`Artikli nisu osveženi: ${getApiErrorMessage(error)}`)
      }

      if (failedRequest) {
        setActionError(getApiErrorMessage(failedRequest.reason))
      }
    } finally {
      setMutating(false)
    }
  }

  const drawerItem = drawer?.item
    ? items.find((item) => item.item_id === drawer.item.item_id) || drawer.item
    : null

  return (
    <Layout>
      <section className="section-bar" aria-labelledby="items-title">
        <h1 id="items-title">Artikli</h1>
        <span className="micro">Artikala: {visible.length}</span>
      </section>

      <div className="payment-banner info items-notice" role="status">
        <span>
          Artikli se učitavaju i izmene se čuvaju preko serverskog API-ja.
        </span>
      </div>

      {actionError && <p className="auth-status bad" role="alert">{actionError}</p>}

      <div className="toolbar toolbar-admin" aria-label="Filteri artikala">
        <label className="search-field">
          <img className="search-ico" src={searchIcon} alt="" aria-hidden="true" />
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
        <button className="button button-red" type="button" onClick={openCreate} disabled={mutating}>
          Novi artikal
        </button>
      </div>

      {selected.length > 0 && (
        <div className="bulk-bar" role="status">
          <span>Izabrano: {selected.length}</span>
          <button
            className="button button-ghost button-small"
            type="button"
            onClick={() => remove(selected)}
            disabled={mutating}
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

      {loading ? (
        <div className="empty-state" role="status">
          <p>Artikli se učitavaju…</p>
        </div>
      ) : loadError ? (
        <div className="empty-state" role="alert">
          <p>Artikli nisu učitani: {loadError}</p>
          <button
            className="button button-red"
            type="button"
            onClick={() => {
              setLoadError('')
              setLoading(true)
              setReloadKey((key) => key + 1)
            }}
          >
            Pokušaj ponovo
          </button>
        </div>
      ) : items.length === 0 ? (
        <div className="empty-state">
          <img src={itemIcon} alt="" aria-hidden="true" width="50" height="50" />
          <p>Nema artikala u ponudi.</p>
          <button className="button button-red" type="button" onClick={openCreate}>
            Novi artikal
          </button>
        </div>
      ) : visible.length === 0 ? (
        <div className="empty-state">
          <span className="empty-icon">
            <img src={searchIcon} alt="" aria-hidden="true" width="22" height="22" />
          </span>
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
              <span className="item-thumb" title={item.photo_path}>
                {item.photo_path
                  ? <img src={itemApi.getPhotoUrl(item.photo_path)} alt={item.name} />
                  : <img src={itemIcon} alt="" aria-hidden="true" />}
              </span>
              <span className="item-info">
                <strong>{item.name}</strong>
                <span className="micro">#{item.item_id} - {item.photo_path}</span>
              </span>
              <span className="item-price">{formatPrice(item.price)} RSD</span>
              <span className="row-actions">
                <button className="button button-outline button-small" type="button" onClick={() => openView(item)} disabled={mutating}>
                  Detalji
                </button>
                <button className="button button-outline button-small" type="button" onClick={() => openEdit(item)} disabled={mutating}>
                  Izmeni
                </button>
                <button className="button button-red button-small" type="button" onClick={() => remove([item.item_id])} disabled={mutating}>
                  Obriši
                </button>
              </span>
            </li>
          ))}
        </ul>
      )}

      {drawer && (
        <>
          <div className="drawer-scrim" aria-hidden="true" onClick={() => {
            if (!mutating && !uploadingImage) setDrawer(null)
          }} />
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
              <button
                className="drawer-close"
                type="button"
                onClick={() => setDrawer(null)}
                disabled={mutating || uploadingImage}
                aria-label="Zatvori"
              >
                <img src={closeIcon} alt="" aria-hidden="true" />
              </button>
            </div>

            {drawer.mode === 'view' ? (
              <>
                <div className="item-preview" title={drawerItem.photo_path}>
                  {drawerItem.photo_path
                    ? <img src={itemApi.getPhotoUrl(drawerItem.photo_path)} alt={drawerItem.name} />
                    : <img src={itemIcon} alt="" aria-hidden="true" />}
                </div>
                <div className="view-row"><span className="micro">ID</span><span className="mono">#{drawerItem.item_id}</span></div>
                <div className="view-row"><span className="micro">Naziv</span><span>{drawerItem.name}</span></div>
                <div className="view-row"><span className="micro">Cena</span><span className="mono">{formatPrice(drawerItem.price)} RSD</span></div>
                <div className="view-row"><span className="micro">Slika</span><span className="mono">{drawerItem.photo_path}</span></div>
                <div className="drawer-actions">
                  <button className="button button-outline" type="button" onClick={() => openEdit(drawerItem)} disabled={mutating}>
                    Izmeni
                  </button>
                  <button className="button button-red" type="button" onClick={() => remove([drawerItem.item_id])} disabled={mutating}>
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

                <label className="auth-field">
                  <span className="micro">Ili izaberi sliku za otpremanje (GIF, JPEG, PNG, WebP; do 90 MB)</span>
                  <input
                    ref={imageInputRef}
                    type="file"
                    accept=".gif,.jpeg,.jpg,.png,.webp,image/gif,image/jpeg,image/png,image/webp"
                    onChange={(event) => {
                      setSelectedImage(event.target.files?.[0] || null)
                      setFormError(null)
                    }}
                    disabled={mutating || uploadingImage}
                  />
                </label>

                {selectedImage && (
                  <div className="drawer-actions">
                    <span className="micro">{selectedImage.name}</span>
                    <button
                      className="button button-outline"
                      type="button"
                      onClick={() => {
                        setSelectedImage(null)
                        if (imageInputRef.current) imageInputRef.current.value = ''
                      }}
                      disabled={mutating || uploadingImage}
                    >
                      Ukloni izbor
                    </button>
                    <button
                      className="button button-outline"
                      type="button"
                      onClick={uploadImage}
                      disabled={mutating || uploadingImage}
                    >
                      {uploadingImage ? 'Otpremanje…' : 'Otpremi sliku'}
                    </button>
                  </div>
                )}

                <div className="item-preview" title={form.photo_path || 'Slika artikla nije izabrana'}>
                  {form.photo_path
                    ? <img src={itemApi.getPhotoUrl(form.photo_path)} alt="Pregled slike artikla" />
                    : <img src={itemIcon} alt="" aria-hidden="true" />}
                </div>

                {formError && <p className="auth-status bad" role="status">{formError}</p>}

                <button className="button button-red auth-full" type="submit" disabled={mutating || uploadingImage}>
                  {mutating ? 'Čuvanje…' : drawer.mode === 'create' ? 'Napravi artikal' : 'Sačuvaj izmene'}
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