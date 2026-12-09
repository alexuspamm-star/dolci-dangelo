import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { useShop } from '../store/ShopContext';
import type { Location } from '../types';
import { DELIVERY } from '../data/delivery';
import { packagingName, priceWithPackaging } from '../data/packaging';
import { money } from '../utils';

const TruckIcon = () => (
  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" aria-hidden="true">
    <path d="M3 6.5h10v10H3z" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" />
    <path
      d="M13 10h4l3.5 3.5v3H13z"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinejoin="round"
    />
    <circle cx="7" cy="18.5" r="1.8" stroke="currentColor" strokeWidth="1.5" />
    <circle cx="17" cy="18.5" r="1.8" stroke="currentColor" strokeWidth="1.5" />
  </svg>
);

const ShopIcon = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden="true">
    <path
      d="M4.5 9.5h15l-1 9.4a2 2 0 0 1-2 1.8H7.5a2 2 0 0 1-2-1.8Z"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinejoin="round"
    />
    <path d="M8.5 9.5V8a3.5 3.5 0 0 1 7 0v1.5" stroke="currentColor" strokeWidth="1.5" />
  </svg>
);

/** Rotta della sezione in cui vive un dolce. */
const routeFor = (location: Location) =>
  location === 'vetrina' ? '/vetrina' : location === 'freezer' ? '/freezer' : '/bancone';

export function Navbar() {
  const {
    state,
    cartCount,
    cartTotal,
    panettoneCount,
    deliveryFee,
    orderTotal,
    fulfillment,
    setFulfillment,
    setQty,
    removeFromCart,
    cartOpen,
    setCartOpen,
    productById,
  } = useShop();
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

              {lines.length > 0 && (
                <p className="cart-perk">
                  <TruckIcon />
                  Consegna a domicilio a {DELIVERY.zone} · gratis da{' '}
                  {DELIVERY.freeFromItems} panettoni
                </p>
              )}

              {lines.length === 0 ? (
                <div className="cart-empty">
                  <span className="cart-empty__icon" aria-hidden="true">
                    🍰
                  </span>
                  <p>Il carrello è ancora vuoto.</p>
                  <Link to="/" className="text-link" onClick={() => setCartOpen(false)}>
                    Sfoglia la vetrina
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
                    <div className="delivery-pick">
                      <p className="delivery-pick__title">Come lo ricevi?</p>
                      <div
                        className="delivery-pick__options"
                        role="group"
                        aria-label="Come ricevere l'ordine"
                      >
                        <button
                          type="button"
                          className={`delivery-opt ${fulfillment === 'pickup' ? 'is-on' : ''}`}
                          onClick={() => setFulfillment('pickup')}
                          aria-pressed={fulfillment === 'pickup'}
                        >
                          <span className="delivery-opt__icon">
                            <ShopIcon />
                          </span>
                          <span className="delivery-opt__body">
                            <strong>Ritiro in pasticceria</strong>
                            <em>Pronto all'orario che scegli</em>
                          </span>
                          <span className="delivery-opt__price">Gratis</span>
                        </button>

                        <button
                          type="button"
                          className={`delivery-opt delivery-opt--home ${
                            fulfillment === 'delivery' ? 'is-on' : ''
                          }`}
                          onClick={() => setFulfillment('delivery')}
                          aria-pressed={fulfillment === 'delivery'}
                        >
                          <span className="delivery-opt__icon">
                            <TruckIcon />
                          </span>
                          <span className="delivery-opt__body">
                            <strong>Consegna a domicilio</strong>
                            <em>
                              {DELIVERY.zone} · gratis da {DELIVERY.freeFromItems} panettoni
                            </em>
                          </span>
                          <span className="delivery-opt__price">
                            {fulfillment === 'delivery' && deliveryFee === 0
                              ? 'Gratis'
                              : money(DELIVERY.fee)}
                          </span>
                        </button>
                      </div>

                      {fulfillment === 'delivery' && deliveryFee > 0 && (
                        <p className="delivery-pick__hint">
                          {DELIVERY.freeFromItems - panettoneCount === 1
                            ? 'Aggiungi 1 panettone per la consegna gratuita.'
                            : `Aggiungi ${DELIVERY.freeFromItems - panettoneCount} panettoni per la consegna gratuita.`}
                        </p>
                      )}
                      {fulfillment === 'delivery' && deliveryFee === 0 && (
                        <p className="delivery-pick__hint is-free">
                          Consegna gratuita: da {DELIVERY.freeFromItems} panettoni.
                        </p>
                      )}
                    </div>

                    <div className="cart-totals">
                      <div className="cart-totals__row">
                        <span>Prodotti</span>
                        <span>{money(cartTotal)}</span>
                      </div>
                      <div className="cart-totals__row">
                        <span>Consegna</span>
                        <span>
                          {fulfillment !== 'delivery'
                            ? '—'
                            : deliveryFee === 0
                              ? 'Gratis'
                              : money(deliveryFee)}
                        </span>
                      </div>
                      <div className="cart-total">
                        <span>Totale</span>
                        <strong>{money(orderTotal)}</strong>
                      </div>
                    </div>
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
                    <p className="cart-note">
                      Paghi al ritiro o alla consegna · nessun costo di prenotazione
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
