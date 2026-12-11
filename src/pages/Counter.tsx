import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useShop, useText } from '../store/ShopContext';
import { ProductModal } from '../components/ProductModal';
import { money } from '../utils';
import type { Product } from '../types';

const Arrow = () => (
  <svg width="15" height="15" viewBox="0 0 24 24" aria-hidden="true">
    <path
      d="M5 12h14M13 6l6 6-6 6"
      stroke="currentColor"
      strokeWidth="1.7"
      fill="none"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

export function Counter() {
  const { products } = useShop();
  const t = useText();
  const [selected, setSelected] = useState<Product | null>(null);
  const banconeProducts = products.filter((product) => product.location === 'bancone');

  return (
    <div className="page-pattern">
      <div className="shop">
        <Link to="/" className="shop-back">
          ‹ Torna al negozio
        </Link>

        <header className="shop-head">
          <div>
            <h1>{t('banco.title')}</h1>
            <p>{t('banco.text')}</p>
          </div>
          <Link to="/freezer" className="btn btn--outline btn--sm">
            {t('banco.other')} <Arrow />
          </Link>
        </header>

        <div className="shop-layout">
          <div className="case">
            <div className="case__board">
              <div className="trays">
                {banconeProducts.map((product) => (
                  <button
                    key={product.id}
                    type="button"
                    className="tray"
                    onClick={() => setSelected(product)}
                    aria-label={`${product.name}, ${money(product.price)} ${product.unit}`}
                  >
                    <img src={product.image} alt={product.name} loading="lazy" />
                    <span className="tray__plus" aria-hidden="true">
                      +
                    </span>
                  </button>
                ))}
              </div>
            </div>
          </div>

          <aside className="price-list">
            {banconeProducts.map((product) => (
              <div className="price-row" key={product.id}>
                <button
                  type="button"
                  className="price-row__body"
                  onClick={() => setSelected(product)}
                >
                  <span className="price-row__name">{product.name}</span>
                  <span className="price-row__meta">
                    {money(product.price)} {product.unit}
                  </span>
                </button>
                <button
                  type="button"
                  className="price-row__plus"
                  onClick={() => setSelected(product)}
                  aria-label={`Scegli ${product.name} e la quantità`}
                >
                  +
                </button>
              </div>
            ))}
            <p className="price-list__note">
              Tocca un dolce o il suo nome per ingredienti e quantità.
            </p>
          </aside>
        </div>
      </div>

      <ProductModal product={selected} onClose={() => setSelected(null)} />
    </div>
  );
}
