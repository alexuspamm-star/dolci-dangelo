import { useEffect, useState, type ChangeEvent, type FormEvent, type KeyboardEvent } from 'react';
import { Link, Navigate, NavLink, Route, Routes } from 'react-router-dom';
import { useShop } from '../store/ShopContext';
import { Stars } from '../components/Stars';
import { longDate, money, todayISO, WEEKDAYS, hoursSummary } from '../utils';
import type { DayHours, HoursWindow, Location, Packaging, Product, Reservation } from '../types';
import { buildVariants, readPhotoFile, type PhotoVariant } from '../imageVariants';
import { loadNotifyEmail, saveNotifyEmail as saveNotifyEmailOnServer } from '../admin';
import { TEXT_FIELDS, TEXT_GROUPS, type TextField } from '../content/texts';

const NAV_ITEMS = [
  { path: '', label: 'Prenotazioni', icon: 'calendar', end: true },
  { path: 'dolci', label: 'Dolci e vetrina', icon: 'cake', end: false },
  { path: 'orari', label: 'Orari e chiusure', icon: 'clock', end: false },
  { path: 'recensioni', label: 'Recensioni', icon: 'star', end: false },
  { path: 'contatti', label: 'Contatti', icon: 'phone', end: false },
  // Nascoste per ora: le pagine restano nel file, si riattivano togliendo
  // il commento qui e nella lista delle Route più sotto.
  // { path: 'opzioni', label: 'Opzioni del sito', icon: 'options', end: false },
  // { path: 'testi', label: 'Testi del sito', icon: 'text', end: false },
  { path: 'account', label: 'Gestione account', icon: 'user', end: false },
];

function NavIcon({ name }: { name: string }) {
  const common = {
    width: 17,
    height: 17,
    viewBox: '0 0 24 24',
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth: 1.6,
    strokeLinecap: 'round' as const,
    strokeLinejoin: 'round' as const,
    'aria-hidden': true,
  };
  if (name === 'calendar') {
    return (
      <svg {...common}>
        <rect x="3.5" y="5" width="17" height="15.5" rx="2.5" />
        <path d="M3.5 9.5h17M8 3v4M16 3v4" />
      </svg>
    );
  }
  if (name === 'clock') {
    return (
      <svg {...common}>
        <circle cx="12" cy="12" r="8.5" />
        <path d="M12 7.5V12l3 2" />
      </svg>
    );
  }
  if (name === 'cake') {
    return (
      <svg {...common}>
        <path d="M4 20.5h16M5.5 20.5v-6.2c0-1 .8-1.8 1.8-1.8h9.4c1 0 1.8.8 1.8 1.8v6.2" />
        <path d="M8.5 9.5c0-1.7 1.6-3 3.5-3s3.5 1.3 3.5 3" />
        <path d="M12 3.8v2.5" />
      </svg>
    );
  }
  if (name === 'star') {
    return (
      <svg {...common}>
        <path d="M12 3.5l2.6 5.4 5.9.8-4.3 4.1 1 5.8L12 16.9l-5.2 2.7 1-5.8L3.5 9.7l5.9-.8z" />
      </svg>
    );
  }
  if (name === 'text') {
    return (
      <svg {...common}>
        <path d="M5 6.5h14M5 12h14M5 17.5h9" />
      </svg>
    );
  }
  if (name === 'options') {
    return (
      <svg {...common}>
        <path d="M4 7.5h6M14 7.5h6M4 16.5h10M18 16.5h2" />
        <circle cx="12" cy="7.5" r="2" />
        <circle cx="16" cy="16.5" r="2" />
      </svg>
    );
  }
  if (name === 'phone') {
    return (
      <svg {...common}>
        <path d="M6.5 3.5h3l1.5 4-2 1.5a11 11 0 0 0 6 6l1.5-2 4 1.5v3a2 2 0 0 1-2.2 2A16.5 16.5 0 0 1 4.5 5.7 2 2 0 0 1 6.5 3.5Z" />
      </svg>
    );
  }
  return (
    <svg {...common}>
      <circle cx="12" cy="8.5" r="3.8" />
      <path d="M4.5 20.5c0-3.6 3.4-6 7.5-6s7.5 2.4 7.5 6" />
    </svg>
  );
}

