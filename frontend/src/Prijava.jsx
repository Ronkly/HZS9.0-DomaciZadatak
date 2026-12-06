import { Link } from 'react-router'
import Layout from './Components/Layout'

export default function Prijava() {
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

          <form className="auth-form" onSubmit={(event) => event.preventDefault()}>
            <label className="auth-field">
              <span className="micro">Email</span>
              <input type="email" name="email" placeholder="ime@primer.rs" autoComplete="email" required />
            </label>

            <label className="auth-field">
              <span className="micro">Lozinka</span>
              <input type="password" name="password" placeholder="••••••••" autoComplete="current-password" required />
            </label>

            <div className="auth-row">
              <label className="auth-check">
                <input type="checkbox" /> Zapamti me
              </label>
              <button className="auth-link" type="button">Zaboravljena lozinka?</button>
            </div>

            <button className="button button-red auth-full" type="submit">Prijavi se</button>
          </form>

          <div className="auth-divider"><span className="micro">ili</span></div>

          <Link className="button button-outline auth-full" to="/registracija">Napravi nalog</Link>

          <p className="auth-note micro">Prijava još nije povezana sa serverom</p>
        </div>
      </section>
    </Layout>
  )
}
