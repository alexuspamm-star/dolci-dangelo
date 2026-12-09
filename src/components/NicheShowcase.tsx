import { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useNavigate } from 'react-router-dom';
import { useShop } from '../store/ShopContext';
import { DELIVERY } from '../data/delivery';
import { money } from '../utils';
import './NicheShowcase.css';

/**
 * Vetrina di Natale: hero editoriale chiaro e fila dei panettoni.
 *
 * I panettoni sono i prodotti del catalogo con location "vetrina": prezzo,
 * ingredienti e descrizione si modificano dalla dashboard. La scheda si apre
 * sopra la vetrina, con quantità e frecce per passare da un panettone all'altro.
 */

/** Massimo per singolo panettone: lo stesso tetto che applica la function dell'email. */
const MAX_QTY = 20;

const Star = () => (
  <svg width="17" height="17" viewBox="0 0 24 24" fill="none" aria-hidden="true">
    <path d="M12 0l2.1 9.9L24 12l-9.9 2.1L12 24l-2.1-9.9L0 12l9.9-2.1z" fill="currentColor" />
  </svg>
);

const Truck = () => (
  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" aria-hidden="true">
    <path d="M3 6.5h10v10H3z" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" />
    <path d="M13 10h4l3.5 3.5v3H13z" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" />
    <circle cx="7" cy="18.5" r="1.8" stroke="currentColor" strokeWidth="1.5" />
    <circle cx="17" cy="18.5" r="1.8" stroke="currentColor" strokeWidth="1.5" />
  </svg>
);

