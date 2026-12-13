import { useState, type FormEvent } from 'react';
import { Navigate, Link, useNavigate } from 'react-router-dom';
import { useShop } from '../store/ShopContext';

export function Login() {
  const { state, login } = useShop();
  const navigate = useNavigate();
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [checking, setChecking] = useState(false);

  if (state.loggedIn) return <Navigate to="/dashboard" replace />;

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setChecking(true);
    const ok = await login(password);
    setChecking(false);
    if (!ok) {
      setError('Password non corretta. Riprova.');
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

            <button type="submit" className="btn btn--primary btn--block" disabled={checking}>
              {checking ? 'Controllo…' : 'Entra nella dashboard'}
            </button>
          </form>

          <div className="auth__hint">
            <div className="auth__hint-head">
              <span className="auth__hint-icon" aria-hidden="true">
                🔑
              </span>
              <div>
                <h2>La password la decide il server</h2>
                <p>È la variabile ADMIN_PASSWORD del sito.</p>
              </div>
            </div>
            <p className="auth__hint-note">
              Sul sito pubblicato entra solo la password impostata sul server: la stessa che
              protegge l'email delle notifiche. In anteprima vale <code>DolciAngelo2026!</code>.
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
