import { useState } from 'react'
import { Link } from 'react-router'
import Layout from './Components/Layout'
import { formatPrice, plural, useBasket } from './Store'
import { syncBasket } from './api/api'
import { redirectToStripeCheckout } from './stripe'
import './styles/cart.css'

export default function Korpa() {
  const { entries, count, total, removeItem, clearBasket, session, notify } = useBasket()
  const [status, setStatus] = useState(null)
  const [busy, setBusy] = useState(false)

  const startCheckout = async () => {
    if (!session) {
      setStatus({ tone: 'bad', text: 'Prijavi se da bi nastavio na plaćanje.', link: true })
      return
    }
    if (session.local) {
      setStatus({
        tone: 'info',
        text: 'Lokalna sesija: Stripe checkout zahteva backend i serversku prijavu. Za demo možeš simulirati plaćanje.',
        simulate: true,
      })
      return
    }
    setBusy(true)
    setStatus(null)
    try {
      await syncBasket(session.token, entries)
      await redirectToStripeCheckout({ token: session.token })
    } catch (error) {
      setStatus({ tone: 'bad', text: error.message })
      setBusy(false)
    }
  }

  const simulatePayment = () => {
    clearBasket(true)
    setStatus(null)
    notify('Lokalna simulacija: plaćanje uspešno, korpa je ispražnjena.')
  }

  return (
    <Layout>
      <section className="section-bar" aria-labelledby="cart-title">
        <h1 id="cart-title">Korpa</h1>
        <span className="micro">{plural(count, 'artikal', 'artikla', 'artikala')}</span>
      </section>

      {count === 0 ? (
        <div className="empty-state">
          <span className="empty-icon">.ico-korpa</span>
          <p>Korpa je trenutno prazna.</p>
          <span className="micro">Artikle dodaješ dugmetom + u prodavnici</span>
          <Link className="button button-dark" to="/">Nazad u prodavnicu</Link>
        </div>
      ) : (
        <>
          <ul className="korpa-list" aria-label="Artikli u korpi">
            {entries.map((item) => (
              <li className="korpa-row" key={item.item_id}>
                <span className="korpa-thumb" title={item.photo_path}>.png</span>
                <span className="korpa-info">
                  <strong>{item.name}</strong>
                  <span className="micro">{item.photo_path}</span>
                </span>
                <span className="price">{formatPrice(item.price)} RSD</span>
                <button
                  className="button button-outline korpa-remove"
                  type="button"
                  onClick={() => removeItem(item)}
                >
                  Ukloni
                </button>
              </li>
            ))}
          </ul>

          <div className="korpa-summary">
            <div className="korpa-total">
              <span className="micro">Ukupno</span>
              <strong className="price">{formatPrice(total)} RSD</strong>
              <span className="micro">Plaćanje: Stripe Checkout (EUR)</span>
            </div>
            <div className="korpa-actions">
              <button className="button button-outline" type="button" onClick={() => clearBasket()}>
                Isprazni korpu
              </button>
              <button
                className="button button-red"
                type="button"
                disabled={busy}
                onClick={startCheckout}
              >
                {busy ? 'Otvaram Stripe…' : 'Nastavi na plaćanje'}
              </button>
            </div>
            {status && (
              <p className={`auth-status ${status.tone}`} role="status">
                {status.text}
                {status.link && <> <Link className="auth-link" to="/prijava">Prijavi se</Link></>}
                {status.simulate && (
                  <>
                    {' '}
                    <button className="auth-link" type="button" onClick={simulatePayment}>
                      Simuliraj uspešno plaćanje
                    </button>
                  </>
                )}
              </p>
            )}
          </div>
        </>
      )}
    </Layout>
  )
}