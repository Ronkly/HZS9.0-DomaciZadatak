import Layout from './Components/Layout'

const products = [
  { id: 1, name: 'BG Maraton majica 2027', category: 'Odeća', price: '2.490', stock: 40 },
  { id: 2, name: 'Muehova duks', category: 'Odeća', price: '4.990', stock: 25 },
  { id: 3, name: 'Trkačka kapa', category: 'Odeća', price: '1.790', stock: 60 },
  { id: 4, name: 'Trkačke čarape', category: 'Odeća', price: '990', stock: 90 },
  { id: 5, name: 'BG flašica 750 ml', category: 'Oprema', price: '1.290', stock: 80 },
  { id: 6, name: 'Pojas za startni broj', category: 'Oprema', price: '690', stock: 140 },
  { id: 7, name: 'Medalja replika 2026', category: 'Suveniri', price: '990', stock: 120 },
  { id: 8, name: 'Senf', category: 'Suveniri', price: '1.490', stock: 50 },
  { id: 9, name: 'Poster ruta Beograd', category: 'Suveniri', price: '890', stock: 200 },
]

function App() {
  return (
    <Layout>
      <section className="section-bar" aria-labelledby="shop-title">
        <h1 id="shop-title">Prodavnica</h1>
        <span className="micro">9 artikala</span>
      </section>

      <div className="toolbar" aria-label="Filteri proizvoda">
        <label className="search-field">
          <svg viewBox="0 0 20 20" aria-hidden="true"><circle cx="8.5" cy="8.5" r="5.5" /><path d="m13 13 4 4" /></svg>
          <input type="search" placeholder="Pretraži merch…" aria-label="Pretraga" />
        </label>
        <select aria-label="Kategorija" defaultValue="all">
          <option value="all">Sve kategorije</option>
          <option>Odeća</option>
          <option>Oprema</option>
          <option>Suveniri</option>
        </select>
        <select aria-label="Sortiranje" defaultValue="default">
          <option value="default">Podrazumevano</option>
          <option>Cena rastuće</option>
          <option>Cena opadajuće</option>
        </select>
      </div>

      <section className="product-grid" aria-label="Artikli">
        {products.map((product) => (
          <article className="product-card" key={product.id}>
            <div className="product-visual">
              <span className="image-placeholder">.png</span>
            </div>
            <div className="product-content">
              <span className="micro category">{product.category}</span>
              <h2>{product.name}</h2>
              <div className="product-bottom">
                <span className="price">{product.price} RSD</span>
                <button className="add-button" type="button" aria-label={`Dodaj ${product.name} u korpu`}>
                  +
                </button>
              </div>
              <span className="stock">{product.stock} na stanju</span>
            </div>
          </article>
        ))}
      </section>

      <section className="tracking-panel" aria-labelledby="tracking-title">
        <div className="tracking-icon" aria-hidden="true">
          .ico
        </div>
        <div className="tracking-content">
          <h2 id="tracking-title">Prati porudžbinu</h2>
          <p>Unesi broj porudžbine i pogledaj status isporuke.</p>
          <div className="tracking-form">
            <input type="text" placeholder="BG-2601" aria-label="Broj porudžbine" />
            <button className="button button-dark" type="button">Proveri</button>
          </div>
        </div>
      </section>
    </Layout>
  )
}

export default App