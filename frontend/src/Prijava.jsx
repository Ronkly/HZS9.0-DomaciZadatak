import { useState } from 'react'
import { Link, useNavigate } from 'react-router'
import Layout from './Components/Layout'
import { getApiErrorMessage } from './api/client'
import { userApi } from './api/userApi'
import { useBasket } from './Store'

export default function Prijava() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [status, setStatus] = useState(null)
  const [submitting, setSubmitting] = useState(false)
  const { signIn } = useBasket()
  const navigate = useNavigate()

  const onSubmit = async (event) => {
    event.preventDefault()
    setSubmitting(true)
    setStatus(null)

    try {
      const result = await userApi.login({ email, password })
      await signIn(result.jwt_token)
      navigate('/')
    } catch (error) {
      setStatus({ tone: 'bad', text: getApiErrorMessage(error) })
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <Layout>
      <section className="section-bar" aria-labelledby="account-title">
        <h1 id="account-title">Nalog</h1>
        <span className="micro">Prijava</span>
      </section>

      <section className="auth-wrap" aria-labelledby="login-title">
        <div className="auth-card">
          <h2 id="login-title">Prijavi se</h2>
          <p className="auth-sub">Pristupi svojim porudžbinama i sačuvanoj korpi.</p>

          <form className="auth-form" onSubmit={onSubmit}>
            <label className="auth-field">
              <span className="micro">Email</span>
              <input
                type="email"
                name="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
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
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                placeholder="••••••••"
                autoComplete="current-password"
                required
              />
            </label>

            <div className="auth-row">
              <label className="auth-check">
                <input type="checkbox" /> Zapamti me
              </label>
              <button className="auth-link" type="button">Zaboravljena lozinka?</button>
            </div>

            {status && (
              <p className={`auth-status ${status.tone}`} role="alert">{status.text}</p>
            )}

            <button className="button button-red auth-full" type="submit" disabled={submitting}>
              {submitting ? 'Prijava…' : 'Prijavi se'}
            </button>
          </form>

          <div className="auth-divider"><span className="micro">ili</span></div>

          <Link className="button button-outline auth-full" to="/registracija">Napravi nalog</Link>

        </div>
      </section>
    </Layout>
  )
}
