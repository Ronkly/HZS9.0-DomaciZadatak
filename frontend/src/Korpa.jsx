import { Link } from 'react-router'
import Layout from './Components/Layout'

export default function Korpa() {
  return (
    <Layout>
      <section className="section-bar" aria-labelledby="cart-title">
        <h1 id="cart-title">Korpa</h1>
        <span className="micro">0 artikala</span>
      </section>

      <div className="empty-state">
        <div className="empty-icon" aria-hidden="true">
            .ico
        </div>
        <p>Korpa je trenutno prazna.</p>
        <span className="micro">Artikle dodaješ dugmetom + u prodavnici</span>
        <Link className="button button-dark" to="/">Nazad u prodavnicu</Link>
      </div>
    </Layout>
  )
}