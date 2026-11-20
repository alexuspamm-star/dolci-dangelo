import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import type { Product } from '../types';
import { money } from '../utils';
import { useShop } from '../store/ShopContext';

const Check = () => (
  <svg width="15" height="15" viewBox="0 0 24 24" aria-hidden="true">
    <path
      d="M5 12.5l4.5 4.5L19 7"
      stroke="currentColor"
      strokeWidth="1.9"
      fill="none"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

export function ProductModal({ product, onClose }: { product: Product | null; onClose: () => void }) {
  const { addToCart, setCartOpen } = useShop();
  const [qty, setQty] = useState(1);
  const [added, setAdded] = useState(false);

  useEffect(() => {
    setQty(1);
    setAdded(false);
  }, [product?.id]);

  useEffect(() => {
    if (!product) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKey);
    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = previous;
    };
  }, [product, onClose]);

  if (!product) return null;

  return createPortal(
    <div className="modal" role="presentation" onMouseDown={onClose}>
      <div
        className="modal__panel"
        role="dialog"
        aria-modal="true"
        aria-labelledby="product-title"
        onMouseDown={(event) => event.stopPropagation()}
      >
        <button type="button" className="modal__close" onClick={onClose} aria-label="Chiudi">
          <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
            <path d="M6 6l12 12M18 6L6 18" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
          </svg>
        </button>

        <div className="modal__art">
          <img src={product.image} alt={product.name} />
        </div>

        <h2 id="product-title" className="modal__title">
          {product.name}
        </h2>
        <p className="modal__price">
          {money(product.price)} <span>{product.unit}</span>
        </p>
        <p className="modal__description">{product.description}</p>

        <div className="modal__ingredients">
          <h3>Ingredienti principali</h3>
          <ul>
            {product.ingredients.map((ingredient) => (
              <li key={ingredient}>{ingredient}</li>
            ))}
          </ul>
        </div>

        <div className="modal__actions">
          <div className="stepper" aria-label="Quantità">
            <button type="button" onClick={() => setQty(Math.max(1, qty - 1))} aria-label="Riduci quantità">
              −
            </button>
            <input
              type="number"
              min={1}
              max={99}
              value={qty}
              onChange={(event) => {
                const value = Number(event.target.value);
                setQty(Number.isFinite(value) && value > 0 ? Math.min(99, Math.round(value)) : 1);
              }}
              aria-label="Quantità"
            />
            <button type="button" onClick={() => setQty(Math.min(99, qty + 1))} aria-label="Aumenta quantità">
              +
            </button>
          </div>

          <button
            type="button"
            className="modal__add"
            onClick={() => {
              addToCart(product.id, qty);
              setAdded(true);
            }}
          >
            <span>Aggiungi al carrello</span>
            <span className="modal__add-total">{money(product.price * qty)}</span>
          </button>
        </div>

        <ul className="modal__notes">
          <li>
            <Check /> Scegli tu giorno e ora del ritiro
          </li>
          <li>
            <Check /> Paghi in negozio al momento del ritiro
          </li>
        </ul>

        {added && (
          <div className="modal__added" role="status">
            <span>Aggiunto al carrello.</span>
            <button
              type="button"
              className="text-link"
              onClick={() => {
                onClose();
                setCartOpen(true);
              }}
            >
              Vedi il carrello
            </button>
          </div>
        )}
      </div>
    </div>,
    document.body
  );
}
