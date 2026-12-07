import { useState } from 'react'
import { Link, useNavigate } from 'react-router'
import Layout from './Components/Layout'
import { getApiErrorMessage } from './api/client'
import { userApi } from './api/userApi'
import { useBasket } from './useBasket'

export default function Prijava() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [status, setStatus] = useState(null)
  const [submitting, setSubmitting] = useState(false)
  const [passwordForm, setPasswordForm] = useState({
    old_password: '',
    new_password: '',
    confirm_password: '',
  })
  const [passwordStatus, setPasswordStatus] = useState(null)
  const [passwordSubmitting, setPasswordSubmitting] = useState(false)
  const { signIn, session, setSession, signOut, jwt } = useBasket()
  const navigate = useNavigate()

  const updatePasswordField = (field) => (event) => {
    setPasswordForm((current) => ({ ...current, [field]: event.target.value }))
  }

  const onPasswordSubmit = async (event) => {
    event.preventDefault()
    setPasswordStatus(null)

    if (passwordForm.new_password !== passwordForm.confirm_password) {
      setPasswordStatus({ tone: 'bad', text: 'Nove lozinke se ne poklapaju.' })
      return
    }

    setPasswordSubmitting(true)
    try {
      await userApi.changePassword({
        old_password: passwordForm.old_password,
        new_password: passwordForm.new_password,
      }, jwt)
      setPasswordForm({ old_password: '', new_password: '', confirm_password: '' })
      setPasswordStatus({ tone: 'info', text: 'Lozinka je promenjena.' })
    } catch (error) {
      setPasswordStatus({ tone: 'bad', text: getApiErrorMessage(error) })
    } finally {
      setPasswordSubmitting(false)
    }
  }

  const onSubmit = async (event) => {
    event.preventDefault()
    setSubmitting(true)
    setStatus(null)

    try {
      const result = await userApi.login({ email, password })
      const user = await userApi.me(result.jwt_token)
      await signIn(result.jwt_token)
      setSession({ user, local: false })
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
        <span className="micro">{session ? 'Prijavljen' : 'Prijava'}</span>
      </section>

      <div className="payment-banner info" role="status">
        <span>Prijava se obavlja preko servera.</span>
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
                {session.user.admin && <Link className="button button-outline" to="/artikli">Artikli</Link>}
                <Link className="button button-outline" to="/korpa">Korpa</Link>
                <button className="button button-red" type="button" onClick={signOut}>Odjava</button>
              </div>
              {session.local || !jwt ? (
                <p className="auth-status info" role="status">
                  Promena lozinke je dostupna za serverski nalog.
                </p>
              ) : (
                <>
                  <div className="auth-divider"><span className="micro">Promena lozinke</span></div>
                  <form className="auth-form" onSubmit={onPasswordSubmit}>
                    <label className="auth-field">
                      <span className="micro">Trenutna lozinka</span>
                      <input
                        type="password"
                        name="old_password"
                        value={passwordForm.old_password}
                        onChange={updatePasswordField('old_password')}
                        autoComplete="current-password"
                        required
                      />
                    </label>
                    <label className="auth-field">
                      <span className="micro">Nova lozinka</span>
                      <input
                        type="password"
                        name="new_password"
                        value={passwordForm.new_password}
                        onChange={updatePasswordField('new_password')}
                        autoComplete="new-password"
                        minLength={8}
                        required
                      />
                    </label>
                    <label className="auth-field">
                      <span className="micro">Potvrdi novu lozinku</span>
                      <input
                        type="password"
                        name="confirm_password"
                        value={passwordForm.confirm_password}
                        onChange={updatePasswordField('confirm_password')}
                        autoComplete="new-password"
                        minLength={8}
                        required
                      />
                    </label>
                    {passwordStatus && (
                      <p className={`auth-status ${passwordStatus.tone}`} role={passwordStatus.tone === 'bad' ? 'alert' : 'status'}>
                        {passwordStatus.text}
                      </p>
                    )}
                    <button className="button button-red auth-full" type="submit" disabled={passwordSubmitting}>
                      {passwordSubmitting ? 'Čuvanje…' : 'Promeni lozinku'}
                    </button>
                  </form>
                </>
              )}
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

                {status && <p className={`auth-status ${status.tone}`} role="alert">{status.text}</p>}

                <button className="button button-red auth-full" type="submit" disabled={submitting}>
                  {submitting ? 'Prijava…' : 'Prijavi se'}
                </button>
              </form>

              <div className="auth-divider"><span className="micro">ili</span></div>

              <Link className="button button-outline auth-full" to="/registracija">Napravi nalog</Link>
            </>
          )}
        </div>
      </section>
    </Layout>
  )
}
