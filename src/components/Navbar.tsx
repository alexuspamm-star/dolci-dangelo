import { useEffect, useRef } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { useShop } from '../store/ShopContext';
import { money } from '../utils';

export function Navbar() {
  const { state, cartCount, cartTotal, setQty, removeFromCart, cartOpen, setCartOpen, productById } = useShop();
  const wrapRef = useRef<HTMLDivElement>(null);
  const location = useLocation();

  useEffect(() => {
    setCartOpen(false);
  }, [location.pathname, setCartOpen]);

  useEffect(() => {
    if (!cartOpen) return;
    const onPointer = (event: MouseEvent) => {
      if (wrapRef.current && !wrapRef.current.contains(event.target as Node)) {
        setCartOpen(false);
      }
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setCartOpen(false);
    };
    document.addEventListener('mousedown', onPointer);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onPointer);
      document.removeEventListener('keydown', onKey);
    };
  }, [cartOpen, setCartOpen]);

  const lines = state.cart.flatMap((line) => {
    const product = productById(line.productId);
    return product ? [{ product, qty: line.qty }] : [];
  });

  return (
    <header className="nav">
      <div className="nav__inner">
        <Link to="/" className="brand" aria-label="Dolci D'Angelo, home">
          <span className="brand__crop">
            <img src="/images/logo-wordmark.png" alt="Dolci D'Angelo" />
          </span>
        </Link>

        <nav className="nav__links" aria-label="Navigazione principale">
          <NavLink to="/" end className={({ isActive }) => (isActive ? 'is-active' : '')}>
            <span>Home</span>
          </NavLink>
          <NavLink
            to={state.loggedIn ? '/dashboard' : '/login'}
            className={({ isActive }) => (isActive ? 'is-active' : '')}
          >
            <span>{state.loggedIn ? 'Dashboard' : 'Area riservata'}</span>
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
            <span className="cart-btn__label">Carrello</span>
            <span className="cart-btn__count">{String(cartCount).padStart(2, '0')}</span>
          </button>

          {cartOpen && (
            <div className="cart-drawer" role="dialog" aria-label="Il tuo carrello">
              <div className="cart-drawer__head">
                <div>
                  <p className="kicker">Il tuo ordine</p>
                  <h2>Carrello</h2>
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
                  <p>Il carrello è ancora vuoto.</p>
                  <Link to="/bancone" className="text-link" onClick={() => setCartOpen(false)}>
                    Sfoglia il bancone
                  </Link>
                </div>
              ) : (
                <>
                  <ul className="cart-lines">
                    {lines.map(({ product, qty }) => (
                      <li className="cart-line" key={product.id}>
                        <span
                          className={`cart-line__art ${
                            product.location === 'freezer' ? 'cart-line__art--plate' : ''
                          }`}
                        >
                          <img src={product.image} alt="" />
                        </span>
                        <span className="cart-line__body">
                          <Link
                            to={product.location === 'freezer' ? '/freezer' : '/bancone'}
                            className="cart-line__name"
                            onClick={() => setCartOpen(false)}
                          >
                            {product.name}
                          </Link>
                          <span className="cart-line__price">{money(product.price)} cad.</span>
                          <span className="stepper stepper--sm">
                            <button
                              type="button"
                              onClick={() => setQty(product.id, qty - 1)}
                              aria-label={`Riduci ${product.name}`}
                            >
                              −
                            </button>
                            <span aria-live="polite">{qty}</span>
                            <button
                              type="button"
                              onClick={() => setQty(product.id, qty + 1)}
                              aria-label={`Aumenta ${product.name}`}
                            >
                              +
                            </button>
                          </span>
                        </span>
                        <span className="cart-line__right">
                          <strong>{money(product.price * qty)}</strong>
                          <button
                            type="button"
                            className="cart-line__remove"
                            onClick={() => removeFromCart(product.id)}
                          >
                            Rimuovi
                          </button>
                        </span>
                      </li>
                    ))}
                  </ul>

                  <div className="cart-drawer__foot">
                    <div className="cart-subtotal">
                      <span>Subtotale</span>
                      <strong>{money(cartTotal)}</strong>
                    </div>
                    <p className="cart-note">Ritiro in pasticceria · nessuna consegna</p>
                    <Link
                      to="/checkout"
                      className="btn btn--primary btn--block"
                      onClick={() => setCartOpen(false)}
                    >
                      Vai al checkout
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
                  </div>
                </>
              )}
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
