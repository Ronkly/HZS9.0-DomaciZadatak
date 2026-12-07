import { useState } from 'react'
import { Link } from 'react-router'
import Layout from './Components/Layout'
import { formatPrice } from './formatPrice'
import { useBasket } from './useBasket'
import {
  clearCheckoutCart,
  readCheckoutAddress,
  saveCheckoutAddress,
  saveCheckoutCart,
} from './checkoutStorage'
import './styles/cart.css'
import basketIcon from './Assets/Korpa.webp'
import { getApiErrorMessage } from './api/client'
import { itemApi } from './api/itemApi'
import { paymentApi } from './api/paymentApi'

export default function Korpa() {
  const { entries, count, total, removeItem, clearBasket, jwt, basketError } = useBasket()
  const [status, setStatus] = useState(null)
  const [checkingOut, setCheckingOut] = useState(false)
  const [address, setAddress] = useState(readCheckoutAddress)

  const onCheckout = async () => {
    if (!jwt) {
      setStatus({ tone: 'bad', text: 'Prijavi se pre nego što nastaviš na plaćanje.' })
      return
    }

    if (!saveCheckoutCart(entries)) {
      setStatus({
        tone: 'bad',
        text: 'Korpu nije moguće sačuvati za potvrdu kupovine. Proveri dozvole za skladište pregledača.',
      })
      return
    }
    if (!saveCheckoutAddress(address.trim())) {
      setStatus({
        tone: 'bad',
        text: 'Adresu nije moguće sačuvati. Proveri dozvole za skladište pregledača.',
      })
      return
    }

    setCheckingOut(true)
    setStatus(null)
    try {
      const result = await paymentApi.createCheckoutSession(jwt)
      const checkoutUrl = new URL(result.checkout_url)
      if (checkoutUrl.protocol !== 'https:') {
        throw new Error('Stripe checkout URL must use HTTPS')
      }
      window.location.assign(checkoutUrl.href)
    } catch (error) {
      clearCheckoutCart()
      setStatus({ tone: 'bad', text: getApiErrorMessage(error) })
      setCheckingOut(false)
    }
  }

  return (
    <Layout>
      <section className="section-bar" aria-labelledby="cart-title">
        <h1 id="cart-title">Korpa</h1>
        <span className="micro">Artikala: {count}</span>
      </section>

      {basketError && (
        <p className="auth-status bad" role="alert">
          Korpa nije uspela da se sinhronizuje sa serverom: {basketError}
        </p>
      )}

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
            {entries.map((item, index) => (
              <li className="korpa-row" key={`${item.item_id}-${index}`}>
                <span className="korpa-thumb" title={item.photo_path}>
                  {item.photo_path
                    ? <img src={itemApi.getPhotoUrl(item.photo_path)} alt={item.name} />
                    : '.png'}
                </span>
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
            <label className="checkout-address">
              <span className="micro">Adresa za isporuku (nije obavezna)</span>
              <textarea
                rows="3"
                maxLength="500"
                value={address}
                onChange={(event) => setAddress(event.target.value)}
                placeholder="Unesi ulicu, broj, grad i poštanski broj"
                disabled={checkingOut}
              />
            </label>
            <div className="korpa-total">
              <span className="micro">Ukupno</span>
              <strong className="price">{formatPrice(total)} RSD</strong>
              <span className="micro">Cene su u RSD; Stripe konvertuje sredstva u valutu isplate naloga.</span>
            </div>
            <div className="korpa-actions">
              <button className="button button-outline" type="button" onClick={() => clearBasket()}>
                Isprazni korpu
              </button>
              <button
                className="button button-red"
                type="button"
                onClick={onCheckout}
                disabled={checkingOut}
              >
                {checkingOut ? 'Preusmeravanje…' : 'Nastavi na plaćanje'}
              </button>
            </div>
            {status && (
              <p className={`auth-status ${status.tone}`} role="status">
                {status.text}
                {status.link && <> <Link className="auth-link" to="/prijava">Prijavi se</Link></>}
              </p>
            )}
          </div>
        </>
      )}
    </Layout>
  )
}