/**
 * Accesso al pannello del titolare, verificato dal server.
 *
 * La password vive solo nella variabile d'ambiente ADMIN_PASSWORD: il browser
 * non la contiene. Chi fa login con POST /api/admin riceve un cookie HttpOnly
 * firmato con la stessa password, quindi non serve un secondo segreto e
 * `/api/settings` accetta solo chi ce l'ha.
 */
import { createHash, createHmac, timingSafeEqual } from 'node:crypto';

const COOKIE = 'dda_admin';
const MAX_AGE_SECONDS = 7 * 24 * 60 * 60;

const password = () => process.env.ADMIN_PASSWORD ?? '';

/** false finché il server non ha la password: senza, nessuno può scrivere. */
export const adminReady = () => password().length >= 8;

/** Confronto a tempo costante: l'hash pareggia la lunghezza dei valori. */
const sameValue = (a, b) =>
  timingSafeEqual(createHash('sha256').update(String(a)).digest(), createHash('sha256').update(String(b)).digest());

const sign = (expires) => createHmac('sha256', password()).update(expires).digest('hex');

export const checkPassword = (input) => adminReady() && sameValue(input, password());

/** `Secure` tranne sulle prove in locale con http, dove il browser lo scarta. */
const cookie = (req, value, maxAge) =>
  `${COOKIE}=${value}; Path=/; HttpOnly;${
    req.headers['x-forwarded-proto'] === 'http' ? '' : ' Secure;'
  } SameSite=Strict; Max-Age=${maxAge}`;

export const setSessionCookie = (req, res) => {
  const expires = String(Date.now() + MAX_AGE_SECONDS * 1000);
  res.setHeader('Set-Cookie', cookie(req, `${expires}.${sign(expires)}`, MAX_AGE_SECONDS));
};

export const clearSessionCookie = (req, res) => res.setHeader('Set-Cookie', cookie(req, '', 0));

/** true quando la richiesta porta una sessione valida del titolare. */
export const isAdmin = (req) => {
  if (!adminReady()) return false;
  const token = String(req.headers.cookie ?? '')
    .split(';')
    .map((part) => part.trim())
    .find((part) => part.startsWith(`${COOKIE}=`))
    ?.slice(COOKIE.length + 1);
  const [expires, signature] = String(token ?? '').split('.');
  if (!expires || !signature || Number(expires) < Date.now()) return false;
  return sameValue(signature, sign(expires));
};
