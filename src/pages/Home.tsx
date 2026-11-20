import { useEffect, useState } from 'react';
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

type Zone = 'banco' | 'frigo';
type ZoneSize = 'desktop' | 'tablet' | 'mobile';
type Vertex = [number, number];

/**
 * Unica fonte delle zone: vertici in percentuale sulla foto, per ogni formato
 * (il ritaglio dell'immagine cambia con la larghezza). Da questi nascono sia il
 * clip-path dell'area cliccabile sia il bordo disegnato nell'SVG.
 */
const ZONE_SHAPES: Record<Zone, Record<ZoneSize, Vertex[]>> = {
  banco: {
    desktop: [[0, 63.4], [68.1, 63.9], [68.1, 88.2], [0, 99]],
    tablet: [[0, 63.4], [72.8, 63.9], [72.8, 88.2], [0, 99]],
    mobile: [[0, 63.4], [64.4, 63.9], [64.4, 88.2], [0, 99]],
  },
  frigo: {
    desktop: [[72.8, 27.6], [100, 19.6], [100, 100], [72.8, 100]],
    tablet: [[76.9, 27.6], [100, 19.6], [100, 100], [76.9, 100]],
    mobile: [[69.7, 27.6], [100, 19.6], [100, 100], [69.7, 100]],
  },
};

const toPoints = (shape: Vertex[]) => shape.map(([x, y]) => `${x},${y}`).join(' ');

const toClipPath = (shape: Vertex[]) =>
  `polygon(${shape.map(([x, y]) => `${x}% ${y}%`).join(', ')})`;

/** Le stesse soglie delle media query in cui cambia il ritaglio della foto. */
const SIZE_QUERIES: Array<[ZoneSize, string]> = [
  ['mobile', '(max-width: 760px)'],
  ['tablet', '(max-width: 1080px)'],
];

const readZoneSize = (): ZoneSize =>
  SIZE_QUERIES.find(([, query]) => window.matchMedia(query).matches)?.[0] ?? 'desktop';

function useZoneSize() {
  const [size, setSize] = useState(readZoneSize);

  useEffect(() => {
    const update = () => setSize(readZoneSize());
    const lists = SIZE_QUERIES.map(([, query]) => window.matchMedia(query));
    lists.forEach((list) => list.addEventListener('change', update));
    window.addEventListener('resize', update);
    update();
    return () => {
      lists.forEach((list) => list.removeEventListener('change', update));
      window.removeEventListener('resize', update);
    };
  }, []);

  return size;
}

const ZoneFrame = ({ zone, size }: { zone: Zone; size: ZoneSize }) => (
  <svg
    className="photo-zone__frame"
    viewBox="0 0 100 100"
    preserveAspectRatio="none"
    aria-hidden="true"
  >
    <polygon className="photo-zone__shape" points={toPoints(ZONE_SHAPES[zone][size])} />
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
  const zoneSize = useZoneSize();

  return (
    <div className="page-pattern">
      <section className="home-hero">
        <div className="home-hero__copy">
          <h1>
            Scegli dal banco,
            <br />
            ritira in pasticceria.
          </h1>
          <p>
            Tocca il banco per le paste del mattino o il frigo per torte e dolci al cucchiaio.
            Prenoti giorno e ora del ritiro, paghi in negozio.
          </p>
          <div className="hero-actions">
            <Link to="/bancone" className="btn btn--primary">
              Il banco <Arrow />
            </Link>
            <Link to="/freezer" className="btn btn--outline">
              Il frigo <Arrow />
            </Link>
          </div>
          <p className="home-hero__pickup">
            <Pin /> Ritiro in {state.contacts.address}
          </p>
        </div>

        <div className="home-hero__media">
          <img src="/images/vetrina.webp" alt="Il banco e la vetrina fredda di Dolci D'Angelo" />
          <Link
            to="/bancone"
            className="photo-zone photo-zone--banco"
            aria-label="Vai al banco"
            style={{ clipPath: toClipPath(ZONE_SHAPES.banco[zoneSize]) }}
          >
            <ZoneFrame zone="banco" size={zoneSize} />
            <span className="hotspot">Il banco</span>
          </Link>
          <Link
            to="/freezer"
            className="photo-zone photo-zone--frigo"
            aria-label="Vai al frigo"
            style={{ clipPath: toClipPath(ZONE_SHAPES.frigo[zoneSize]) }}
          >
            <ZoneFrame zone="frigo" size={zoneSize} />
            <span className="hotspot">Il frigo</span>
          </Link>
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
            Il pagamento avviene in pasticceria al ritiro. Le prenotazioni si possono fare fino a 30
            minuti prima dell'orario scelto.
          </p>
        </div>
      </section>

      <Reviews />
    </div>
  );
}
