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
  // APP_ORIGIN può arrivare senza schema o con spazi: "dolcidangelo.it" e
  // "https://dolcidangelo.it/" valgono lo stesso. Senza la variabile si usa
  // l'host della richiesta, che il browser imposta sempre sul sito chiamato.
  const expected = process.env.APP_ORIGIN?.trim()
    ? /^[a-z][a-z0-9+.-]*:\/\//i.test(process.env.APP_ORIGIN.trim())
      ? process.env.APP_ORIGIN.trim()
      : `https://${process.env.APP_ORIGIN.trim()}`
    : req.headers.host
      ? `https://${req.headers.host}`
      : '';
  if (!expected) return true;
  try {
    return new URL(origin).origin === new URL(expected).origin;
  } catch {
    return false;
  }
};