function Avatar({ src, name, size = 40 }: { src: string | null; name: string; size?: number }) {
  const initials = name
    .split(' ')
    .map((part) => part[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  if (src) {
    return (
      <img
        src={src}
        alt={name}
        className="avatar"
        style={{ width: size, height: size }}
      />
    );
  }
  return (
    <span
      className="avatar avatar--initials"
      style={{ width: size, height: size, fontSize: size * 0.36 }}
    >
      {initials || 'DA'}
    </span>
  );
}

function SectionHead({ kicker, title, text }: { kicker: string; title: string; text?: string }) {
  return (
    <header className="dash-head">
      <p className="kicker">{kicker}</p>
      <h1>{title}</h1>
      {text && <p className="dash-head__text">{text}</p>}
    </header>
  );
}

function EmptyState({ icon, title, text }: { icon: string; title: string; text: string }) {
  return (
    <div className="dash-empty">
      <span aria-hidden="true">{icon}</span>
      <strong>{title}</strong>
      <p>{text}</p>
    </div>
  );
}

export function Dashboard() {
  const { state, logout } = useShop();

  if (!state.loggedIn) return <Navigate to="/login" replace />;

  return (
    <div className="dash">
      <aside className="dash__sidebar">
        <div className="dash__brand">
          <img src="/images/logo-wordmark.png" alt="Dolci D'Angelo" />
          <span>Pannello titolare</span>
        </div>

        <nav className="dash__nav" aria-label="Sezioni dashboard">
          {NAV_ITEMS.map((item) => (
            <NavLink
              key={item.path}
              to={`/dashboard${item.path ? `/${item.path}` : ''}`}
              end={item.end}
              className={({ isActive }) => (isActive ? 'is-active' : '')}
            >
              <NavIcon name={item.icon} />
              {item.label}
            </NavLink>
          ))}
        </nav>

        <div className="dash__side-foot">
          <div className="dash__user">
            <Avatar src={state.account.avatar} name={state.account.displayName} size={38} />
            <div>
              <strong>{state.account.displayName}</strong>
              <span>Titolare</span>
            </div>
          </div>
          <button type="button" className="dash__logout" onClick={logout}>
            Esci
          </button>
        </div>
      </aside>

      <div className="dash__main">
        <header className="dash__topbar">
          <span className="dash__today">{longDate(todayISO())}</span>
          <div className="dash__top-actions">
            <Link to="/" className="dash__top-link">
              Vai al sito ↗
            </Link>
            <Link to="/dashboard/account" aria-label="Gestione account">
              <Avatar src={state.account.avatar} name={state.account.displayName} size={34} />
            </Link>
          </div>
        </header>

        <main className="dash__content">
          <Routes>
            <Route index element={<Bookings />} />
            <Route path="dolci" element={<ProductsAdmin />} />
            <Route path="orari" element={<OpeningHours />} />
            <Route path="recensioni" element={<ReviewsAdmin />} />
            <Route path="contatti" element={<ContactsAdmin />} />
            {/* <Route path="opzioni" element={<OptionsAdmin />} /> */}
            {/* <Route path="testi" element={<SiteTextsAdmin />} /> */}
            <Route path="account" element={<AccountAdmin />} />
          </Routes>
        </main>
      </div>
    </div>
  );
}

function groupByDate(reservations: Reservation[]) {
  const groups = new Map<string, Reservation[]>();
  for (const reservation of reservations) {
    const list = groups.get(reservation.date) ?? [];
    list.push(reservation);
    groups.set(reservation.date, list);
  }
  return [...groups.entries()];
}

function BookingCard({ reservation }: { reservation: Reservation }) {
  const { toggleCollected, deleteReservation } = useShop();
  const isDelivery = reservation.fulfillment === 'delivery';
  return (
    <article className={`booking ${reservation.collected ? 'is-collected' : ''}`}>
      <div className="booking__time">
        <strong>{reservation.time || '—'}</strong>
        <span>{reservation.code}</span>
      </div>
      <div className="booking__main">
        <div className="booking__who">
          <strong>{reservation.name}</strong>
          <a href={`tel:${reservation.phone.replace(/\s/g, '')}`}>{reservation.phone}</a>
          {reservation.email && <a href={`mailto:${reservation.email}`}>{reservation.email}</a>}
        </div>
        <p className={`booking__mode ${isDelivery ? 'is-delivery' : ''}`}>
          {isDelivery
            ? `Consegna · ${reservation.address || 'indirizzo mancante'}`
            : 'Ritiro · da incassare'}
        </p>
        <ul className="booking__items">
          {reservation.items.map((item) => (
            <li key={`${item.productId}-${item.packaging ?? ''}`}>
              <span>{item.qty}×</span> {item.name}
              {item.packaging ? ` · ${item.packaging}` : ''}
            </li>
          ))}
        </ul>
      </div>
      <div className="booking__total">
        <strong>{money(reservation.total)}</strong>
        <span>
          {reservation.collected
            ? isDelivery
              ? 'Consegnata'
              : 'Ritirata'
            : isDelivery
              ? 'Da consegnare'
              : 'Da ritirare'}
        </span>
      </div>
      <div className="booking__actions">
        <button
          type="button"
          className={`mini-btn ${reservation.collected ? '' : 'mini-btn--primary'}`}
          onClick={() => toggleCollected(reservation.id)}
        >
          {reservation.collected
            ? 'Ripristina'
            : isDelivery
              ? 'Segna consegnata'
              : 'Segna ritirata'}
        </button>
        <button
          type="button"
          className="mini-btn mini-btn--danger"
          onClick={() => deleteReservation(reservation.id)}
        >
          Elimina
        </button>
      </div>
    </article>
  );
}

function Bookings() {
  const { state } = useShop();
  const today = todayISO();
  const active = state.reservations
    .filter((reservation) => !reservation.collected)
    .sort((a, b) => `${a.date}T${a.time}`.localeCompare(`${b.date}T${b.time}`));
  const collected = state.reservations
    .filter((reservation) => reservation.collected)
    .sort((a, b) => `${b.date}T${b.time}`.localeCompare(`${a.date}T${a.time}`));

  const revenue = active.reduce((sum, reservation) => sum + reservation.total, 0);
  const todayCount = active.filter((reservation) => reservation.date === today).length;

  return (
    <>
      <SectionHead
        kicker="Prenotazioni"
        title="Le prenotazioni in arrivo"
        text="Tutte le prenotazioni arrivate dal sito. Segna un ordine come completato per archiviarlo."
      />

      <div className="stats">
        <div className="stat">
          <span>Da completare</span>
          <strong>{active.length}</strong>
          <em>prenotazioni attive</em>
        </div>
        <div className="stat">
          <span>Oggi</span>
          <strong>{todayCount}</strong>
          <em>ritiri previsti</em>
        </div>
        <div className="stat">
          <span>Valore ordini</span>
          <strong>{money(revenue)}</strong>
          <em>da incassare</em>
        </div>
      </div>

      {active.length === 0 && collected.length === 0 && (
        <EmptyState
          icon="🗓"
          title="Nessuna prenotazione ancora"
          text="Quando un cliente completerà il checkout, la prenotazione comparirà qui con nome, telefono e dolci scelti."
        />
      )}

      {active.length > 0 && (
        <section className="dash-section">
          <h2 className="dash-section__title">Da completare</h2>
          {groupByDate(active).map(([date, reservations]) => (
            <div className="booking-group" key={date}>
              <div className="booking-group__day">
                <strong>{longDate(date)}</strong>
                <span>
                  {reservations.length} {reservations.length === 1 ? 'ordine' : 'ordini'}
                </span>
              </div>
              {reservations.map((reservation) => (
                <BookingCard key={reservation.id} reservation={reservation} />
              ))}
            </div>
          ))}
        </section>
      )}

      {collected.length > 0 && (
        <section className="dash-section">
          <h2 className="dash-section__title">Archiviate</h2>
          {collected.map((reservation) => (
            <BookingCard key={reservation.id} reservation={reservation} />
          ))}
        </section>
      )}
    </>
  );
}

function OpeningHours() {
  const { state, updateDay, addClosure, removeClosure } = useShop();
  const [special, setSpecial] = useState({ label: '', from: todayISO(), to: todayISO() });
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const days = hoursSummary(state.hours);

  const update = (key: string, day: DayHours) => updateDay(key, day);

  const setWindow = (key: string, day: DayHours, index: number, patch: Partial<HoursWindow>) => {
    update(key, {
      ...day,
      windows: day.windows.map((w, i) => (i === index ? { ...w, ...patch } : w)),
    });
  };

  const addWindow = (key: string, day: DayHours) => {
    update(key, { ...day, windows: [...day.windows, { from: '16:00', to: '20:00' }] });
  };

  const removeWindow = (key: string, day: DayHours, index: number) => {
    update(key, { ...day, windows: day.windows.filter((_, i) => i !== index) });
  };

  const submitClosure = (event: FormEvent) => {
    event.preventDefault();
    if (!special.label.trim()) {
      setError('Dai un nome alla chiusura (es. Ferragosto).');
      return;
    }
    if (special.to < special.from) {
      setError('La data di fine non può precedere quella di inizio.');
      return;
    }
    addClosure({ label: special.label.trim(), from: special.from, to: special.to });
    setSpecial({ label: '', from: todayISO(), to: todayISO() });
    setError('');
    setNotice('Chiusura aggiunta al calendario.');
  };

  return (
    <>
      <SectionHead
        kicker="Orari"
        title="Apertura e chiusure"
        text="Gli orari qui sotto decidono i giorni e le fasce disponibili nel checkout dei clienti."
      />

      <section className="dash-section">
        <div className="dash-section__head">
          <h2 className="dash-section__title">Orario settimanale</h2>
          <span className="dash-section__note">Salvataggio automatico</span>
        </div>
        <div className="hours-table">
          {days.map((day) => {
            const key = String(day.day);
            const dh = state.hours[key] ?? { closed: true, windows: [] };
            return (
              <div className={`hours-row ${dh.closed ? 'is-closed' : ''}`} key={key}>
                <div className="hours-row__day">
                  <strong>{WEEKDAYS[day.day]}</strong>
                  <span>{dh.closed ? 'Chiuso' : 'Aperto'}</span>
                </div>

                <label className="switch">
                  <input
                    type="checkbox"
                    checked={!dh.closed}
                    onChange={(event) => dh && update(key, { ...dh, closed: !event.target.checked })}
                    aria-label={`${WEEKDAYS[day.day]} aperto`}
                  />
                  <span className="switch__track" aria-hidden="true" />
                </label>

                <div className="hours-row__windows">
                  {dh.windows.map((window, index) => (
                    <div className="win" key={index}>
                      <input
                        type="time"
                        value={window.from}
                        disabled={dh.closed}
                        onChange={(event) =>
                          setWindow(key, dh, index, { from: event.target.value })
                        }
                        aria-label={`${WEEKDAYS[day.day]} apertura ${index + 1}`}
                      />
                      <span>—</span>
                      <input
                        type="time"
                        value={window.to}
                        disabled={dh.closed}
                        onChange={(event) => setWindow(key, dh, index, { to: event.target.value })}
                        aria-label={`${WEEKDAYS[day.day]} chiusura ${index + 1}`}
                      />
                      {dh.windows.length > 1 && (
                        <button
                          type="button"
                          className="link-danger"
                          onClick={() => removeWindow(key, dh, index)}
                        >
                          Rimuovi
                        </button>
                      )}
                    </div>
                  ))}
                  {!dh.closed && dh.windows.length < 2 && (
                    <button type="button" className="link-add" onClick={() => addWindow(key, dh)}>
                      + Aggiungi fascia
                    </button>
                  )}
                  {dh.closed && <span className="hours-row__closed">Nessun ritiro in questa giornata</span>}
                </div>
              </div>
            );
          })}
        </div>
      </section>

      <section className="dash-section">
        <div className="dash-section__head">
          <h2 className="dash-section__title">Ferie e chiusure straordinarie</h2>
        </div>

        <form className="closure-form" onSubmit={submitClosure}>
          <label className="field">
            <span>Motivo</span>
            <input
              type="text"
              value={special.label}
              onChange={(event) => {
                setSpecial({ ...special, label: event.target.value });
                setError('');
                setNotice('');
              }}
              placeholder="Es. Ferragosto"
            />
          </label>
          <label className="field">
            <span>Dal</span>
            <input
              type="date"
              value={special.from}
              onChange={(event) => {
                setSpecial({ ...special, from: event.target.value });
                setError('');
              }}
            />
          </label>
          <label className="field">
            <span>Al</span>
            <input
              type="date"
              value={special.to}
              onChange={(event) => {
                setSpecial({ ...special, to: event.target.value });
                setError('');
              }}
            />
          </label>
          <button type="submit" className="btn btn--primary btn--sm">
            Aggiungi chiusura
          </button>
        </form>

        {error && (
          <p className="form-error" role="alert">
            {error}
          </p>
        )}
        {notice && (
          <p className="form-success" role="status">
            {notice}
          </p>
        )}

        {state.closures.length === 0 ? (
          <EmptyState
            icon="☀"
            title="Nessuna chiusura programmata"
            text="Aggiungi qui le ferie o i giorni di chiusura: spariranno automaticamente dalle date prenotabili."
          />
        ) : (
          <ul className="closure-list">
            {state.closures.map((closure) => (
              <li key={closure.id}>
                <div>
                  <strong>{closure.label}</strong>
                  <span>
                    {longDate(closure.from)}
                    {closure.to !== closure.from ? ` → ${longDate(closure.to)}` : ''}
                  </span>
                </div>
                <button
                  type="button"
                  className="mini-btn mini-btn--danger"
                  onClick={() => removeClosure(closure.id)}
                >
                  Elimina
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>
    </>
  );
}

function ReviewsAdmin() {
  const { state, deleteReview } = useShop();
  const average = state.reviews.length
    ? state.reviews.reduce((sum, review) => sum + review.rating, 0) / state.reviews.length
    : 0;

  return (
    <>
      <SectionHead
        kicker="Recensioni"
        title="Cosa dicono i clienti"
        text="Le recensioni vengono pubblicate dai clienti dalla home del sito."
      />

      <div className="stats stats--reviews">
        <div className="stat">
          <span>Media voti</span>
          <strong>{average ? average.toFixed(1).replace('.', ',') : '—'}</strong>
          <em>
            <Stars rating={Math.round(average)} size={13} />
          </em>
        </div>
        <div className="stat">
          <span>Recensioni</span>
          <strong>{state.reviews.length}</strong>
          <em>totali pubblicate</em>
        </div>
        <div className="stat">
          <span>Da 5 stelle</span>
          <strong>{state.reviews.filter((review) => review.rating === 5).length}</strong>
          <em>clienti entusiasti</em>
        </div>
      </div>

      {state.reviews.length === 0 ? (
        <EmptyState
          icon="★"
          title="Ancora nessuna recensione"
          text="Quando i clienti lasceranno un parere dalla home, lo troverai qui."
        />
      ) : (
        <div className="admin-reviews">
          {state.reviews.map((review) => (
            <article className="admin-review" key={review.id}>
              <header>
                <span className="admin-review__avatar" aria-hidden="true">
                  {review.author.slice(0, 1).toUpperCase()}
                </span>
                <div>
                  <strong>{review.author}</strong>
                  <span>{longDate(review.date)}</span>
                </div>
                <Stars rating={review.rating} />
              </header>
              <p>{review.text}</p>
              <button
                type="button"
                className="mini-btn mini-btn--danger"
                onClick={() => deleteReview(review.id)}
              >
                Elimina recensione
              </button>
            </article>
          ))}
        </div>
      )}
    </>
  );
}

/** Messaggio in chiaro per un errore di /api/settings. */
const notifyProblem = (error: string, action: 'read' | 'save') => {
  if (error === 'unauthorized') return 'Sessione scaduta: esci e rientra nella dashboard.';
  if (error === 'admin_not_configured') {
    return 'Sul server manca ADMIN_PASSWORD: l’indirizzo non si può cambiare.';
  }
  if (error === 'store_not_configured') {
    return 'Sul server manca lo store condiviso: l’indirizzo non si può salvare.';
  }
  if (error === 'bad_email') return 'Indirizzo non valido: controlla e riprova.';
  return action === 'read'
    ? 'Non riesco a leggere l’indirizzo salvato sul server.'
    : 'Salvataggio non riuscito: riprova tra poco.';
};

function ContactsAdmin() {
  const { state, saveContacts } = useShop();
  const [draft, setDraft] = useState(state.contacts);
  const [saved, setSaved] = useState(false);

  // L'indirizzo degli avvisi vive sul server, protetto dalla sessione del
  // titolare: qui si legge e si modifica.
  const [notifyEmail, setNotifyEmail] = useState('');
  const [notifyStatus, setNotifyStatus] = useState<'loading' | 'idle' | 'saving' | 'saved' | 'error'>(
    'loading',
  );
  const [notifyError, setNotifyError] = useState('');

  useEffect(() => {
    let alive = true;
    void loadNotifyEmail().then((result) => {
      if (!alive) return;
      if (!result.ok) {
        setNotifyStatus('error');
        setNotifyError(notifyProblem(result.error, 'read'));
        return;
      }
      setNotifyEmail(result.notifyEmail);
      setNotifyStatus('idle');
    });
    return () => {
      alive = false;
    };
  }, []);

  const saveNotifyEmail = async () => {
    setNotifyStatus('saving');
    setNotifyError('');
    const result = await saveNotifyEmailOnServer(notifyEmail.trim());
    if (!result.ok) {
      setNotifyStatus('error');
      setNotifyError(notifyProblem(result.error, 'save'));
      return;
    }
    setNotifyEmail(result.notifyEmail);
    setNotifyStatus('saved');
  };

  const submit = (event: FormEvent) => {
    event.preventDefault();
    saveContacts({ ...draft, instagram: draft.instagram.replace(/^@/, '').trim() });
    setSaved(true);
  };

  return (
    <>
      <SectionHead
        kicker="Contatti"
        title="Come ti trovano i clienti"
        text="Questi dati compaiono nel footer del sito e nella sezione contatti della home. Da qui scegli anche l'email che riceve l'avviso di ogni prenotazione."
      />

      <form className="account-form" onSubmit={submit}>
        <section className="dash-section">
          <div className="dash-section__head">
            <h2 className="dash-section__title">Recapiti</h2>
          </div>

          <div className="field-row">
            <label className="field">
              <span>Numero di telefono</span>
              <input
                type="text"
                value={draft.phone}
                onChange={(event) => {
                  setDraft({ ...draft, phone: event.target.value });
                  setSaved(false);
                }}
                placeholder="0864 567256"
              />
            </label>
            <label className="field">
              <span>Instagram (nome utente)</span>
              <div className="input-prefix">
                <span>@</span>
                <input
                  type="text"
                  value={draft.instagram.replace(/^@/, '')}
                  onChange={(event) => {
                    setDraft({ ...draft, instagram: event.target.value });
                    setSaved(false);
                  }}
                  placeholder="dolcidangelo"
                />
              </div>
            </label>
          </div>

          <label className="field">
            <span>Via e città</span>
            <input
              type="text"
              value={draft.address}
              onChange={(event) => {
                setDraft({ ...draft, address: event.target.value });
                setSaved(false);
              }}
              placeholder="V.le della Repubblica 9/A, Sulmona (AQ)"
            />
          </label>

          <div className="form-footer">
            <button type="submit" className="btn btn--primary">
              Salva contatti
            </button>
            {saved && (
              <span className="form-success" role="status">
                Contatti aggiornati.
              </span>
            )}
          </div>
        </section>

        <section className="dash-section">
          <div className="dash-section__head">
            <h2 className="dash-section__title">Notifiche prenotazioni</h2>
            {notifyStatus === 'loading' && <span className="dash-section__note">Carico…</span>}
          </div>

          <label className="field">
            <span>Email da avvisare</span>
            <input
              type="email"
              value={notifyEmail}
              onChange={(event) => {
                setNotifyEmail(event.target.value);
                setNotifyStatus('idle');
              }}
              onKeyDown={(event) => {
                if (event.key !== 'Enter') return;
                event.preventDefault();
                void saveNotifyEmail();
              }}
              placeholder="tu@dolcidangelo.it"
              disabled={notifyStatus === 'loading'}
            />
            <em className="field-note">
              A ogni nuova prenotazione arriva qui il riepilogo con nome, telefono, dolci e
              orario. L'indirizzo è salvato sul server e vale per tutti i visitatori: se lo
              lasci vuoto non parte nessun avviso.
            </em>
          </label>

          <div className="form-footer">
            <button
              type="button"
              className="btn btn--primary"
              onClick={() => void saveNotifyEmail()}
              disabled={notifyStatus === 'loading' || notifyStatus === 'saving'}
            >
              {notifyStatus === 'saving' ? 'Salvo…' : 'Salva email'}
            </button>
            {notifyStatus === 'saved' && (
              <span className="form-success" role="status">
                Email aggiornata.
              </span>
            )}
            {notifyStatus === 'error' && (
              <span className="form-error" role="status">
                {notifyError}
              </span>
            )}
          </div>
        </section>
      </form>
    </>
  );
}

function SiteTextsAdmin() {
  const { state, saveTexts } = useShop();
  // Bozza: le pagine non cambiano finché non premi «Salva testi».
  const [draft, setDraft] = useState<Record<string, string>>(() =>
    Object.fromEntries(
      TEXT_FIELDS.map((field) => [field.key, state.texts[field.key] ?? field.value]),
    ),
  );
  const [notice, setNotice] = useState('');

  const currentValue = (field: TextField) => draft[field.key] ?? field.value;
  const changedCount = TEXT_FIELDS.filter((field) => currentValue(field) !== field.value).length;

  const write = (field: TextField, value: string) => {
    setDraft((prev) => ({ ...prev, [field.key]: value }));
    setNotice('');
  };

  const submit = (event: FormEvent) => {
    event.preventDefault();
    const next: Record<string, string> = {};
    for (const field of TEXT_FIELDS) {
      const value = currentValue(field).trim();
      if (value && value !== field.value) next[field.key] = value;
    }
    saveTexts(next);
    setNotice('Testi aggiornati: il sito usa le nuove scritte.');
  };

  return (
    <>
      <SectionHead
        kicker="Testi"
        title="Le scritte del sito"
        text="Titoli, frasi e pulsanti di tutte le pagine. Scrivi qui, poi premi «Salva testi»: le pagine non cambiano finché non salvi."
      />

      <form className="account-form" onSubmit={submit}>
        {TEXT_GROUPS.map((group) => (
          <section className="dash-section" key={group}>
            <div className="dash-section__head">
              <h2 className="dash-section__title">{group}</h2>
            </div>
            <div className="text-fields">
              {TEXT_FIELDS.filter((field) => field.group === group).map((field) => {
                const value = currentValue(field);
                const edited = value !== field.value;
                return (
                  <label className="field text-field" key={field.key}>
                    <span>{field.label}</span>
                    {field.long ? (
                      <textarea
                        rows={3}
                        value={value}
                        onChange={(event) => write(field, event.target.value)}
                      />
                    ) : (
                      <input
                        type="text"
                        value={value}
                        onChange={(event) => write(field, event.target.value)}
                      />
                    )}
                    <span className="text-field__foot">
                      {edited ? (
                        <button
                          type="button"
                          className="link-danger"
                          onClick={() => {
                            write(field, field.value);
                          }}
                        >
                          Ripristina
                        </button>
                      ) : (
                        <em className="field-note">Testo di partenza</em>
                      )}
                    </span>
                  </label>
                );
              })}
            </div>
          </section>
        ))}

        <section className="dash-section">
          <p className="field-note field-note--block">
            Nella conferma della prenotazione puoi usare i segnaposti <code>{'{nome}'}</code>,{' '}
            <code>{'{data}'}</code> e <code>{'{indirizzo}'}</code>: il sito li sostituisce da solo.
          </p>
          <div className="form-footer">
            <button type="submit" className="btn btn--primary">
              Salva testi
            </button>
            {changedCount > 0 && (
              <span className="dash-section__note">
                {changedCount} {changedCount === 1 ? 'testo cambiato' : 'testi cambiati'}
              </span>
            )}
            {notice && (
              <span className="form-success" role="status">
                {notice}
              </span>
            )}
          </div>
        </section>
      </form>
    </>
  );
}

function OptionsAdmin() {
  const { state, saveOptions } = useShop();
  const options = state.options;
  const [fee, setFee] = useState(String(options.deliveryFee).replace('.', ','));

  const toggleDelivery = () => {
    saveOptions({ ...options, homeDelivery: !options.homeDelivery });
  };

  // Costo scritto con la virgola o col punto; mai sotto zero.
  const commitFee = () => {
    const parsed = Number(fee.replace(',', '.'));
    const value =
      Number.isFinite(parsed) && parsed >= 0
        ? Math.round(parsed * 100) / 100
        : options.deliveryFee;
    setFee(String(value).replace('.', ','));
    if (value !== options.deliveryFee) saveOptions({ ...options, deliveryFee: value });
  };

  return (
    <>
      <SectionHead
        kicker="Opzioni"
        title="Cosa offri ai clienti"
        text="Le offerte spente non compaiono nel sito. Accendile quando servono e il checkout si aggiorna subito."
      />

      <section className="dash-section">
        <div className="dash-section__head">
          <h2 className="dash-section__title">Consegna a casa</h2>
          <span className="dash-section__note">Salvataggio automatico</span>
        </div>

        <div className="option-row">
          <div className="option-row__main">
            <strong>{options.homeDelivery ? 'Attiva' : 'Spenta'}</strong>
            <span>
              Accesa, il cliente sceglie tra ritiro in pasticceria e consegna a casa, con
              l'indirizzo. Spenta, il checkout chiede solo il ritiro.
            </span>
          </div>
          <label className="switch">
            <input
              type="checkbox"
              checked={options.homeDelivery}
              onChange={toggleDelivery}
              aria-label="Consegna a casa"
            />
            <span className="switch__track" aria-hidden="true" />
          </label>
        </div>

        <label className="field option-row__fee">
          <span>Costo della spedizione (€)</span>
          <input
            type="text"
            inputMode="decimal"
            value={fee}
            onChange={(event) => setFee(event.target.value)}
            onBlur={commitFee}
            onKeyDown={(event) => {
              if (event.key !== 'Enter') return;
              event.preventDefault();
              event.currentTarget.blur();
            }}
            placeholder="5,00"
            disabled={!options.homeDelivery}
          />
          <em className="field-note">
            Si somma al totale dell'ordine. Con 0 la spedizione è gratuita.
          </em>
        </label>
      </section>

      <section className="dash-section">
        <div className="dash-section__head">
          <h2 className="dash-section__title">Pagamento online</h2>
        </div>
        <p className="field-note field-note--block">
          Non è ancora disponibile: il cliente paga sempre al ritiro o alla consegna. Quando
          collegheremo un sistema di pagamento, l'opzione comparirà qui.
        </p>
      </section>
    </>
  );
}

function AccountAdmin() {
  const { state, saveAccount } = useShop();
  const account = state.account;
  const [displayName, setDisplayName] = useState(account.displayName);
  const [avatar, setAvatar] = useState<string | null>(account.avatar);
  const [error, setError] = useState('');
  const [saved, setSaved] = useState('');

  const onFile = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    if (file.size > 1_500_000) {
      setError('Immagine troppo pesante: scegline una sotto 1,5 MB.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      setAvatar(String(reader.result));
      setError('');
      setSaved('');
    };
    reader.readAsDataURL(file);
  };

  const submit = (event: FormEvent) => {
    event.preventDefault();
    setSaved('');
    if (!displayName.trim()) {
      setError('Il nome è obbligatorio.');
      return;
    }
    saveAccount({ displayName: displayName.trim(), avatar });
    setError('');
    setSaved('Account aggiornato.');
  };

  return (
    <>
      <SectionHead
        kicker="Account"
        title="Gestione account"
        text="Immagine profilo e nome del titolare."
      />

      <form className="account-form" onSubmit={submit}>
        <section className="dash-section">
          <div className="account-profile">
            <Avatar src={avatar} name={displayName || account.displayName} size={92} />
            <div className="account-profile__actions">
              <label className="btn btn--ghost btn--ghost-dark btn--sm">
                Carica immagine
                <input type="file" accept="image/*" onChange={onFile} hidden />
              </label>
              {avatar && (
                <button
                  type="button"
                  className="mini-btn"
                  onClick={() => {
                    setAvatar(null);
                    setSaved('');
                  }}
                >
                  Rimuovi foto
                </button>
              )}
              <span className="field-note">JPG o PNG, max 1,5 MB.</span>
            </div>
          </div>

          <label className="field">
            <span>Nome visualizzato</span>
            <input
              type="text"
              value={displayName}
              onChange={(event) => {
                setDisplayName(event.target.value);
                setSaved('');
              }}
            />
          </label>
        </section>

        <section className="dash-section">
          <div className="dash-section__head">
            <h2 className="dash-section__title">Accesso</h2>
          </div>
          <p className="field-note field-note--block">
            La password della dashboard è la variabile ADMIN_PASSWORD impostata sul server: da qui
            non si cambia, così chi conosce il sito non può prendere il controllo degli avvisi.
          </p>

          {error && (
            <p className="form-error" role="alert">
              {error}
            </p>
          )}

          <div className="form-footer">
            <button type="submit" className="btn btn--primary">
              Salva modifiche
            </button>
            {saved && (
              <span className="form-success" role="status">
                {saved}
              </span>
            )}
          </div>
          <p className="field-note field-note--block">
            Nome e immagine restano in questo browser. L'accesso e l'email delle notifiche passano
            invece dal server.
          </p>
        </section>
      </form>
    </>
  );
}

/* ------------------------------------------------------------------ dolci */

const EMPTY_DRAFT = {
  name: '',
  price: '',
  unit: 'cad.',
  location: 'bancone' as Location,
  ingredients: '',
  description: '',
  tag: '',
};

const UNITS = ['cad.', 'intera', 'intero', 'teglia', 'kg'];
const MAX_PHOTOS = 6;

/** Importo in euro scritto con la virgola; 0 se non è un numero valido. */
const parsePrice = (value: string) => {
  const parsed = Number(value.replace(',', '.'));
  return Number.isFinite(parsed) && parsed >= 0 ? Math.round(parsed * 100) / 100 : 0;
};

function PackagingRow({ pack }: { pack: Packaging }) {
  const { state, updatePackaging, removePackaging } = useShop();
  const [name, setName] = useState(pack.name);
  const [note, setNote] = useState(pack.note);
  const [price, setPrice] = useState(String(pack.price).replace('.', ','));

  const commit = () => {
    const clean = name.trim();
    if (!clean) {
      setName(pack.name);
      return;
    }
    const extra = parsePrice(price);
    if (clean !== pack.name || note.trim() !== pack.note || extra !== pack.price) {
      updatePackaging({ ...pack, name: clean, note, price: extra });
      setPrice(String(extra).replace('.', ','));
    }
  };

  // Invio chiude il campo e fa scattare il salvataggio, come il blur.
  const saveOnEnter = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key !== 'Enter') return;
    event.preventDefault();
    event.currentTarget.blur();
  };

  return (
    <li className="pack-row">
      <input
        type="text"
        value={name}
        onChange={(event) => setName(event.target.value)}
        onBlur={commit}
        onKeyDown={saveOnEnter}
        aria-label={`Nome della confezione ${pack.name}`}
      />
      <input
        type="text"
        value={note}
        onChange={(event) => setNote(event.target.value)}
        onBlur={commit}
        onKeyDown={saveOnEnter}
        placeholder="Nota per il cliente"
        aria-label={`Nota della confezione ${pack.name}`}
      />
      <label className="pack-row__price">
        <span>+ €</span>
        <input
          type="text"
          inputMode="decimal"
          value={price}
          onChange={(event) => setPrice(event.target.value)}
          onBlur={commit}
          onKeyDown={saveOnEnter}
          aria-label={`Prezzo aggiuntivo della confezione ${pack.name}`}
        />
      </label>
      <button
        type="button"
        className="mini-btn mini-btn--danger"
        onClick={() => removePackaging(pack.id)}
        disabled={state.packaging.length <= 1}
        title={state.packaging.length <= 1 ? 'Deve restare almeno una confezione' : undefined}
      >
        Elimina
      </button>
    </li>
  );
}

function PackagingAdmin() {
  const { state, addPackaging, storageError } = useShop();
  const [name, setName] = useState('');
  const [note, setNote] = useState('');
  const [price, setPrice] = useState('');

  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (!name.trim()) return;
    addPackaging(name, note, parsePrice(price));
    setName('');
    setNote('');
    setPrice('');
  };

  return (
    <section className="dash-section">
      <div className="dash-section__head">
        <h2 className="dash-section__title">Tipi di impacchettamento</h2>
        <span className="dash-section__note">Salvataggio automatico</span>
      </div>
      <p className="field-note">
        Il cliente li trova nella scheda di ogni panettone, prima di aggiungere al carrello. Il
        supplemento si somma al prezzo di ogni pezzo.
      </p>

      <ul className="pack-list">
        {state.packaging.map((pack) => (
          <PackagingRow key={pack.id} pack={pack} />
        ))}
      </ul>

      <form className="pack-add" onSubmit={submit}>
        <input
          type="text"
          value={name}
          onChange={(event) => setName(event.target.value)}
          placeholder="Nuova confezione (es. Cofanetto legno)"
          aria-label="Nome della nuova confezione"
        />
        <input
          type="text"
          value={note}
          onChange={(event) => setNote(event.target.value)}
          placeholder="Nota facoltativa"
          aria-label="Nota della nuova confezione"
        />
        <input
          type="text"
          inputMode="decimal"
          value={price}
          onChange={(event) => setPrice(event.target.value)}
          placeholder="Supplemento €"
          aria-label="Prezzo aggiuntivo della nuova confezione"
        />
        <button type="submit" className="btn btn--ghost btn--ghost-dark btn--sm">
          + Aggiungi
        </button>
      </form>

      {storageError && (
        <p className="form-error" role="alert">
          {storageError}
        </p>
      )}
    </section>
  );
}

function ProductsAdmin() {
  const { products, storageError, addProduct, updateProduct, deleteProduct } = useShop();
  const [draft, setDraft] = useState(EMPTY_DRAFT);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [photos, setPhotos] = useState<string[]>([]);
  const [variants, setVariants] = useState<PhotoVariant[]>([]);
  const [gallery, setGallery] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const vetrina = products.filter((product) => product.location === 'vetrina');
  const catalogo = products.filter((product) => product.location !== 'vetrina');
  const bancone = products.filter((product) => product.location === 'bancone').length;
  const freezer = products.filter((product) => product.location === 'freezer').length;

  const patch = (value: Partial<typeof EMPTY_DRAFT>) => {
    setDraft((prev) => ({ ...prev, ...value }));
    setError('');
    setNotice('');
  };

  const resetForm = () => {
    setDraft(EMPTY_DRAFT);
    setEditingId(null);
    setPhotos([]);
    setVariants([]);
    setGallery([]);
    setError('');
  };

  const startNew = (location: Location = 'bancone') => {
    resetForm();
    setDraft({ ...EMPTY_DRAFT, location });
    setNotice('');
    setFormOpen(true);
  };

  const startEdit = (product: Product) => {
    setDraft({
      name: product.name,
      price: String(product.price).replace('.', ','),
      unit: product.unit,
      location: product.location,
      ingredients: product.ingredients.join(', '),
      description: product.description,
      tag: product.tag ?? '',
    });
    setEditingId(product.id);
    setPhotos([]);
    setVariants([]);
    setGallery(product.images?.length ? product.images : [product.image]);
    setError('');
    setNotice('');
    setFormOpen(true);
  };

  const onFiles = async (event: ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(event.target.files ?? []).slice(0, 5);
    event.target.value = '';
    if (files.length === 0) return;
    setBusy(true);
    setError('');
    try {
      const sources = await Promise.all(files.map(readPhotoFile));
      setPhotos(sources);
      setVariants([]);
    } catch {
      setError('Non riesco a leggere una delle foto: prova con JPG o PNG.');
    } finally {
      setBusy(false);
    }
  };

  const onGalleryFiles = async (event: ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(event.target.files ?? []);
    event.target.value = '';
    if (files.length === 0) return;
    setBusy(true);
    setError('');
    try {
      const sources = await Promise.all(files.slice(0, MAX_PHOTOS).map(readPhotoFile));
      setGallery((prev) => [...prev, ...sources].slice(0, MAX_PHOTOS));
    } catch {
      setError('Non riesco a leggere una delle foto: prova con JPG o PNG.');
    } finally {
      setBusy(false);
    }
  };

  const makeCover = (src: string) => {
    setGallery((prev) => [src, ...prev.filter((item) => item !== src)]);
  };

  const generate = async () => {
    if (photos.length === 0) {
      setError('Carica prima una o più foto del dolce.');
      return;
    }
    setBusy(true);
    setError('');
    try {
      const list = await buildVariants(photos);
      setVariants(list);
      makeCover(list[0].src);
    } catch {
      setError('Generazione non riuscita: riprova con foto più leggere.');
    } finally {
      setBusy(false);
    }
  };

  const submit = (event: FormEvent) => {
    event.preventDefault();
    const price = Number(draft.price.replace(',', '.'));
    if (draft.name.trim().length < 2) {
      setError('Scrivi il nome del dolce.');
      return;
    }
    if (!Number.isFinite(price) || price <= 0) {
      setError('Inserisci un prezzo valido, ad esempio 2,50.');
      return;
    }
    if (draft.ingredients.trim().length === 0) {
      setError('Elenca almeno un ingrediente principale.');
      return;
    }
    if (draft.description.trim().length < 12) {
      setError('Scrivi una breve descrizione, almeno una frase.');
      return;
    }
    if (gallery.length === 0) {
      setError('Carica almeno una foto del dolce.');
      return;
    }
    const images = gallery.slice(0, MAX_PHOTOS);

    const payload = {
      name: draft.name.trim(),
      price: Math.round(price * 100) / 100,
      unit: draft.unit,
      location: draft.location,
      description: draft.description.trim(),
      ingredients: draft.ingredients
        .split(',')
        .map((ingredient) => ingredient.trim())
        .filter(Boolean),
      image: images[0],
      images,
      tag: draft.tag.trim() || undefined,
    };

    let saved = false;
    if (editingId) {
      const existing = products.find((product) => product.id === editingId);
      saved = existing ? updateProduct({ ...existing, ...payload }) : false;
    } else {
      saved = Boolean(addProduct(payload));
    }
    if (!saved) {
      setError('Salvataggio non riuscito: il dolce è ancora qui sotto, libera spazio e riprova.');
      return;
    }
    setNotice(
      editingId
        ? 'Dolce aggiornato: le modifiche sono già online.'
        : 'Dolce aggiunto al catalogo.',
    );
    setFormOpen(false);
    resetForm();
  };

  const remove = (product: Product) => {
    if (!window.confirm(`Eliminare “${product.name}” dal catalogo?`)) return;
    deleteProduct(product.id);
    setNotice('Dolce rimosso dal catalogo.');
  };

  return (
    <>
      <SectionHead
        kicker="Vetrina"
        title="I dolci del negozio"
        text="Banco, frigo e vetrina di Natale: prezzi, ingredienti, descrizioni e foto, tutto dallo stesso posto."
      />

      <div className="stats">
        <div className="stat">
          <span>Al bancone</span>
          <strong>{bancone}</strong>
          <em>dolci in vetrina</em>
        </div>
        <div className="stat">
          <span>Nel frigo</span>
          <strong>{freezer}</strong>
          <em>torte e monoporzioni</em>
        </div>
        <div className="stat">
          <span>In vetrina</span>
          <strong>{vetrina.length}</strong>
          <em>panettoni di Natale</em>
        </div>
      </div>

      <section className="dash-section">
        <div className="dash-section__head">
          <h2 className="dash-section__title">Panettoni di Natale</h2>
          <button
            type="button"
            className="btn btn--ghost btn--ghost-dark btn--sm"
            onClick={() => startNew('vetrina')}
          >
            + Nuovo panettone
          </button>
        </div>

        {vetrina.length === 0 ? (
          <EmptyState
            icon="🎄"
            title="Nessun panettone in vetrina"
            text="Aggiungi un panettone scegliendo “Vetrina di Natale”: comparirà nella vetrina interattiva del sito e nel carrello."
          />
        ) : (
          <div className="pa-list">
            {vetrina.map((product) => (
              <article className="pa-row" key={product.id}>
                <span className="pa-row__art">
                  <img src={product.image} alt="" />
                </span>
                <div className="pa-row__main">
                  <strong>{product.name}</strong>
                  <span>
                    {product.tag ?? 'Vetrina di Natale'} · {product.ingredients.length} ingredienti
                  </span>
                </div>
                <span className="pa-row__price">
                  {money(product.price)} <em>{product.unit}</em>
                </span>
                <div className="pa-row__actions">
                  <button type="button" className="mini-btn" onClick={() => startEdit(product)}>
                    Modifica
                  </button>
                  <button
                    type="button"
                    className="mini-btn mini-btn--danger"
                    onClick={() => remove(product)}
                  >
                    Elimina
                  </button>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

      <PackagingAdmin />

      <div className="pa-toolbar">
        <h2 className="dash-section__title">Catalogo</h2>
        <button type="button" className="btn btn--primary btn--sm" onClick={() => startNew()}>
          + Nuovo dolce
        </button>
      </div>

      {notice && (
        <p className="form-success pa-notice" role="status">
          {notice}
        </p>
      )}

      {storageError && (
        <p className="form-error pa-notice" role="alert">
          {storageError}
        </p>
      )}

      {formOpen && (
        <form className="pa-form" onSubmit={submit}>
          <div className="pa-form__head">
            <div>
              <h2>{editingId ? 'Modifica dolce' : 'Nuovo dolce'}</h2>
              <p className="field-note">
                Nome, prezzo, ingredienti e descrizione: è quello che il cliente legge nel pop-up.
              </p>
            </div>
            <button
              type="button"
              className="icon-btn"
              onClick={() => {
                setFormOpen(false);
                resetForm();
              }}
              aria-label="Chiudi il form"
            >
              ✕
            </button>
          </div>

          <div className="field-row">
            <label className="field">
              <span>Nome del dolce</span>
              <input
                type="text"
                value={draft.name}
                onChange={(event) => patch({ name: event.target.value })}
                placeholder="Es. Torta ricotta e pere"
              />
            </label>
            <label className="field">
              <span>Prezzo in euro</span>
              <input
                type="text"
                inputMode="decimal"
                value={draft.price}
                onChange={(event) => patch({ price: event.target.value })}
                placeholder="Es. 18,00"
              />
            </label>
          </div>

          <div className="field-row">
            <label className="field">
              <span>Unità di vendita</span>
              <select
                value={draft.unit}
                onChange={(event) => patch({ unit: event.target.value })}
              >
                {UNITS.map((unit) => (
                  <option value={unit} key={unit}>
                    {unit}
                  </option>
                ))}
              </select>
            </label>
            <label className="field">
              <span>Dove si trova</span>
              <select
                value={draft.location}
                onChange={(event) => patch({ location: event.target.value as Location })}
              >
                <option value="bancone">Bancone</option>
                <option value="freezer">Frigo</option>
                <option value="vetrina">Vetrina di Natale</option>
              </select>
            </label>
          </div>

          <label className="field">
            <span>Ingredienti principali</span>
            <input
              type="text"
              value={draft.ingredients}
              onChange={(event) => patch({ ingredients: event.target.value })}
              placeholder="Farina, burro, uova, ricotta…"
            />
            <em className="field-note">Separali con una virgola.</em>
          </label>

          <label className="field">
            <span>Descrizione breve</span>
            <textarea
              value={draft.description}
              onChange={(event) => patch({ description: event.target.value })}
              placeholder="Due righe su come è fatto e come si serve."
            />
          </label>

          <label className="field">
            <span>Etichetta (facoltativa)</span>
            <input
              type="text"
              value={draft.tag}
              onChange={(event) => patch({ tag: event.target.value })}
              placeholder="Es. Da ordinare, Appena sfornati"
            />
          </label>

          <div className="pa-photos">
            <div className="pa-photos__head">
              <div>
                <span className="pa-label">Foto del dolce</span>
                <p className="field-note">
                  Carica da 2 a 4 scatti da prospettive diverse. Il sito prepara 5 proposte e tu
                  scegli quella che ti convince di più.
                </p>
              </div>
              <label className="btn btn--ghost btn--ghost-dark btn--sm">
                Carica foto
                <input type="file" accept="image/*" multiple onChange={onFiles} hidden />
              </label>
            </div>

            {photos.length > 0 && (
              <div className="pa-uploads">
                {photos.map((photo, index) => (
                  <span className="pa-upload" key={index}>
                    <img src={photo} alt={`Foto caricata ${index + 1}`} />
                  </span>
                ))}
              </div>
            )}

            {photos.length > 0 && (
              <button
                type="button"
                className="btn btn--outline btn--sm"
                onClick={generate}
                disabled={busy}
              >
                {busy ? 'Preparo le proposte…' : variants.length ? 'Rigenera le 5 foto' : 'Genera 5 foto'}
              </button>
            )}

            {variants.length > 0 && (
              <div className="pa-variants">
                {variants.map((variant) => (
                  <button
                    type="button"
                    key={variant.id}
                    className={`pa-variant ${gallery[0] === variant.src ? 'is-chosen' : ''}`}
                    onClick={() => makeCover(variant.src)}
                  >
                    <img src={variant.src} alt={variant.label} />
                    <span>{variant.label}</span>
                  </button>
                ))}
              </div>
            )}

            <div className="pa-gallery">
              <div className="pa-photos__head">
                <div>
                  <span className="pa-label">
                    Galleria del dolce · {gallery.length}/{MAX_PHOTOS}
                  </span>
                  <p className="field-note">
                    La prima foto è la copertina. Le altre si vedono nella scheda del panettone.
                  </p>
                </div>
                <label className="btn btn--ghost btn--ghost-dark btn--sm">
                  Aggiungi foto
                  <input
                    type="file"
                    accept="image/*"
                    multiple
                    onChange={onGalleryFiles}
                    disabled={gallery.length >= MAX_PHOTOS}
                    hidden
                  />
                </label>
              </div>

              {gallery.length > 0 ? (
                <ul className="pa-gallery__list">
                  {gallery.map((src, index) => (
                    <li className={`pa-gallery__item ${index === 0 ? 'is-cover' : ''}`} key={index}>
                      <img src={src} alt={`Foto ${index + 1}`} />
                      {index === 0 ? (
                        <span className="pa-gallery__badge">Copertina</span>
                      ) : (
                        <button
                          type="button"
                          className="mini-btn"
                          onClick={() => makeCover(src)}
                        >
                          Rendi copertina
                        </button>
                      )}
                      <button
                        type="button"
                        className="pa-gallery__remove"
                        onClick={() => setGallery((prev) => prev.filter((_, i) => i !== index))}
                        aria-label={`Rimuovi foto ${index + 1}`}
                      >
                        ✕
                      </button>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="field-note">
                  Carica le foto, genera una copertina oppure aggiungile qui alla galleria.
                </p>
              )}
            </div>
          </div>

          {error && (
            <p className="form-error" role="alert">
              {error}
            </p>
          )}

          <div className="form-footer">
            <button type="submit" className="btn btn--primary" disabled={busy}>
              {editingId ? 'Salva modifiche' : 'Aggiungi al catalogo'}
            </button>
            <span className="field-note">
              Le foto vengono ottimizzate e salvate in questo browser.
            </span>
          </div>
        </form>
      )}

      {catalogo.length === 0 ? (
        <EmptyState
          icon="🍰"
          title="Il catalogo è vuoto"
          text="Aggiungi il primo dolce: comparirà subito al banco o nel frigo del sito."
        />
      ) : (
        <div className="pa-list">
          {catalogo.map((product) => (
            <article className="pa-row" key={product.id}>
              <span className="pa-row__art">
                <img src={product.image} alt="" />
              </span>
              <div className="pa-row__main">
                <strong>{product.name}</strong>
                <span>
                  {product.location === 'bancone' ? 'Bancone' : 'Frigo'} ·{' '}
                  {product.ingredients.length} ingredienti
                </span>
              </div>
              <span className="pa-row__price">
                {money(product.price)} <em>{product.unit}</em>
              </span>
              <div className="pa-row__actions">
                <button type="button" className="mini-btn" onClick={() => startEdit(product)}>
                  Modifica
                </button>
                <button
                  type="button"
                  className="mini-btn mini-btn--danger"
                  onClick={() => remove(product)}
                >
                  Elimina
                </button>
              </div>
            </article>
          ))}
        </div>
      )}
    </>
  );
}
