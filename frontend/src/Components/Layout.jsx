import { useEffect, useState } from 'react'
import { Link, NavLink, useLocation } from 'react-router'
import { useBasket } from '../Store'
import '../styles/shared.css'
import '../styles/layout.css'
import '../styles/side-menu.css'
import '../styles/tab-menu.css'
import '../styles/feedback.css'

const navItems = [
  { to: '/', label: 'Prodavnica', end: true },
  { to: '/korpa', label: 'Korpa' },
  { to: '/artikli', label: 'Artikli' },
  { to: '/prijava', label: 'Nalog' },
]

function Layout({ children }) {
  const [menuOpen, setMenuOpen] = useState(false)
  const { pathname } = useLocation()
  const { count, toasts, dismissToast, session } = useBasket()
  const visibleNavItems = navItems.filter(
    (item) => item.to !== '/artikli' || session?.user?.admin
  )

  useEffect(() => {
    setMenuOpen(false)
    window.scrollTo(0, 0)
  }, [pathname])

  useEffect(() => {
    const onKey = (event) => {
      if (event.key === 'Escape') setMenuOpen(false)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  useEffect(() => {
    const mq = window.matchMedia('(max-width: 760px)')
    const onChange = (event) => {
      if (event.matches) setMenuOpen(false)
    }
    mq.addEventListener('change', onChange)
    return () => mq.removeEventListener('change', onChange)
  }, [])

  return (
    <>
      <header className="header">
        <div className="header-inner">
          <div className="header-left">
            <button
              className={`icon-button hamburger${menuOpen ? ' menu-open' : ''}`}
              type="button"
              aria-label={menuOpen ? 'Zatvori meni' : 'Otvori meni'}
              aria-expanded={menuOpen}
              onClick={() => setMenuOpen((open) => !open)}
            >
              {menuOpen ? '.ico-zatvori' : '.ico-meni'}
            </button>
            {menuOpen && <span className="menu-title">Glavni meni</span>}
          </div>

          <Link className="brand" to="/" aria-label="Belgrade Marathon, početna">
            <div className="brand-mark">BM</div>
            <div className="edition"><span>GEN.</span><strong>26</strong></div>
          </Link>

          <div className="header-right">
            {session && (
              <Link className="session-chip" to="/prijava">
                .ico {session.user.first_name}
              </Link>
            )}
            <Link className="basket-button" to="/korpa">
              .ico
              Korpa
              {count > 0 && <span className="basket-count">{count}</span>}
            </Link>
            <span className="wordmark">Belgrade<br />Marathon</span>
          </div>
        </div>
      </header>

      <div
        className={`menu-overlay${menuOpen ? ' open' : ''}`}
        aria-hidden="true"
        onClick={() => setMenuOpen(false)}
      />

      <aside className={`side-menu${menuOpen ? ' open' : ''}`} aria-label="Glavni meni" aria-hidden={!menuOpen}>
        {visibleNavItems.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.end}
            className={({ isActive }) => `menu-item${isActive ? ' active' : ''}`}
          >
            <span className="menu-ico">.ico</span>
            {item.label}
          </NavLink>
        ))}
      </aside>

      <main className="page">{children}</main>

      <footer className="footer">
        <span>© 2026 Belgrade Marathon Merch</span>
      </footer>

      <nav className="mobile-tabs" aria-label="Mobilna navigacija">
        {visibleNavItems.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.end}
            className={({ isActive }) => `mobile-tab${isActive ? ' active' : ''}`}
          >
            {item.label}
          </NavLink>
        ))}
      </nav>

      <div className="toast-stack" aria-live="polite">
        {toasts.map((toast) => (
          <div className="toast" key={toast.id} role="status">
            <span>{toast.text}</span>
            {toast.undo && (
              <button
                className="toast-undo"
                type="button"
                onClick={() => { toast.undo(); dismissToast(toast.id) }}
              >
                Poništi
              </button>
            )}
            <button
              className="toast-close"
              type="button"
              onClick={() => dismissToast(toast.id)}
            >
              Zatvori
            </button>
          </div>
        ))}
      </div>
    </>
  )
}

export default Layout