import { useState } from 'react'
import { Link } from 'react-router'
import Layout from './Components/Layout'
import { getApiErrorMessage } from './api/client'
import { userApi } from './api/userApi'
import eyeOpenIcon from './Assets/eye-open-svgrepo-com.svg'
import eyeCloseIcon from './Assets/eye-close-svgrepo-com.svg'

const emptyForm = {
  first_name: '',
  last_name: '',
  email: '',
  password: '',
  password_confirm: '',
}

export default function Registracija() {
  const [form, setForm] = useState(emptyForm)
  const [showPassword, setShowPassword] = useState(false)
  const [showConfirm, setShowConfirm] = useState(false)
  const [status, setStatus] = useState(null)
  const [submitting, setSubmitting] = useState(false)

  const confirmTyped = form.password_confirm.length > 0
  const passwordsMatch = form.password === form.password_confirm

  const update = (key) => (event) => {
    setForm((current) => ({ ...current, [key]: event.target.value }))
    setStatus(null)
  }

  const onSubmit = async (event) => {
    event.preventDefault()
    const first = form.first_name.trim()
    const last = form.last_name.trim()
    if (!first || !last) {
      setStatus({ tone: 'bad', text: 'Ime i prezime ne mogu biti prazni.' })
      return
    }
    if (!form.password) {
      setStatus({ tone: 'bad', text: 'Lozinka je obavezna.' })
      return
    }
    if (!passwordsMatch) {
      setStatus({ tone: 'bad', text: 'Lozinke se ne poklapaju. Proveri unos pa pokušaj ponovo.' })
      return
    }

    setSubmitting(true)
    setStatus(null)
    try {
      await userApi.register({
        first_name: form.first_name,
        last_name: form.last_name,
        email: form.email,
        password: form.password,
      })
      setStatus({ tone: 'info', text: 'Nalog je napravljen. Sada možeš da se prijaviš.' })
    } catch (error) {
      setStatus({ tone: 'bad', text: getApiErrorMessage(error) })
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <Layout>
      <section className="section-bar" aria-labelledby="register-title">
        <h1 id="register-title">Nalog</h1>
        <span className="micro">Registracija</span>
      </section>

      <div className="payment-banner info" role="status">
        <span>
          Lokalni režim: nalog se čuva u ovom pregledaču i možeš odmah da se prijaviš.
        </span>
      </div>

      <section className="auth-wrap" aria-labelledby="signup-title">
        <div className="auth-card auth-card-wide">
          <h2 id="signup-title">Napravi nalog</h2>
          <p className="auth-sub">Jedan nalog za porudžbine, praćenje isporuke i sačuvanu korpu.</p>

          <form className="auth-form" onSubmit={onSubmit}>
            <div className="auth-name-row">
              <label className="auth-field">
                <span className="micro">Ime</span>
                <input
                  name="first_name"
                  value={form.first_name}
                  onChange={update('first_name')}
                  placeholder="Petar"
                  autoComplete="given-name"
                  required
                />
              </label>
              <label className="auth-field">
                <span className="micro">Prezime</span>
                <input
                  name="last_name"
                  value={form.last_name}
                  onChange={update('last_name')}
                  placeholder="Petrović"
                  autoComplete="family-name"
                  required
                />
              </label>
            </div>

            <label className="auth-field">
              <span className="micro">Email</span>
              <input
                type="email"
                name="email"
                value={form.email}
                onChange={update('email')}
                placeholder="ime@primer.rs"
                autoComplete="email"
                required
              />
            </label>

            <label className="auth-field">
              <span className="micro">Lozinka</span>
              <span className="field-box">
                <input
                  type={showPassword ? 'text' : 'password'}
                  name="password"
                  value={form.password}
                  onChange={update('password')}
                  placeholder="••••••••"
                  autoComplete="new-password"
                  required
                />
                <button
                  className="field-toggle"
                  type="button"
                  aria-label={showPassword ? 'Sakrij lozinku' : 'Prikaži lozinku'}
                  aria-pressed={showPassword}
                  onClick={() => setShowPassword((value) => !value)}
                >
                  <img
                    src={showPassword ? eyeOpenIcon : eyeCloseIcon}
                    alt=""
                    aria-hidden="true"
                    width="17"
                    height="17"
                  />
                </button>
              </span>
            </label>

            <label className="auth-field">
              <span className="micro">Potvrda lozinke</span>
              <span className="field-box">
                <input
                  type={showConfirm ? 'text' : 'password'}
                  name="password_confirm"
                  value={form.password_confirm}
                  onChange={update('password_confirm')}
                  placeholder="Ponovi lozinku"
                  autoComplete="new-password"
                  required
                />
                <button
                  className="field-toggle"
                  type="button"
                  aria-label={showConfirm ? 'Sakrij potvrdu lozinke' : 'Prikaži potvrdu lozinke'}
                  aria-pressed={showConfirm}
                  onClick={() => setShowConfirm((value) => !value)}
                >
                  <img
                    src={showConfirm ? eyeOpenIcon : eyeCloseIcon}
                    alt=""
                    aria-hidden="true"
                    width="17"
                    height="17"
                  />
                </button>
              </span>
              {confirmTyped && (
                <span className={`field-hint ${passwordsMatch ? 'ok' : 'bad'}`} role="status">
                  {passwordsMatch ? 'Lozinke se poklapaju' : 'Lozinke se ne poklapaju'}
                </span>
              )}
            </label>

            {status && <p className={`auth-status ${status.tone}`} role="status">{status.text}</p>}

            <button className="button button-red auth-full" type="submit" disabled={submitting}>
              {submitting ? 'Pravljenje naloga…' : 'Napravi nalog'}
            </button>
          </form>

          <p className="auth-switch">Već imaš nalog? <Link to="/prijava">Prijavi se</Link></p>
        </div>
      </section>
    </Layout>
  )
}