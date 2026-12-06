import { useEffect, useState } from 'react'
import { Link, NavLink, useLocation } from 'react-router'
import '../App.css'

const navItems = [
    { to: '/', label: 'Prodavnica' },
    { to: '/korpa', label: 'Korpa' },
    { to: '/prijava', label: 'Nalog' },
]

export default function Layout({ children }) {
    const [menuOpen, setMenuOpen] = useState(false)
    const { pathname } = useLocation()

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
                            aria-expanded={menuOpen}
                            onClick={() => setMenuOpen((open) => !open)}
                        >
                            <svg viewBox="0 0 20 20" aria-hidden="true">
                                {menuOpen
                                    ? <path d="M5 5l10 10M15 5L5 15" />
                                    : <path d="M3 5h14M3 10h14M3 15h14" />}
                            </svg>
                        </button>
                        {menuOpen && <span className="menu-title">Glavni meni</span>}
                    </div>

                    <Link className="brand" to="/" aria-label="Belgrade Marathon, početna">
                        <div className="brand-mark">BM</div>
                        <div className="edition"><span>GEN.</span><strong>26</strong></div>
                    </Link>

                    <div className="header-right">
                        <Link className="basket-button" to="/korpa">
                            .ico
                            Korpa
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
                <div className="menu-content">
                    {navItems.map((item) => (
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
                </div>
            </aside>

            <main className="page">{children}</main>

            <footer className="footer">
                <span>© 2026 Belgrade Marathon Merch</span>
            </footer>

            <nav className="mobile-tabs" aria-label="Mobilna navigacija">
                {navItems.map((item) => (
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
        </>
    )
}
