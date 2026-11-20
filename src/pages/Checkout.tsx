import { useMemo, useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useShop, useCartLines } from '../store/ShopContext';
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
  const { state, createReservation } = useShop();
  const lines = useCartLines();
  const navigate = useNavigate();

  const [date, setDate] = useState<string | null>(null);
  const [time, setTime] = useState<string | null>(null);
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [error, setError] = useState('');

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

  const total = lines.reduce((sum, line) => sum + line.product.price * line.qty, 0);
  const canBook =
    lines.length > 0 &&
    Boolean(date) &&
    Boolean(time) &&
    name.trim().length > 1 &&
    phone.replace(/\D/g, '').length >= 6;

  if (lines.length === 0) {
    return (
      <section className="checkout checkout--empty">
        <div className="empty-card">
          <span className="empty-card__icon" aria-hidden="true">
            🧺
          </span>
          <p className="kicker">Checkout</p>
          <h1>Il carrello è vuoto</h1>
          <p>Aggiungi qualche dolce dal bancone o dal freezer per poter prenotare il ritiro.</p>
          <div className="empty-card__actions">
            <Link className="btn btn--primary" to="/bancone">
              Sfoglia il bancone
            </Link>
            <Link className="btn btn--ghost btn--ghost-dark" to="/freezer">
              Apri il freezer
            </Link>
          </div>
        </div>
      </section>
    );
  }

  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (!date || !time) {
      setError('Scegli il giorno e l\u2019orario di ritiro.');
      return;
    }
    if (!canBook) {
      setError('Inserisci nome e un numero di telefono valido.');
      return;
    }
    const reservation = createReservation({ name, phone, date, time });
    if (!reservation) {
      setError('Non è stato possibile completare la prenotazione. Riprova.');
      return;
    }
    navigate(`/prenotazione/${reservation.id}`);
  };

  return (
    <section className="checkout">
      <header className="checkout__head">
        <Link to="/" className="back">
          ← Torna alla home
        </Link>
        <p className="kicker">Ultimo passo</p>
        <h1 className="checkout__title">Prenota il ritiro</h1>
        <p className="checkout__lede">
          Scegli il giorno e l'orario in cui passare in pasticceria. Ti aspettiamo con l'ordine
          pronto: il pagamento si fa in negozio.
        </p>
      </header>

      <form className="checkout__grid" onSubmit={submit}>
        <div className="checkout__col">
          <section className="panel">
            <header className="panel__head">
              <span className="panel__step">01</span>
              <div>
                <h2>Giorno di ritiro</h2>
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

          <section className="panel">
            <header className="panel__head">
              <span className="panel__step">02</span>
              <div>
                <h2>Orario di ritiro</h2>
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

          <section className="panel">
            <header className="panel__head">
              <span className="panel__step">03</span>
              <div>
                <h2>I tuoi dati</h2>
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
          </section>
        </div>

        <aside className="summary">
          <h2>Il tuo ordine</h2>
          <ul className="summary__items">
            {lines.map(({ product, qty }) => (
              <li key={product.id}>
                <span className="summary__qty">{qty}×</span>
                <span className="summary__name">
                  {product.name}
                  <em>{product.unit}</em>
                </span>
                <strong>{money(product.price * qty)}</strong>
              </li>
            ))}
          </ul>

          <div className="summary__total">
            <span>Totale</span>
            <strong>{money(total)}</strong>
          </div>

          <div className="summary__pickup">
            <span className="summary__pickup-label">Ritiro</span>
            <strong>{date ? longDate(date) : 'Giorno da scegliere'}</strong>
            <span>{time ? `Ore ${time}` : 'Orario da scegliere'}</span>
          </div>

          {error && (
            <p className="form-error" role="alert">
              {error}
            </p>
          )}

          <button type="submit" className="btn btn--primary btn--block" disabled={!canBook}>
            Prenota
          </button>
          <p className="summary__note">
            Pagamento in pasticceria al ritiro · Nessun costo di prenotazione
          </p>
          <Link to="/" className="summary__back">
            Aggiungi altri dolci
          </Link>
        </aside>
      </form>
    </section>
  );
}
