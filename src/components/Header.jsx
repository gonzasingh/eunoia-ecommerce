import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, NavLink, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { List, MagnifyingGlass, ShoppingBag, SignOut, User, X } from '@phosphor-icons/react';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { useProducts } from '../context/ProductsContext';
import { CATEGORIES } from '../utils/constants';

const NAV_CATEGORIES = Object.entries(CATEGORIES).filter(([k]) => k !== 'otros');
const NAV_PANEL = [
  ['/socios', 'Ventas', true],
  ['/socios/stock', 'Stock', false],
  ['/socios/caja', 'Caja', false],
  ['/socios/banners', 'Banners', false],
  ['/socios/notificaciones', 'Notificaciones', false],
];

const SCROLL_MIN = 8;

const linkClass = ({ isActive }) => (isActive ? 'navbar__enlace navbar__enlace--activo' : 'navbar__enlace');

export default function Header() {
  const { count } = useCart();
  const { products, loading } = useProducts();
  const { user, isAdmin, logout } = useAuth();
  const loc = useLocation();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const [bump, setBump] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [stuck, setStuck] = useState(false);
  const first = useRef(true);
  const headerRef = useRef(null);
  const toggleRef = useRef(null);

  const enPanel = isAdmin && loc.pathname.startsWith('/socios');
  const inicial = (user?.email || '?').charAt(0).toUpperCase();

  const categorias = useMemo(() => {
    const conStock = new Set(products.filter((p) => p.stock > 0).map((p) => p.category));
    return NAV_CATEGORIES.filter(([k]) => conStock.has(k));
  }, [products]);

  const closeMenu = () => setMenuOpen(false);

  useEffect(() => {
    if (first.current) {
      first.current = false;
      return undefined;
    }
    setBump(true);
    const t = setTimeout(() => setBump(false), 400);
    return () => clearTimeout(t);
  }, [count]);

  useEffect(() => {
    setMenuOpen(false);
  }, [loc.pathname]);

  useEffect(() => {
    const el = headerRef.current;
    if (!el) return undefined;
    const onScroll = () => {
      const top = parseFloat(getComputedStyle(el).top) || 0;
      setStuck(window.scrollY > SCROLL_MIN && el.getBoundingClientRect().top <= top + 1);
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
    };
  }, [loc.pathname, enPanel]);

  useEffect(() => {
    if (!menuOpen) return undefined;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') {
        setMenuOpen(false);
        toggleRef.current?.focus();
      }
    };
    const onPointerDown = (e) => {
      if (!e.target.closest('.navbar')) setMenuOpen(false);
    };
    document.addEventListener('keydown', onKeyDown);
    document.addEventListener('pointerdown', onPointerDown);
    return () => {
      document.removeEventListener('keydown', onKeyDown);
      document.removeEventListener('pointerdown', onPointerDown);
    };
  }, [menuOpen]);

  const inCategory = loc.pathname.startsWith('/category/');

  const onSearch = (e) => {
    const v = e.target.value;
    const pathname = inCategory ? loc.pathname : '/';
    navigate({ pathname, search: v ? `?q=${encodeURIComponent(v)}` : '' }, { replace: pathname === loc.pathname });
  };

  const onSearchKey = (e) => {
    if (e.key === 'Enter') {
      e.currentTarget.blur();
      closeMenu();
    }
  };

  const salir = async () => {
    const { soltarDispositivo } = await import('../admin/useNotificaciones');
    await soltarDispositivo(user.uid).catch(() => {});
    await logout();
    navigate('/');
  };

  const barClass = ['navbar', stuck ? 'navbar--pildora' : '', menuOpen ? 'navbar--menu' : '']
    .filter(Boolean)
    .join(' ');

  return (
    <header ref={headerRef} className={barClass}>
      <div className="navbar__contenido">
        <Link className="navbar__marca" to="/" aria-label="eunoia 925, ir al inicio" onClick={closeMenu}>
          <img className="navbar__logo" src="/img/logo-wordmark.png" alt="eunoia 925" width="1834" height="451" />
        </Link>

        <div id="menu-principal" className={menuOpen ? 'navbar__menu navbar__menu--abierto' : 'navbar__menu'}>
          {enPanel ? (
            <nav aria-label="Panel de socios">
              <ul className="navbar__lista">
                {NAV_PANEL.map(([to, label, end]) => (
                  <li key={to}>
                    <NavLink className={linkClass} to={to} end={end} onClick={closeMenu}>
                      {label}
                    </NavLink>
                  </li>
                ))}
                <li className="navbar__item-aparte">
                  <Link className="navbar__enlace" to="/" onClick={closeMenu}>
                    Ver tienda
                  </Link>
                </li>
              </ul>
            </nav>
          ) : (
            <>
              <nav aria-label="Categorías">
                <ul className="navbar__lista">
                  <li className="navbar__item-inicio">
                    <NavLink className={linkClass} to="/" end onClick={closeMenu}>
                      Todo
                    </NavLink>
                  </li>
                  {!loading &&
                    categorias.map(([k, label]) => (
                      <li key={k} className="navbar__item-categoria">
                        <NavLink className={linkClass} to={`/category/${k}`} onClick={closeMenu}>
                          {label}
                        </NavLink>
                      </li>
                    ))}
                </ul>
              </nav>

              <label className="navbar__buscar">
                <MagnifyingGlass aria-hidden="true" />
                <input
                  type="search"
                  placeholder="Buscar joyas…"
                  aria-label="Buscar productos"
                  value={params.get('q') || ''}
                  onChange={onSearch}
                  onKeyDown={onSearchKey}
                />
              </label>
            </>
          )}
        </div>

        {isAdmin ? (
          <Link
            className="navbar__boton navbar__inicial"
            to="/socios"
            aria-label={`Panel de socios, sesión de ${user.email}`}
            title={user.email}
          >
            {inicial}
          </Link>
        ) : (
          <Link className="navbar__boton" to="/socios" aria-label="Socios" title="Socios">
            <User aria-hidden="true" />
          </Link>
        )}

        {enPanel ? (
          <button type="button" className="navbar__boton" onClick={salir} aria-label="Cerrar sesión" title="Cerrar sesión">
            <SignOut aria-hidden="true" />
          </button>
        ) : (
          <Link
            className={`navbar__boton${bump ? ' bump' : ''}`}
            to="/cart"
            aria-label={count > 0 ? `Ver carrito: ${count} ${count === 1 ? 'unidad' : 'unidades'}` : 'Ver carrito, vacío'}
          >
            <ShoppingBag aria-hidden="true" weight={count > 0 ? 'fill' : 'regular'} />
            {count > 0 && <span className="navbar__contador">{count}</span>}
          </Link>
        )}

        <button
          ref={toggleRef}
          type="button"
          className="navbar__hamburguesa"
          aria-expanded={menuOpen}
          aria-controls="menu-principal"
          aria-label={menuOpen ? 'Cerrar menú' : 'Abrir menú'}
          onClick={() => setMenuOpen((o) => !o)}
        >
          {menuOpen ? <X aria-hidden="true" /> : <List aria-hidden="true" />}
        </button>
      </div>
    </header>
  );
}
