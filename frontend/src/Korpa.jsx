import { useState } from 'react'
import { Link, useNavigate } from 'react-router'
import Layout from './Components/Layout'
import { formatPrice, useBasket } from './Store'
import { saveCheckoutCart } from './checkoutStorage'
import './styles/cart.css'
import basketIcon from './Assets/Korpa.webp'

export default function Korpa() {
  const { entries, count, total, removeItem, clearBasket, session } = useBasket()
  const [status, setStatus] = useState(null)
  const navigate = useNavigate()

  const saveForPayment = () => {
    if (saveCheckoutCart(entries)) return true
    setStatus({
      tone: 'bad',
      text: 'Korpu nije moguće sačuvati lokalno. Proveri dozvole za skladište pregledača.',
    })
    return false
  }

  const startCheckout = () => {
    if (!session) {
      setStatus({ tone: 'bad', text: 'Prijavi se da bi nastavio na plaćanje.', link: true })
      return
    }
    if (!saveForPayment()) return
    setStatus({
      tone: 'info',
      text: 'Korpa je sačuvana lokalno. Backend nije povezan, pa plaćanje možeš da simuliraš ispod.',
      simulate: true,
    })
  }

  const simulatePayment = () => {
    if (!saveForPayment()) return
    navigate('/?payment=success&session_id=local-demo')
  }

  return (
    <Layout>
      <section className="section-bar" aria-labelledby="cart-title">
        <h1 id="cart-title">Korpa</h1>
        <span className="micro">Artikala: {count}</span>
      </section>

      {count === 0 ? (
        <div className="empty-state">
          <span className="empty-icon"><img src={basketIcon} alt="Korpa je prazna" height="50" width="50" /></span>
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
              <span className="micro">Plaćanje: lokalna demo-simulacija</span>
            </div>
            <div className="korpa-actions">
              <button className="button button-outline" type="button" onClick={() => clearBasket()}>
                Isprazni korpu
              </button>
              <button
                className="button button-red"
                type="button"
                onClick={startCheckout}
              >
                Nastavi na plaćanje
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