export function NicheShowcase() {
  const { state, products, addToCart } = useShop();
  const packaging = state.packaging;
  const navigate = useNavigate();
  const items = products.filter((product) => product.location === 'vetrina');
  const defaultPack = packaging[0]?.id ?? '';

  const [openId, setOpenId] = useState<string | null>(null);
  const [qty, setQty] = useState(1);
  const [packId, setPackId] = useState(defaultPack);
  const [photo, setPhoto] = useState<string | null>(null);
  const [added, setAdded] = useState(false);

  const index = items.findIndex((item) => item.id === openId);
  const shown = index < 0 ? null : items[index];
  const packPrice = packaging.find((pack) => pack.id === packId)?.price ?? 0;
  const unitPrice = (shown?.price ?? 0) + packPrice;

  const triggers = useRef(new Map<string, HTMLButtonElement | null>());
  const openIdRef = useRef<string | null>(null);
  const closeRef = useRef<HTMLButtonElement | null>(null);
  const addedTimer = useRef<number | undefined>(undefined);

  openIdRef.current = openId;

  const close = useCallback(() => {
    const from = openIdRef.current;
    setOpenId(null);
    if (!from) return;
    requestAnimationFrame(() => triggers.current.get(from)?.focus());
  }, []);

  // Cambiando panettone quantità, confezione e foto ripartono da capo.
  useEffect(() => {
    setQty(1);
    setPackId(defaultPack);
    setPhoto(null);
    setAdded(false);
    window.clearTimeout(addedTimer.current);
  }, [openId, defaultPack]);

  // Scheda aperta: Esc chiude, il fondo non scorre e il focus entra nella scheda.
  useEffect(() => {
    if (!shown) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      event.preventDefault();
      close();
    };
    document.addEventListener('keydown', onKey);
    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    closeRef.current?.focus();
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = previous;
    };
  }, [shown !== null, close]);

  useEffect(() => () => window.clearTimeout(addedTimer.current), []);

  const step = (delta: number) => {
    if (index < 0) return;
    setOpenId(items[(index + delta + items.length) % items.length].id);
  };

  const addSelection = () => {
    if (shown) addToCart(shown.id, qty, packId || undefined);
  };

  const add = () => {
    if (!shown) return;
    addSelection();
    setAdded(true);
    window.clearTimeout(addedTimer.current);
    addedTimer.current = window.setTimeout(() => setAdded(false), 2400);
  };

  // Acquisto immediato: aggiunge la scelta e porta dritto al checkout.
  const buyNow = () => {
    if (!shown) return;
    addSelection();
    close();
    navigate('/checkout');
  };

  const scrollToPick = () => {
    document.getElementById('panettoni')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  if (!items.length) return null;

  return (
    <section className="vs" aria-label="Panettoni di Natale, la collezione di Dolci d'Angelo">
      <div className="vs-hero">
        <div className="vs-hero__copy">
          <p className="vs-hero__orn" aria-hidden="true">
            <Star />
          </p>
          <h1 className="vs-hero__title">
            Il Natale
            <br />
            profuma
            <br />
            <em>d&apos;arte dolce</em>
          </h1>
          <button type="button" className="vs-cta" onClick={scrollToPick}>
            Scopri i panettoni
          </button>
          <p className="vs-promo">
            <Truck />
            <span>
              Consegna a domicilio a {DELIVERY.zone} ·{' '}
              <strong>gratis da {DELIVERY.freeFromItems} panettoni</strong>
            </span>
          </p>
        </div>

        <div className="vs-hero__art">
          <img
            src="/images/vetrina/hero-panettone.webp"
            alt="Fetta di panettone con uvetta e canditi su un'alzata d'oro, tra decorazioni natalizie"
            fetchPriority="high"
          />
        </div>
      </div>

      <div className="vs-pick" id="panettoni">
        <h2 className="vs-pick__title">
          <span>Scegli il tuo panettone</span>
        </h2>

        <ul className="vs-grid">
          {items.map((item) => (
            <li className="vs-item" key={item.id}>
              <button
                type="button"
                className="vs-card"
                ref={(el) => {
                  triggers.current.set(item.id, el);
                }}
                onClick={() => setOpenId(item.id)}
                aria-label={`${item.name}, ${money(item.price)}. Scopri e acquista`}
              >
                <span className="vs-card__figure">
                  <img src={item.image} alt="" loading="lazy" decoding="async" />
                </span>
                <span className="vs-card__name">{item.name}</span>
                <span className="vs-card__price">{money(item.price)}</span>
                <span className="vs-card__cta">Scopri e acquista</span>
              </button>
            </li>
          ))}
        </ul>
      </div>

      {shown &&
        createPortal(
          <div className="vs-detail" onClick={close} role="presentation">
            <div
              className="vs-detail__panel"
              role="dialog"
              aria-modal="true"
              aria-labelledby="vs-detail-name"
              onClick={(event) => event.stopPropagation()}
            >
              <button
                type="button"
                className="vs-detail__close"
                ref={closeRef}
                onClick={close}
                aria-label="Chiudi la scheda"
              >
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                  <path
                    d="M6 6l12 12M18 6L6 18"
                    stroke="currentColor"
                    strokeWidth="1.6"
                    strokeLinecap="round"
                  />
                </svg>
              </button>

              <div className="vs-detail__art">
                <img src={photo ?? shown.image} alt="" />
                {shown.images && shown.images.length > 1 && (
                  <div className="vs-thumbs" role="group" aria-label="Foto del panettone">
                    {shown.images.map((src, photoIndex) => (
                      <button
                        type="button"
                        key={src}
                        className={`vs-thumbs__item ${
                          (photo ?? shown.image) === src ? 'is-on' : ''
                        }`}
                        onClick={() => setPhoto(src)}
                        aria-pressed={(photo ?? shown.image) === src}
                        aria-label={`Foto ${photoIndex + 1}`}
                      >
                        <img src={src} alt="" />
                      </button>
                    ))}
                  </div>
                )}
              </div>

              <div className="vs-detail__body">
                <p className="vs-detail__kicker">
                  Panettone · {String(index + 1).padStart(2, '0')} di{' '}
                  {String(items.length).padStart(2, '0')} · Serie Natale
                </p>
                <h2 className="vs-detail__name" id="vs-detail-name">
                  {shown.name}
                </h2>
                <p className="vs-detail__price">
                  {money(unitPrice)} <span>{shown.unit}</span>
                </p>
                <p className="vs-detail__desc">{shown.description}</p>
                <p className="vs-detail__ing">
                  <span>Ingredienti</span>
                  {shown.ingredients.join(' · ')}
                </p>

                {packaging.length > 0 && (
                  <fieldset className="vs-pack">
                    <legend>Impacchettamento</legend>
                    <div className="vs-pack__options">
                      {packaging.map((pack) => (
                        <button
                          type="button"
                          key={pack.id}
                          className={`vs-pack__opt ${packId === pack.id ? 'is-on' : ''}`}
                          onClick={() => setPackId(pack.id)}
                          aria-pressed={packId === pack.id}
                        >
                          <span className="vs-pack__name">
                            {pack.name}
                            {pack.price > 0 && <strong>+{money(pack.price)}</strong>}
                          </span>
                          {pack.note && <em>{pack.note}</em>}
                        </button>
                      ))}
                    </div>
                  </fieldset>
                )}

                <div className="vs-detail__buy">
                  <div className="vs-qty" role="group" aria-label="Quanti panettoni">
                    <button
                      type="button"
                      onClick={() => setQty((value) => Math.max(1, value - 1))}
                      disabled={qty <= 1}
                      aria-label="Uno in meno"
                    >
                      −
                    </button>
                    <span aria-live="polite">{qty}</span>
                    <button
                      type="button"
                      onClick={() => setQty((value) => Math.min(MAX_QTY, value + 1))}
                      disabled={qty >= MAX_QTY}
                      aria-label="Uno in più"
                    >
                      +
                    </button>
                  </div>
                  <button
                    type="button"
                    className={`vs-add${added ? ' is-added' : ''}`}
                    onClick={add}
                  >
                    {added
                      ? qty > 1
                        ? 'Aggiunti al carrello'
                        : 'Aggiunto al carrello'
                      : 'Aggiungi al carrello'}
                  </button>
                </div>

                <button type="button" className="vs-buynow" onClick={buyNow}>
                  Acquista ora · {money(unitPrice * qty)}
                </button>

                <p className="vs-detail__delivery">
                  <Truck />
                  Consegna a domicilio a {DELIVERY.zone} · gratis da {DELIVERY.freeFromItems}{' '}
                  panettoni
                </p>

                <div className="vs-detail__nav">
                  <button type="button" onClick={() => step(-1)} aria-label="Panettone precedente">
                    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                      <path
                        d="M14.5 6 9 12l5.5 6"
                        stroke="currentColor"
                        strokeWidth="1.6"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    </svg>
                  </button>
                  <span>
                    {String(index + 1).padStart(2, '0')} / {String(items.length).padStart(2, '0')}
                  </span>
                  <button type="button" onClick={() => step(1)} aria-label="Panettone successivo">
                    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                      <path
                        d="M9.5 6 15 12l-5.5 6"
                        stroke="currentColor"
                        strokeWidth="1.6"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    </svg>
                  </button>
                </div>
              </div>
            </div>
          </div>,
          document.body,
        )}

      <p className="vs-sr" role="status" aria-live="polite">
        {added && shown ? `${shown.name} aggiunto al carrello` : ''}
      </p>
    </section>
  );
}
