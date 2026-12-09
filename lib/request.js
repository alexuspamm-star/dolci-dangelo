/**
 * Corpo JSON della richiesta, o null se non è un oggetto.
 * Le function di Vercel lo consegnano già come oggetto: la stringa si gestisce
 * per i test e per le chiamate dirette.
 */
export const readJsonBody = (req) => {
  let body = req.body;
  if (typeof body === 'string') {
    try {
      body = JSON.parse(body);
    } catch {
      return null;
    }
  }
  return body && typeof body === 'object' && !Array.isArray(body) ? body : null;
};

/**
 * true quando la richiesta arriva dalle pagine del sito.
 *
 * Serve a non accettare comandi da altri siti. Chi chiama con curl può
 * omettere l'header: su quelle richieste valgono i limiti per IP.
 */
export const isSameSite = (req) => {
  const origin = req.headers.origin || req.headers.referer;
  if (!origin) return true;
  const expected =
    process.env.APP_ORIGIN || (req.headers.host ? `https://${req.headers.host}` : '');
  if (!expected) return true;
  try {
    return new URL(origin).origin === new URL(expected).origin;
  } catch {
    return false;
  }
};
