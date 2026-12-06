import { useState } from 'react'
import { Link, useNavigate } from 'react-router'
import Layout from './Components/Layout'
import { useBasket } from './Store'
import './styles/auth.css'

export default function Prijava() {
  const { session, setSession, notify, authenticate } = useBasket()
  const navigate = useNavigate()
  const [form, setForm] = useState({ email: '', password: '' })
  const [status, setStatus] = useState(null)

  const update = (key) => (event) => {
    setForm((current) => ({ ...current, [key]: event.target.value }))
    setStatus(null)
  }

  const onSubmit = (event) => {
    event.preventDefault()
    const user = authenticate(form.email, form.password)
    if (!user) {
      setStatus({
        tone: 'bad',
        text: 'Pogrešan email ili lozinka. Proveri podatke i pokušaj ponovo.',
      })
      return
    }
    setSession({ local: true, token: `local-${user.id}`, user })
    notify(`Dobrodošao, ${user.first_name}.`)
    navigate('/')
  }

  const logout = () => {
    setSession(null)
    notify('Odjavljen si.')
  }

  const fillDemo = () => {
    setForm({ email: 'senf.mueholic@email.com', password: 'senf123' })
    setStatus(null)
  }

  return (
    <Layout>
      <section className="section-bar" aria-labelledby="account-title">
        <h1 id="account-title">Nalog</h1>
        <span className="micro">{session ? 'Prijavljen' : 'Prijava'}</span>
      </section>

      <div className="payment-banner info" role="status">
        <span>
          Lokalni režim: prijava radi bez servera i koristi naloge sačuvane u ovom pregledaču.
        </span>
      </div>

      <section className="auth-wrap" aria-labelledby="login-title">
        <div className="auth-card">
          {session ? (
            <>
              <h2 id="login-title">{session.user.first_name} {session.user.last_name}</h2>
              <p className="auth-sub">{session.user.email}</p>
              <div className="view-row">
                <span className="micro">Uloga</span>
                <span className={`user-role${session.user.admin ? ' admin' : ''}`}>
                  {session.user.admin ? 'Admin' : 'Korisnik'}
                </span>
              </div>
              <div className="view-row">
                <span className="micro">Sesija</span>
                <span className="mono">{session.local ? 'lokalna' : 'serverska'}</span>
              </div>
              <div className="drawer-actions">
                {session.user.admin && (
                  <>
                    <Link className="button button-outline" to="/artikli">Artikli</Link>
                  </>
                )}
                <Link className="button button-outline" to="/korpa">Korpa</Link>
                <button className="button button-red" type="button" onClick={logout}>Odjava</button>
              </div>
            </>
          ) : (
            <>
              <h2 id="login-title">Prijavi se</h2>
              <p className="auth-sub">Pristupi svojim porudžbinama i sačuvanoj korpi.</p>

              <form className="auth-form" onSubmit={onSubmit}>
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
                  <input
                    type="password"
                    name="password"
                    value={form.password}
                    onChange={update('password')}
                    placeholder="••••••••"
                    autoComplete="current-password"
                    required
                  />
                </label>

                {status && <p className={`auth-status ${status.tone}`} role="status">{status.text}</p>}

                <button className="button button-red auth-full" type="submit">Prijavi se</button>
              </form>

              <div className="auth-divider"><span className="micro">ili</span></div>

              <Link className="button button-outline auth-full" to="/registracija">Napravi nalog</Link>

              <div className="drawer-actions">
                <button className="button button-outline button-small" type="button" onClick={fillDemo}>
                  Popuni demo admin nalog
                </button>
              </div>
              <p className="auth-note micro">senf.mueholic@email.com / senf123</p>
            </>
          )}
        </div>
      </section>
    </Layout>
  )
}
