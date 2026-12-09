import { Link } from 'react-router-dom';
import { useShop } from '../store/ShopContext';
import { hoursSummary, longDate } from '../utils';
import { Reviews } from '../components/Reviews';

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

const Pin = () => (
  <svg width="14" height="14" viewBox="0 0 24 24" aria-hidden="true">
    <path
      d="M12 21s7-5.6 7-11a7 7 0 1 0-14 0c0 5.4 7 11 7 11Z"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinejoin="round"
    />
    <circle cx="12" cy="10" r="2.4" fill="none" stroke="currentColor" strokeWidth="1.5" />
  </svg>
);

export function Home() {
  const { state } = useShop();
  const days = hoursSummary(state.hours);
  const today = days.find((day) => day.day === new Date().getDay());

  return (
    <div className="page-pattern">
      <section className="home-hero">
        <div className="home-hero__copy">
          <h1>
            La pasticceria
            <br />
            di Sulmona.
          </h1>
          <p>
            Dal laboratorio al banco, ogni giorno: frolle, sfoglie e creme fatte a mano. Ordini i
            dolci online e passi a ritirarli all'orario che scegli.
          </p>
          <div className="hero-actions">
            <Link to="/" className="btn btn--primary">
              La vetrina di Natale <Arrow />
            </Link>
          </div>
          <p className="home-hero__pickup">
            <Pin /> Ritiro in {state.contacts.address}
          </p>
        </div>

        <div className="home-hero__media">
          <img src="/images/vetrina.webp" alt="La vetrina di Dolci D'Angelo" />
        </div>
      </section>

      <section className="story">
        <div className="story__quote">
          <p className="kicker">La nostra storia</p>
          <blockquote>
            «Un dolce buono si riconosce dal profumo, prima ancora che dal sapore.»
          </blockquote>
          <span className="story__sign">— La famiglia D'Angelo</span>
        </div>
        <div className="story__text">
          <p>
            Nel nostro laboratorio si impastano ogni mattina frolle, sfoglie e creme, con burro, uova
            fresche e materie prime del territorio. Il banco raccoglie quello che esce dal forno, il
            frigo custodisce torte e dolci al cucchiaio.
          </p>
          <p>
            Con la prenotazione online scegli cosa mettere da parte e quando passare a ritirarlo: in
            negozio trovi il tuo ordine già pronto, senza code.
          </p>
          <ul className="story__facts">
            <li>
              <strong>Laboratorio interno</strong>
              <span>Dolci preparati in giornata</span>
            </li>
            <li>
              <strong>Ritiro su prenotazione</strong>
              <span>Pronto all'orario scelto</span>
            </li>
            <li>
              <strong>Via della Repubblica 9/A</strong>
              <span>Nel centro di Sulmona</span>
            </li>
          </ul>
        </div>
      </section>

      <section className="info" id="orari">
        <div className="info__hours">
          <p className="kicker">Orari di apertura</p>
          <h2 className="section-title">Quando passare</h2>
          <ul className="hours-list">
            {days.map((day) => (
              <li
                key={day.day}
                className={`${day.closed ? 'is-closed' : ''} ${
                  today?.day === day.day ? 'is-today' : ''
                }`}
              >
                <span>{day.label}</span>
                <span>
                  {day.closed ? 'Chiuso' : day.windows.map((w) => `${w.from}–${w.to}`).join(' · ')}
                </span>
              </li>
            ))}
          </ul>
          {state.closures.length > 0 && (
            <div className="info__closures">
              <strong>Chiusure straordinarie</strong>
              <ul>
                {state.closures.slice(0, 4).map((closure) => (
                  <li key={closure.id}>
                    {closure.label} · {longDate(closure.from)}
                    {closure.to !== closure.from ? ` – ${longDate(closure.to)}` : ''}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>

        <div className="info__contacts">
          <p className="kicker">Dove trovarci</p>
          <h2 className="section-title">Contatti</h2>
          <a className="info__contact" href={`tel:${state.contacts.phone.replace(/\s/g, '')}`}>
            <span>Telefono</span>
            <strong>{state.contacts.phone}</strong>
          </a>
          <a
            className="info__contact"
            href={`https://maps.google.com/?q=${encodeURIComponent(state.contacts.address)}`}
            target="_blank"
            rel="noreferrer"
          >
            <span>Indirizzo</span>
            <strong>{state.contacts.address}</strong>
          </a>
          <a
            className="info__contact"
            href={`https://instagram.com/${state.contacts.instagram.replace('@', '')}`}
            target="_blank"
            rel="noreferrer"
          >
            <span>Instagram</span>
            <strong>@{state.contacts.instagram.replace('@', '')}</strong>
          </a>
          <p className="info__note">
            Si paga al ritiro o alla consegna. Le prenotazioni si possono
            fare fino a 30 minuti prima dell'orario scelto.
          </p>
        </div>
      </section>

      <Reviews />
    </div>
  );
}
