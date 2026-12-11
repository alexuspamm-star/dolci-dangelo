import { Link, useParams } from 'react-router-dom';
import { useShop } from '../store/ShopContext';
import { buildCalendarFile, downloadCalendarFile, longDate, money } from '../utils';

export function Success() {
  const { id } = useParams();
  const { state } = useShop();
  const reservation = state.reservations.find((item) => item.id === id);

  if (!reservation) {
    return (
      <section className="confirm confirm--empty">
        <div className="empty-card">
          <p className="kicker">Prenotazione</p>
          <h1>Prenotazione non trovata</h1>
          <p>Il link potrebbe non essere più valido. Puoi sempre prenotare un nuovo ordine.</p>
          <Link className="btn btn--primary" to="/">
            Torna alla home
          </Link>
        </div>
      </section>
    );
  }

  const addToCalendar = () => {
    const content = buildCalendarFile(reservation, "Dolci D'Angelo", state.contacts.address);
    downloadCalendarFile(content, `prenotazione-${reservation.code}.ics`);
  };

  return (
    <section className="confirm">
      <div className="confirm__card">
        <span className="confirm__check" aria-hidden="true">
          <svg width="30" height="30" viewBox="0 0 24 24" fill="none">
            <path
              d="M5 12.5l4.5 4.5L19 7"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </span>
        <p className="kicker">Prenotazione confermata</p>
        <h1>Ci vediamo in pasticceria</h1>
        <p className="confirm__lede">
          {`Grazie ${reservation.name.split(' ')[0]}! Il tuo ordine è stato messo da parte. Passa a ritirarlo ${longDate(reservation.date)} negli orari di apertura e mostra il codice in cassa.`}
        </p>

        <div className="confirm__code">
          <span>Codice prenotazione</span>
          <strong>{reservation.code}</strong>
        </div>

        <dl className="confirm__grid">
          <div>
            <dt>Ritiro</dt>
            <dd>{longDate(reservation.date)}</dd>
          </div>
          {reservation.time && (
            <div>
              <dt>Ora</dt>
              <dd>{reservation.time}</dd>
            </div>
          )}
          <div>
            <dt>Telefono</dt>
            <dd>{reservation.phone}</dd>
          </div>
          <div>
            <dt>Totale</dt>
            <dd>{money(reservation.total)}</dd>
          </div>
        </dl>

        <p className="confirm__payment">
          {`Pagamento al ritiro in pasticceria · ${money(reservation.total)}`}
        </p>

        <ul className="confirm__items">
          {reservation.items.map((item) => (
            <li key={`${item.productId}-${item.packaging ?? ''}`}>
              <span>{item.qty}×</span>
              <span className="confirm__item-name">
                {item.name}
                {item.packaging && <em>Confezione: {item.packaging}</em>}
              </span>
              <strong>{money(item.price * item.qty)}</strong>
            </li>
          ))}
        </ul>

        <div className="confirm__actions">
          <Link className="btn btn--ghost btn--ghost-dark" to="/">
            Torna alla home
          </Link>
          <button type="button" className="btn btn--primary" onClick={addToCalendar}>
            <svg width="17" height="17" viewBox="0 0 24 24" fill="none" aria-hidden="true">
              <rect x="3.5" y="5" width="17" height="15.5" rx="2.5" stroke="currentColor" strokeWidth="1.5" />
              <path d="M3.5 9.5h17M8 3v4M16 3v4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
            </svg>
            Segna sul calendario
          </button>
        </div>

        <p className="confirm__note">
          «Segna sul calendario» scarica un evento "Prenotazione Dolci D'Angelo" con data e ora:
          aprendolo si aggiunge al calendario di iOS o Android.
        </p>
        <p className="confirm__address">{state.contacts.address}</p>
      </div>
    </section>
  );
}
