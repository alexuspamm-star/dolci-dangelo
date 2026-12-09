/**
 * Indirizzo delle notifiche per le prenotazioni, tenuto fuori dal browser.
 *
 * È una chiave sola in Redis, letta dall'API REST di Upstash (anche tramite
 * l'integrazione Redis di Vercel), così dashboard e function vedono lo stesso
 * valore. Variabili accettate, in ordine:
 *   KV_REST_API_URL / KV_REST_API_TOKEN               (integrazione Vercel)
 *   UPSTASH_REDIS_REST_URL / UPSTASH_REDIS_REST_TOKEN (Upstash diretto)
 */

const KEY = 'dolci-dangelo:notify-email';

const config = () => {
  const url = process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL || '';
  const token = process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN || '';
  return url && token ? { url: url.replace(/\/+$/, ''), token } : null;
};

/** false finché lo store non è configurato sul server. */
export const storeReady = () => config() !== null;

const request = async (path, init = {}) => {
  const store = config();
  if (!store) throw new Error('store_not_configured');

  const response = await fetch(`${store.url}/${path}`, {
    ...init,
    headers: { Authorization: `Bearer ${store.token}`, ...(init.headers ?? {}) },
    cache: 'no-store',
  });

  if (!response.ok) throw new Error(`store_error_${response.status}`);
  return response.json();
};

/**
 * Indirizzo ripulito da spazi e virgolette.
 * Le virgolette restano nei valori salvati dalla prima versione, che
 * scriveva il campo come JSON: senza questa pulizia Resend lo rifiuta (422).
 */
const cleanEmail = (value) =>
  typeof value === 'string' ? value.trim().replace(/^["'\s]+|["'\s]+$/g, '') : '';

/** Indirizzo salvato dalla dashboard (stringa vuota se non impostato). */
export async function readNotifyEmail() {
  const data = await request(`get/${KEY}`);
  return cleanEmail(data?.result);
}

/** Salva (o svuota) l'indirizzo delle notifiche. */
export async function writeNotifyEmail(email) {
  const value = cleanEmail(email);
  // Vuoto: si cancella la chiave invece di scrivere una stringa vuota, che
  // l'API REST rifiuta perché il corpo della richiesta sparirebbe.
  if (!value) {
    await request(`del/${KEY}`, { method: 'POST' });
    return;
  }
  // Testo semplice: il corpo è il valore, senza virgolette aggiunte.
  await request(`set/${KEY}`, {
    method: 'POST',
    headers: { 'Content-Type': 'text/plain' },
    body: value,
  });
}
