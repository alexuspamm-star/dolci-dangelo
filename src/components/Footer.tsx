import { Link } from 'react-router-dom';
import { useShop } from '../store/ShopContext';
import { hoursSummary } from '../utils';

export function Footer() {
  const { state } = useShop();
  const days = hoursSummary(state.hours);

  return (
    <footer className="footer">
      <div className="footer__inner">
        <div className="footer__brand">
          <img src="/images/logo-wordmark.png" alt="Dolci D'Angelo" className="footer__logo" />
          <p>
            Pasticceria artigianale a Sulmona. Paste del banco e torte del frigo, da prenotare online
            e ritirare in negozio.
          </p>
        </div>

        <div className="footer__col">
          <h3>Naviga</h3>
          <Link to="/">Home</Link>
          <Link to="/bancone">Il banco</Link>
          <Link to="/freezer">Il frigo</Link>
          <Link to="/checkout">Il tuo carrello</Link>
        </div>

        <div className="footer__col footer__col--hours">
          <h3>Orari</h3>
          <ul>
            {days.map((day) => (
              <li key={day.day}>
                <span>{day.label}</span>
                <span className={day.closed ? 'is-closed' : ''}>
                  {day.closed
                    ? 'Chiuso'
                    : day.windows.map((w) => `${w.from}–${w.to}`).join(' · ')}
                </span>
              </li>
            ))}
          </ul>
        </div>

        <div className="footer__col">
          <h3>Contatti</h3>
          <a href={`tel:${state.contacts.phone.replace(/\s/g, '')}`}>{state.contacts.phone}</a>
          <span>{state.contacts.address}</span>
          <a
            href={`https://instagram.com/${state.contacts.instagram.replace('@', '')}`}
            target="_blank"
            rel="noreferrer"
          >
            @{state.contacts.instagram.replace('@', '')}
          </a>
        </div>
      </div>

      <div className="footer__bottom">
        <span>© {new Date().getFullYear()} Dolci D'Angelo · Sulmona (AQ)</span>
        <span>Prenotazioni online · ritiro in pasticceria</span>
      </div>
    </footer>
  );
}
