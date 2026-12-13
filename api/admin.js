/**
 * /api/admin — accesso al pannello del titolare.
 *
 *   POST    { password } → apre la sessione (cookie HttpOnly)
 *   DELETE               → chiude la sessione
 *
 * La password è la variabile d'ambiente ADMIN_PASSWORD, almeno 8 caratteri.
 * Senza quella il server risponde 503: in anteprima il sito funziona, ma
 * nessuno può cambiare l'indirizzo delle notifiche.
 */
import {
  adminReady,
  checkPassword,
  clearSessionCookie,
  setSessionCookie,
} from '../lib/admin.js';
import { readJsonBody } from '../lib/request.js';

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');

  if (!adminReady()) return res.status(503).json({ error: 'admin_not_configured' });

  if (req.method === 'DELETE') {
    clearSessionCookie(req, res);
    return res.status(200).json({ ok: true });
  }

  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST, DELETE');
    return res.status(405).json({ error: 'method_not_allowed' });
  }

  const body = readJsonBody(req);
  if (!body) return res.status(400).json({ error: 'invalid_body' });

  if (!checkPassword(String(body.password ?? ''))) {
    return res.status(401).json({ error: 'bad_password' });
  }

  setSessionCookie(req, res);
  return res.status(200).json({ ok: true });
}
