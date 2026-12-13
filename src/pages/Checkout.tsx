import { useMemo, useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useShop, useCartLines, useText } from '../store/ShopContext';
import type { Fulfillment } from '../types';
import { packagingName, packagingPrice } from '../data/packaging';
import {
  addDays,
  closureFor,
  isClosedDay,
  longDate,
  money,
  toISODate,
  WEEKDAYS_SHORT,
  MONTHS,
} from '../utils';

export function Checkout() {
  const { state, createReservation, removeFromCart, setQty } = useShop();
  const t = useText();
  const lines = useCartLines();
  const navigate = useNavigate();

  const [date, setDate] = useState<string | null>(null);
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [fulfillment, setFulfillment] = useState<Fulfillment>('pickup');
  const [address, setAddress] = useState('');
  const [city, setCity] = useState('');
  const [error, setError] = useState('');

  // La consegna compare solo se il titolare l'ha accesa dalla dashboard.
  const delivery = state.options.homeDelivery;
  const mode: Fulfillment = delivery ? fulfillment : 'pickup';

  const days = useMemo(
    () =>
      Array.from({ length: 21 }, (_, index) => {
        const current = addDays(new Date(), index);
        const iso = toISODate(current);
        const closure = closureFor(iso, state.closures);
        return {
          iso,
          day: current.getDate(),
          weekday: WEEKDAYS_SHORT[current.getDay()],
          month: MONTHS[current.getMonth()].slice(0, 3),
          closed: isClosedDay(iso, state.hours, state.closures),
          closureLabel: closure?.label ?? null,
        };
      }),
    [state.hours, state.closures],
  );

  const subtotal = lines.reduce((sum, line) => sum + line.unitPrice * line.qty, 0);
  const deliveryFee = mode === 'delivery' ? state.options.deliveryFee : 0;
  const total = subtotal + deliveryFee;

  // Il ritiro non chiede l'ora: si passa in giornata.
  const emailLooksRight = !email.trim() || /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email.trim());
  const addressLooksRight = mode === 'pickup' || address.trim().length >= 5;
  const canBook =
    lines.length > 0 &&
    Boolean(date) &&
    name.trim().length > 1 &&
    phone.replace(/\D/g, '').length >= 6 &&
    emailLooksRight &&
    addressLooksRight;

  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (!date) {
      setError('Scegli il giorno del ritiro.');
      return;
    }
    if (!emailLooksRight) {
      setError('Controlla l’indirizzo email.');
      return;
    }
    if (!canBook) {
      setError('Inserisci nome e un numero di telefono valido.');
      return;
    }
    if (!addressLooksRight) {
      setError('Scrivi l’indirizzo completo dove portiamo l’ordine.');
      return;
    }

    const reservation = createReservation({
      name,
      phone,
      email,
      date,
      fulfillment: mode,
      address:
        mode === 'delivery'
          ? [address.trim(), city.trim()].filter(Boolean).join(', ')
          : '',
    });
    if (!reservation) {
      setError('Non riesco a salvare la prenotazione: ricarica la pagina e riprova.');
      return;
    }
    navigate(`/prenotazione/${reservation.id}`);
  };

  if (lines.length === 0) {
    return (
      <section className="checkout checkout--empty">
        <div className="empty-card">
          <span className="empty-card__icon" aria-hidden="true">
            🧺
          </span>
          <p className="kicker">Checkout</p>
          <h1>Il carrello è vuoto</h1>
          <p>Aggiungi qualche dolce dal catalogo per poter prenotare il tuo ordine.</p>
          <div className="empty-card__actions">
            <Link className="btn btn--primary" to="/">
              Sfoglia la vetrina
            </Link>
            <Link className="btn btn--ghost btn--ghost-dark" to="/bancone">
              Apri il bancone
            </Link>
          </div>
        </div>
      </section>
    );
  }

  return (
    <section className="checkout">
      <header className="checkout__head">
        <Link to="/" className="back">
          ← Torna alla home
        </Link>
        <p className="kicker">Ultimo passo</p>
        <h1 className="checkout__title">
          {delivery ? t('checkout.titleDelivery') : t('checkout.title')}
        </h1>
        <p className="checkout__lede">
          {delivery ? t('checkout.ledeDelivery') : t('checkout.lede')}
        </p>
      </header>

      <form className="checkout__grid" onSubmit={submit}>
        <div className="checkout__col">
          <section className="panel">
            <header className="panel__head">
              <span className="panel__step">01</span>
              <div>
                <h2>{mode === 'delivery' ? t('checkout.dayDelivery') : t('checkout.day')}</h2>
                <p>Le domeniche e i giorni di chiusura non sono prenotabili.</p>
              </div>
            </header>

            {delivery && (
              <div className="modes" role="radiogroup" aria-label="Come ricevi l’ordine">
                <button
                  type="button"
                  role="radio"
                  aria-checked={mode === 'pickup'}
                  className={`mode ${mode === 'pickup' ? 'is-selected' : ''}`}
                  onClick={() => {
                    setFulfillment('pickup');
                    setError('');
                  }}
                >
                  <strong>Ritiro in pasticceria</strong>
                  <span>Nessun costo · paghi al ritiro</span>
                </button>
                <button
                  type="button"
                  role="radio"
                  aria-checked={mode === 'delivery'}
                  className={`mode ${mode === 'delivery' ? 'is-selected' : ''}`}
                  onClick={() => {
                    setFulfillment('delivery');
                    setError('');
                  }}
                >
                  <strong>Consegna a casa</strong>
                  <span>
                    {state.options.deliveryFee > 0
                      ? `+ ${money(state.options.deliveryFee)} di spedizione`
                      : 'Spedizione gratuita'}
                  </span>
                </button>
              </div>
            )}

            <div className="days" role="list">
              {days.map((day) => (
                <button
                  key={day.iso}
                  type="button"
                  role="listitem"
                  className={`day ${date === day.iso ? 'is-selected' : ''} ${
                    day.closed ? 'is-disabled' : ''
                  }`}
                  disabled={day.closed}
                  onClick={() => {
                    setDate(day.iso);
                    setError('');
                  }}
                  title={day.closureLabel ?? (day.closed ? 'Chiuso' : longDate(day.iso))}
                >
                  <span className="day__weekday">{day.weekday}</span>
                  <span className="day__num">{day.day}</span>
                  <span className="day__month">{day.month}</span>
                  {day.closed && <span className="day__badge">Chiuso</span>}
                </button>
              ))}
            </div>

            {mode === 'delivery' && (
              <div className="field-row modes__address">
                <label className="field">
                  <span>Indirizzo di consegna</span>
                  <input
                    type="text"
                    value={address}
                    onChange={(event) => {
                      setAddress(event.target.value);
                      setError('');
                    }}
                    placeholder="Es. Via Roma 12"
                    autoComplete="street-address"
                  />
                </label>
                <label className="field">
                  <span>Città e CAP</span>
                  <input
                    type="text"
                    value={city}
                    onChange={(event) => {
                      setCity(event.target.value);
                      setError('');
                    }}
                    placeholder="Es. Sulmona 67039"
                    autoComplete="address-level2"
                  />
                </label>
              </div>
            )}
          </section>

          <section className="panel">
            <header className="panel__head">
              <span className="panel__step">02</span>
              <div>
                <h2>{t('checkout.data')}</h2>
                <p>Servono in pasticceria per riconoscere il tuo ordine.</p>
              </div>
            </header>
            <div className="field-row">
              <label className="field">
                <span>Nome e cognome</span>
                <input
                  type="text"
                  value={name}
                  onChange={(event) => {
                    setName(event.target.value);
                    setError('');
                  }}
                  placeholder="Es. Marta Caruso"
                  autoComplete="name"
                  required
                />
              </label>
              <label className="field">
                <span>Telefono</span>
                <input
                  type="tel"
                  value={phone}
                  onChange={(event) => {
                    setPhone(event.target.value);
                    setError('');
                  }}
                  placeholder="Es. 333 1234567"
                  autoComplete="tel"
                  required
                />
              </label>
            </div>

            <label className="field">
              <span>Email (facoltativa)</span>
              <input
                type="email"
                value={email}
                onChange={(event) => {
                  setEmail(event.target.value);
                  setError('');
                }}
                placeholder="Es. marta@email.it"
                autoComplete="email"
              />
              <em className="field-note">
                La usiamo solo per avvisarti se serve un chiarimento sull'ordine.
              </em>
            </label>
          </section>
        </div>

        <aside className="summary">
          <h2>{t('checkout.summary')}</h2>
          <ul className="summary__items">
            {lines.map(({ id, product, qty, packagingId, unitPrice }) => {
              const pack =
                product.location === 'vetrina'
                  ? packagingName(state.packaging, packagingId)
                  : undefined;
              const packPrice = pack ? packagingPrice(state.packaging, packagingId) : 0;
              return (
                <li key={id}>
                  <span className="summary__qty">{qty}×</span>
                  <span className="summary__name">
                    {product.name}
                    <em>{product.unit}</em>
                    {pack && (
                      <span className="summary__pack">
                        Confezione: {pack}
                        {packPrice > 0 ? ` · +${money(packPrice)}` : ''}
                      </span>
                    )}
                  </span>
                  <div className="summary__line-actions">
                    <strong>{money(unitPrice * qty)}</strong>
                    <button
                      type="button"
                      className="summary__add"
                      aria-label={`Aggiungi 1 pezzo: ${product.name}${pack ? `, ${pack}` : ''}`}
                      onClick={() => setQty(id, qty + 1)}
                    >
                      +1 pz
                    </button>
                    <button
                      type="button"
                      className="cart-line__remove"
                      aria-label={`Rimuovi ${product.name}${pack ? `, ${pack}` : ''} dal carrello`}
                      onClick={() => removeFromCart(id)}
                    >
                      Rimuovi
                    </button>
                  </div>
                </li>
              );
            })}
          </ul>

          <div className="summary__rows">
            <div>
              <span>Subtotale</span>
              <span>{money(subtotal)}</span>
            </div>
            {deliveryFee > 0 && (
              <div>
                <span>Spedizione</span>
                <span>{money(deliveryFee)}</span>
              </div>
            )}
          </div>

          <div className="summary__total">
            <span>Totale</span>
            <strong>{money(total)}</strong>
          </div>

          <div className="summary__pickup">
            <span className="summary__pickup-label">
              {mode === 'delivery' ? 'Consegna' : 'Ritiro'}
            </span>
            <strong>{date ? longDate(date) : 'Giorno da scegliere'}</strong>
            {mode === 'delivery' && address.trim() && (
              <span>{[address.trim(), city.trim()].filter(Boolean).join(', ')}</span>
            )}
          </div>

          <div className="pay">
            <p className="pay__title">Come paghi</p>
            <div className="pay__card">
              <span className="pay__icon" aria-hidden="true">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none">
                  <rect
                    x="3"
                    y="6"
                    width="18"
                    height="12"
                    rx="2.5"
                    stroke="currentColor"
                    strokeWidth="1.5"
                  />
                  <path d="M3 10.5h18" stroke="currentColor" strokeWidth="1.5" />
                  <path d="M6.5 15h3" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
                </svg>
              </span>
              <span className="pay__body">
                <strong>{mode === 'delivery' ? 'Paghi alla consegna' : 'Paghi al ritiro'}</strong>
                <em>
                  {mode === 'delivery'
                    ? 'In contanti o con carta, quando arriva l’ordine'
                    : 'In contanti o con carta, in cassa'}
                </em>
              </span>
            </div>
          </div>

          {error && (
            <p className="form-error" role="alert">
              {error}
            </p>
          )}

          <button type="submit" className="btn btn--primary btn--block" disabled={!canBook}>
            {t('checkout.submit')}
          </button>
          <p className="summary__note">{t('checkout.note')}</p>
          <Link to="/" className="summary__back">
            Aggiungi altri dolci
          </Link>
        </aside>
      </form>
    </section>
  );
}
