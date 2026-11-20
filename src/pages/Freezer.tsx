import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useShop } from '../store/ShopContext';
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

const SHELF_SIZE = 2;

export function Freezer() {
  const { products } = useShop();
  const [selected, setSelected] = useState<Product | null>(null);
  const freezerProducts = products.filter((product) => product.location === 'freezer');

  const shelves: Product[][] = [];
  for (let i = 0; i < freezerProducts.length; i += SHELF_SIZE) {
    shelves.push(freezerProducts.slice(i, i + SHELF_SIZE));
  }

  return (
    <div className="page-pattern">
      <div className="shop">
        <Link to="/" className="shop-back">
          ‹ Torna al negozio
        </Link>

        <header className="shop-head">
          <div>
            <h1>Il frigo</h1>
            <p>Torte intere e dolci al cucchiaio. Tocca un ripiano per scegliere.</p>
          </div>
          <Link to="/bancone" className="btn btn--outline btn--sm">
            Vai al banco <Arrow />
          </Link>
        </header>

        <div className="shop-layout">
          <div className="fridge">
            <div className="fridge__cabinet">
              <div className="fridge__chamber">
                <span className="fridge__led fridge__led--left" aria-hidden="true" />
                <span className="fridge__led fridge__led--right" aria-hidden="true" />

                <div className="fridge__shelves">
                  {shelves.map((shelf, index) => (
                    <div className="fridge__shelf" key={index}>
                      {shelf.map((product) => (
                        <button
                          key={product.id}
                          type="button"
                          className="fridge__item"
                          onClick={() => setSelected(product)}
                          aria-label={`${product.name}, ${money(product.price)} ${product.unit}`}
                        >
                          <img src={product.image} alt={product.name} loading="lazy" />
                          <span className="fridge__plus" aria-hidden="true">
                            +
                          </span>
                        </button>
                      ))}
                    </div>
                  ))}
                </div>

                <span className="fridge__shine" aria-hidden="true" />
              </div>

              <div className="fridge__base" aria-hidden="true">
                <span className="fridge__vent" />
                <span className="fridge__meter">+4°</span>
              </div>
            </div>
          </div>

          <aside className="price-list">
            {freezerProducts.map((product) => (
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
              Le torte intere richiedono almeno un giorno di preavviso.
            </p>
          </aside>
        </div>
      </div>

      <ProductModal product={selected} onClose={() => setSelected(null)} />
    </div>
  );
}
