/**
 * /api/settings — indirizzo che riceve l'avviso delle prenotazioni.
 *
 *   GET   → { notifyEmail }    indirizzo salvato (stringa vuota se assente)
 *   POST  → { ok, notifyEmail } salva l'indirizzo scelto in dashboard
 *
 * Solo il titolare legge e scrive: la sessione arriva dal cookie di
 * /api/admin, quindi nessun estraneo può dirottare gli avvisi su un indirizzo
 * suo e ricevere i dati dei clienti. Il valore vive nello store condiviso
 * (lib/settings-store.js): la dashboard lo modifica e la function dell'email lo
 * legge da lì, quindi il destinatario lo decide sempre il server.
 *
 * Variabili d'ambiente: ADMIN_PASSWORD, KV_REST_API_URL, KV_REST_API_TOKEN
 * (oppure UPSTASH_REDIS_REST_URL e UPSTASH_REDIS_REST_TOKEN).
 */
import { adminReady, isAdmin } from '../lib/admin.js';
import { readJsonBody } from '../lib/request.js';
import { readNotifyEmail, storeReady, writeNotifyEmail } from '../lib/settings-store.js';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');

  if (!adminReady()) return res.status(503).json({ error: 'admin_not_configured' });
  if (!isAdmin(req)) return res.status(401).json({ error: 'unauthorized' });
  if (!storeReady()) return res.status(503).json({ error: 'store_not_configured' });

  if (req.method === 'GET') {
    try {
      return res.status(200).json({ notifyEmail: await readNotifyEmail() });
    } catch {
      return res.status(502).json({ error: 'store_error' });
    }
  }

  if (req.method === 'POST') {
    const body = readJsonBody(req);
    if (!body) return res.status(400).json({ error: 'invalid_body' });

    // Vuoto è un valore: spegne gli avvisi senza cancellare la chiave.
    const notifyEmail = String(body.notifyEmail ?? '').trim().slice(0, 160);
    if (notifyEmail && !EMAIL_RE.test(notifyEmail)) {
      return res.status(400).json({ error: 'bad_email' });
    }

    try {
      await writeNotifyEmail(notifyEmail);
      return res.status(200).json({ ok: true, notifyEmail });
    } catch {
      return res.status(502).json({ error: 'store_error' });
    }
  }

  res.setHeader('Allow', 'GET, POST');
  return res.status(405).json({ error: 'method_not_allowed' });
}
