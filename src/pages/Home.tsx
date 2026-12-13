import { Link } from 'react-router-dom';
import { useShop, useText } from '../store/ShopContext';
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
  const t = useText();
  const days = hoursSummary(state.hours);
  const today = days.find((day) => day.day === new Date().getDay());

  return (
    <div className="page-pattern">
      <section className="home-hero">
        <div className="home-hero__copy">
          <h1 className="home-hero__title">{t('home.title')}</h1>
          <p>{t('home.intro')}</p>
          <div className="hero-actions">
            <Link to="/" className="btn btn--primary">
              {t('home.cta')} <Arrow />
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
          <p className="kicker">{t('home.storyKicker')}</p>
          <blockquote>{t('home.storyQuote')}</blockquote>
          <span className="story__sign">{t('home.storySign')}</span>
        </div>
        <div className="story__text">
          <p className="story__body">{t('home.storyBody')}</p>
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
          <p className="kicker">{t('home.hoursKicker')}</p>
          <h2 className="section-title">{t('home.hoursTitle')}</h2>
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
          <p className="kicker">{t('home.contactsKicker')}</p>
          <h2 className="section-title">{t('home.contactsTitle')}</h2>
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
          <p className="info__note">{t('home.contactsNote')}</p>
        </div>
      </section>

      <Reviews />
    </div>
  );
}
