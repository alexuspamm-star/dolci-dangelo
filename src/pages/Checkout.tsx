import { useMemo, useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useShop, useCartLines } from '../store/ShopContext';
import { DELIVERY, deliveryFeeFor } from '../data/delivery';
import { packagingName, packagingPrice } from '../data/packaging';
import {
  addDays,
  closureFor,
  isClosedDay,
  longDate,
  money,
  slotsForDate,
  toISODate,
  WEEKDAYS_SHORT,
  MONTHS,
} from '../utils';

export function Checkout() {
  const { state, createReservation, fulfillment } = useShop();
  const lines = useCartLines();
  const navigate = useNavigate();

  const [date, setDate] = useState<string | null>(null);
  const [time, setTime] = useState<string | null>(null);
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [address, setAddress] = useState('');
  const [notes, setNotes] = useState('');
  const [error, setError] = useState('');

  const delivery = fulfillment === 'delivery';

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

  const slots = useMemo(
    () => (date ? slotsForDate(date, state.hours, state.closures) : []),
    [date, state.hours, state.closures],
  );

  const total = lines.reduce((sum, line) => sum + line.unitPrice * line.qty, 0);
  const fee = deliveryFeeFor(lines, fulfillment);
  const grandTotal = total + fee;

  // Il ritiro non chiede l'ora: si passa in giornata.
  const emailLooksRight = !email.trim() || /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email.trim());
  const canBook =
    lines.length > 0 &&
    Boolean(date) &&
    (!delivery || Boolean(time)) &&
    name.trim().length > 1 &&
    phone.replace(/\D/g, '').length >= 6 &&
    emailLooksRight &&
    (!delivery || address.trim().length > 4);

  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (!date || (delivery && !time)) {
      setError(
        delivery
          ? "Scegli il giorno e l'orario di consegna."
          : 'Scegli il giorno del ritiro.',
      );
      return;
    }
    if (!emailLooksRight) {
      setError('Controlla l’indirizzo email.');
      return;
    }
    if (!canBook) {
      setError(
        delivery
          ? 'Inserisci nome, telefono e indirizzo di consegna.'
          : 'Inserisci nome e un numero di telefono valido.',
      );
      return;
    }

    const reservation = createReservation({
      name,
      phone,
      email,
      date,
      time: delivery ? (time ?? '') : '',
      fulfillment,
      address,
      notes,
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
          <p>
            Aggiungi qualche dolce dal catalogo per poter prenotare il ritiro o la consegna a
            domicilio.
          </p>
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
        <h1 className="checkout__title">{delivery ? 'Prenota la consegna' : 'Prenota il ritiro'}</h1>
        <p className="checkout__lede">
          {delivery
            ? `Scegli giorno e orario della consegna a ${DELIVERY.zone}. Paghi alla consegna.`
            : 'Scegli il giorno in cui passare in pasticceria: ti aspettiamo negli orari di apertura. Paghi al ritiro.'}
        </p>
      </header>

      <form className="checkout__grid" onSubmit={submit}>
        <div className="checkout__col">
          <section className="panel">
            <header className="panel__head">
              <span className="panel__step">01</span>
              <div>
                <h2>{delivery ? 'Giorno di consegna' : 'Giorno di ritiro'}</h2>
                <p>Le domeniche e i giorni di chiusura non sono prenotabili.</p>
              </div>
            </header>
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
                    setTime(null);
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
          </section>

          {delivery && (
            <section className="panel">
              <header className="panel__head">
                <span className="panel__step">02</span>
                <div>
                  <h2>Orario di consegna</h2>
                  <p>
                    {date
                      ? `Disponibilità per ${longDate(date)}`
                      : 'Seleziona prima un giorno per vedere gli orari.'}
                  </p>
                </div>
              </header>

              {!date && <p className="panel__hint">Nessun giorno selezionato.</p>}
              {date && slots.length === 0 && (
                <p className="panel__hint">
                  Non ci sono più orari disponibili in questa giornata: prova un altro giorno.
                </p>
              )}
              {date && slots.length > 0 && (
                <div className="slots" role="list">
                  {slots.map((slot) => (
                    <button
                      key={slot}
                      type="button"
                      role="listitem"
                      className={`slot ${time === slot ? 'is-selected' : ''}`}
                      onClick={() => {
                        setTime(slot);
                        setError('');
                      }}
                    >
                      {slot}
                    </button>
                  ))}
                </div>
              )}
            </section>
          )}

          <section className="panel">
            <header className="panel__head">
              <span className="panel__step">{delivery ? '03' : '02'}</span>
              <div>
                <h2>I tuoi dati</h2>
                <p>
                  {delivery
                    ? 'Servono al corriere per consegnare e avvisarti se non trova nessuno.'
                    : 'Servono in pasticceria per riconoscere il tuo ordine.'}
                </p>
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

            {delivery && (
              <div className="field-row field-row--stack">
                <label className="field">
                  <span>Indirizzo di consegna</span>
                  <input
                    type="text"
                    value={address}
                    onChange={(event) => {
                      setAddress(event.target.value);
                      setError('');
                    }}
                    placeholder="Es. Via Roma 12, 67039 Sulmona"
                    autoComplete="street-address"
                    required
                  />
                </label>
                <label className="field">
                  <span>Citofono, piano o note</span>
                  <input
                    type="text"
                    value={notes}
                    onChange={(event) => setNotes(event.target.value)}
                    placeholder="Es. Citofono Rossi, secondo piano"
                  />
                </label>
              </div>
            )}
          </section>
        </div>

        <aside className="summary">
          <h2>Il tuo ordine</h2>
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
                  <strong>{money(unitPrice * qty)}</strong>
                </li>
              );
            })}
          </ul>

          <div className="summary__rows">
            <div>
              <span>{delivery ? 'Prodotti' : 'Subtotale'}</span>
              <span>{money(total)}</span>
            </div>
            {delivery && (
              <div>
                <span>Consegna</span>
                <span>{fee === 0 ? 'Gratis' : money(fee)}</span>
              </div>
            )}
          </div>

          <div className="summary__total">
            <span>Totale</span>
            <strong>{money(grandTotal)}</strong>
          </div>

          <div className="summary__pickup">
            <span className="summary__pickup-label">{delivery ? 'Consegna' : 'Ritiro'}</span>
            <strong>{date ? longDate(date) : 'Giorno da scegliere'}</strong>
            {delivery && <span>{time ? `Ore ${time}` : 'Orario da scegliere'}</span>}
            {delivery && address.trim() && <span>a {address.trim()}</span>}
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
                <strong>{delivery ? 'Paghi alla consegna' : 'Paghi al ritiro'}</strong>
                <em>
                  {delivery ? 'In contanti o con carta, al corriere' : 'In contanti o con carta, in cassa'}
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
            Conferma la prenotazione
          </button>
          <p className="summary__note">
            Nessun pagamento online · nessun costo di prenotazione
          </p>
          <Link to="/" className="summary__back">
            Aggiungi altri dolci
          </Link>
        </aside>
      </form>
    </section>
  );
}
