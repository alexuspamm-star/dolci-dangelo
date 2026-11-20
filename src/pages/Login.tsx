import { useState, type FormEvent } from 'react';
import { Navigate, Link, useNavigate } from 'react-router-dom';
import { useShop } from '../store/ShopContext';

export function Login() {
  const { state, login } = useShop();
  const navigate = useNavigate();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');

  if (state.loggedIn) return <Navigate to="/dashboard" replace />;

  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (!login(username, password)) {
      setError('Credenziali non corrette. Controlla utente e password.');
      return;
    }
    navigate('/dashboard');
  };

  return (
    <section className="auth">
      <div className="auth__visual">
        <img src="/images/vetrina.webp" alt="Il bancone di Dolci D'Angelo" />
        <span className="auth__visual-shade" />
        <div className="auth__visual-text">
          <p className="kicker kicker--light">Area riservata</p>
          <h2>Il pannello del titolare</h2>
          <p>
            Prenotazioni, orari di apertura, recensioni, contatti e gestione dell'account in un unico
            posto.
          </p>
        </div>
      </div>

      <div className="auth__panel">
        <div className="auth__form-wrap">
          <Link to="/" className="auth__brand">
            <img src="/images/logo.webp" alt="Dolci D'Angelo" />
          </Link>
          <h1>Accedi</h1>
          <p className="auth__lede">
            L'accesso è riservato al titolare della pasticceria. I clienti possono prenotare senza
            creare un account.
          </p>

          <form onSubmit={submit} className="auth__form">
            <label className="field">
              <span>Nome utente</span>
              <input
                type="text"
                value={username}
                onChange={(event) => {
                  setUsername(event.target.value);
                  setError('');
                }}
                autoComplete="username"
                placeholder="titolare"
                required
              />
            </label>
            <label className="field">
              <span>Password</span>
              <input
                type="password"
                value={password}
                onChange={(event) => {
                  setPassword(event.target.value);
                  setError('');
                }}
                autoComplete="current-password"
                placeholder="••••••••"
                required
              />
            </label>

            {error && (
              <p className="form-error" role="alert">
                {error}
              </p>
            )}

            <button type="submit" className="btn btn--primary btn--block">
              Entra nella dashboard
            </button>
          </form>

          <div className="auth__hint">
            <div className="auth__hint-head">
              <span className="auth__hint-icon" aria-hidden="true">
                🔑
              </span>
              <div>
                <h2>Credenziali di primo accesso</h2>
                <p>Da cambiare al primo ingresso in “Gestione account”.</p>
              </div>
            </div>
            <div className="auth__cred">
              <span>Nome utente</span>
              <code>titolare</code>
            </div>
            <div className="auth__cred">
              <span>Password</span>
              <code>DolciAngelo2026!</code>
            </div>
            <p className="auth__hint-note">
              Se la password è già stata modificata, usa quella nuova: le credenziali aggiornate sono
              quelle salvate in Gestione account.
            </p>
          </div>

          <p className="auth__foot">
            Non sei il titolare? <Link to="/bancone">Torna a prenotare i tuoi dolci</Link>.
          </p>
        </div>
      </div>
    </section>
  );
}
