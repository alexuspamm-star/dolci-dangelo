import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { useShop, useText } from '../store/ShopContext';
import type { Location } from '../types';
import { packagingName, priceWithPackaging } from '../data/packaging';
import { money } from '../utils';

/** Rotta della sezione in cui vive un dolce. */
const routeFor = (location: Location) =>
  location === 'vetrina' ? '/vetrina' : location === 'freezer' ? '/freezer' : '/bancone';

export function Navbar() {
  const {
    state,
    cartCount,
    cartTotal,
    setQty,
    removeFromCart,
    cartOpen,
    setCartOpen,
    productById,
  } = useShop();
  const t = useText();
  const wrapRef = useRef<HTMLDivElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const location = useLocation();
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    setCartOpen(false);
    setMenuOpen(false);
  }, [location.pathname, setCartOpen]);

  // menù e carrello si chiudono cliccando fuori o con Esc
  useEffect(() => {
    if (!menuOpen && !cartOpen) return;
    const onPointer = (event: MouseEvent) => {
      const target = event.target as Node;
      if (menuOpen && menuRef.current && !menuRef.current.contains(target)) setMenuOpen(false);
      if (cartOpen && wrapRef.current && !wrapRef.current.contains(target)) setCartOpen(false);
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      setMenuOpen(false);
      setCartOpen(false);
    };
    document.addEventListener('mousedown', onPointer);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onPointer);
      document.removeEventListener('keydown', onKey);
    };
  }, [menuOpen, cartOpen, setCartOpen]);

  const lines = state.cart.flatMap((line) => {
    const product = productById(line.productId);
    const packaging =
      product?.location === 'vetrina'
        ? packagingName(state.packaging, line.packagingId)
        : '';
    return product
      ? [
          {
            id: line.id,
            product,
            qty: line.qty,
            packaging,
            unitPrice: priceWithPackaging(product.price, state.packaging, line.packagingId),
          },
        ]
      : [];
  });

  return (
    <header className="nav">
      <div className="nav__inner">
        <span className="nav__slot" aria-hidden="true" />

        <Link to="/" className="brand" aria-label="Dolci D'Angelo, home">
          <span className="brand__crop">
            <img src="/images/logo-wordmark.png" alt="Dolci D'Angelo" />
          </span>
        </Link>

        <div className="nav__right">
          <nav className="nav__links" aria-label="Navigazione principale">
            <NavLink to="/" end className={({ isActive }) => (isActive ? 'is-active' : '')}>
              <span>Vetrina</span>
            </NavLink>
          </nav>

          <div className="nav__actions" ref={wrapRef}>
          <button
            type="button"
            className={`cart-btn ${cartOpen ? 'is-open' : ''}`}
            onClick={() => setCartOpen(!cartOpen)}
            aria-expanded={cartOpen}
            aria-haspopup="dialog"
            aria-label={`Carrello, ${cartCount} ${cartCount === 1 ? 'articolo' : 'articoli'}`}
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true">
              <path
                d="M6 7h12l-1.2 11.2a2 2 0 0 1-2 1.8H9.2a2 2 0 0 1-2-1.8Z"
                stroke="currentColor"
                strokeWidth="1.5"
                strokeLinejoin="round"
              />
              <path d="M9 7a3 3 0 0 1 6 0" stroke="currentColor" strokeWidth="1.5" />
            </svg>
            <span className="cart-btn__label">{t('cart.button')}</span>
            <span className="cart-btn__count">{String(cartCount).padStart(2, '0')}</span>
          </button>

          {cartOpen && (
            <div className="cart-drawer" role="dialog" aria-label="Il tuo carrello">
              <div className="cart-drawer__head">
                <div>
                  <p className="kicker">{t('cart.kicker')}</p>
                  <h2>{t('cart.title')}</h2>
                </div>
                <button
                  type="button"
                  className="icon-btn"
                  onClick={() => setCartOpen(false)}
                  aria-label="Chiudi il carrello"
                >
                  <svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true">
                    <path
                      d="M6 6l12 12M18 6L6 18"
                      stroke="currentColor"
                      strokeWidth="1.6"
                      strokeLinecap="round"
                    />
                  </svg>
                </button>
              </div>

              {lines.length === 0 ? (
                <div className="cart-empty">
                  <span className="cart-empty__icon" aria-hidden="true">
                    🍰
                  </span>
                  <p>{t('cart.empty')}</p>
                  <Link to="/" className="text-link" onClick={() => setCartOpen(false)}>
                    {t('cart.browse')}
                  </Link>
                </div>
              ) : (
                <>
                  <ul className="cart-lines">
                    {lines.map(({ id, product, qty, packaging, unitPrice }) => (
                      <li className="cart-line" key={id}>
                        <span
                          className={`cart-line__art ${
                            product.location === 'freezer' ? 'cart-line__art--plate' : ''
                          }`}
                        >
                          <img src={product.image} alt="" />
                        </span>
                        <span className="cart-line__body">
                          <Link
                            to={routeFor(product.location)}
                            className="cart-line__name"
                            onClick={() => setCartOpen(false)}
                          >
                            {product.name}
                          </Link>
                          <span className="cart-line__price">{money(unitPrice)} cad.</span>
                          {packaging && (
                            <span className="cart-line__pack">
                              {packaging}
                              {unitPrice > product.price
                                ? ` · +${money(unitPrice - product.price)}`
                                : ''}
                            </span>
                          )}
                          <span className="stepper stepper--sm">
                            <button
                              type="button"
                              onClick={() => setQty(id, qty - 1)}
                              aria-label={`Riduci ${product.name}${packaging ? `, ${packaging}` : ''}`}
                            >
                              −
                            </button>
                            <span aria-live="polite">{qty}</span>
                            <button
                              type="button"
                              onClick={() => setQty(id, qty + 1)}
                              aria-label={`Aumenta ${product.name}${packaging ? `, ${packaging}` : ''}`}
                            >
                              +
                            </button>
                          </span>
                        </span>
                        <span className="cart-line__right">
                          <strong>{money(unitPrice * qty)}</strong>
                          <button
                            type="button"
                            className="cart-line__remove"
                            onClick={() => removeFromCart(id)}
                          >
                            Rimuovi
                          </button>
                        </span>
                      </li>
                    ))}
                  </ul>

                  <div className="cart-drawer__foot">
                    <div className="cart-totals">
                      <div className="cart-totals__row">
                        <span>Totale</span>
                        <span>{money(cartTotal)}</span>
                      </div>
                    </div>
                    <Link
                      to="/checkout"
                      className="btn btn--primary btn--block"
                      onClick={() => setCartOpen(false)}
                    >
                      {t('cart.checkout')}
                      <svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true">
                        <path
                          d="M5 12h14M13 6l6 6-6 6"
                          stroke="currentColor"
                          strokeWidth="1.6"
                          fill="none"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        />
                      </svg>
                    </Link>
                    <p className="cart-note">
                      {state.options.homeDelivery ? t('cart.noteDelivery') : t('cart.note')}
                    </p>
                  </div>
                </>
              )}
            </div>
          )}
          </div>

          <div className="nav__menu-wrap" ref={menuRef}>
            <button
              type="button"
              className={`nav__menu ${menuOpen ? 'is-open' : ''}`}
              onClick={() => setMenuOpen(!menuOpen)}
              aria-expanded={menuOpen}
              aria-controls="nav-menu"
              aria-label="Apri il menu"
            >
              <span />
              <span />
              <span />
            </button>

            {menuOpen && (
              <div className="nav__drawer" id="nav-menu">
                <NavLink
                  to={state.loggedIn ? '/dashboard' : '/login'}
                  onClick={() => setMenuOpen(false)}
                >
                  {state.loggedIn ? 'Dashboard' : 'Area riservata'}
                </NavLink>
              </div>
            )}
          </div>
        </div>
      </div>
    </header>
  );
}
