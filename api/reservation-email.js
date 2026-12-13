/**
 * POST /api/reservation-email — avvisa il titolare che è arrivata una prenotazione.
 *
 * Funziona su Vercel senza dipendenze: usa la REST API di Resend.
 * Variabili d'ambiente da impostare su Vercel:
 *   RESEND_API_KEY     chiave dell'account Resend (re_…)
 *   RESERVATION_FROM   mittente verificato, es. "Dolci D'Angelo <prenotazioni@dolcidangelo.it>"
 *   KV_REST_API_URL / KV_REST_API_TOKEN   store condiviso con l'indirizzo
 *
 * Il destinatario lo decide solo il server: è l'indirizzo salvato dalla
 * dashboard nello store (lib/settings-store.js), e il corpo della richiesta non
 * può indicarne uno, così l'endpoint non spedisce email verso indirizzi
 * arbitrari. Senza chiave o senza indirizzo la function risponde 503 e la
 * prenotazione resta comunque valida: l'email è un avviso, non parte
 * dell'ordine.
 *
 * Contro lo spam, senza servizi esterni: si accettano solo prenotazioni con la
 * forma che produce il sito (codice, data, orario, totale coerente), una stessa
 * prenotazione avvisa una volta sola e ogni IP ha un tetto di invii ogni dieci
 * minuti. Il tetto è alto e i doppioni non lo consumano, perché più clienti
 * possono condividere lo stesso IP (reti mobili e aziendali). La memoria è per
 * istanza della function: ferma le raffiche, non è un contatore globale.
 */

import { isSameSite, readJsonBody } from '../lib/request.js';
import { readNotifyEmail, storeReady } from '../lib/settings-store.js';

const RESEND_ENDPOINT = 'https://api.resend.com/emails';
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

// Forma delle prenotazioni create da src/store/ShopContext.tsx
const ID_RE = /^[A-Za-z0-9-]{6,64}$/;
const CODE_RE = /^DA-[A-Z]{2}\d{3}$/;
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const TIME_RE = /^([01]\d|2[0-3]):[0-5]\d$/;

const euro = new Intl.NumberFormat('it-IT', { style: 'currency', currency: 'EUR' });

const clean = (value, max = 200) => String(value ?? '').trim().slice(0, max);

const escapeHtml = (value) =>
  String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');

const longDate = (iso) => {
  const date = new Date(`${iso}T12:00:00Z`);
  if (Number.isNaN(date.getTime())) return iso;
  return new Intl.DateTimeFormat('it-IT', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(date);
};

const readReservation = (input) => {
  if (!input || typeof input !== 'object') return null;

  const id = clean(input.id, 64);
  const code = clean(input.code, 20);
  const date = clean(input.date, 10);
  const time = clean(input.time, 5);
  const name = clean(input.name, 80);
  const phone = clean(input.phone, 40);
  const rawEmail = clean(input.email, 160);
  const email = EMAIL_RE.test(rawEmail) ? rawEmail : '';
  // Consegna a casa solo se il cliente lascia un indirizzo: altrimenti è
  // una prenotazione inventata.
  const fulfillment = input.fulfillment === 'delivery' ? 'delivery' : 'pickup';
  const address = clean(input.address, 200);
  if (fulfillment === 'delivery' && address.length < 5) return null;
  // Solo prenotazioni con la forma che produce il checkout.
  if (!ID_RE.test(id) || !CODE_RE.test(code) || !DATE_RE.test(date)) return null;
  if (time && !TIME_RE.test(time)) return null;
  if (name.length < 2 || phone.replace(/\D/g, '').length < 6) return null;

  const items = (Array.isArray(input.items) ? input.items.slice(0, 40) : [])
    .map((item) => ({
      name: clean(item?.name, 120),
      packaging: clean(item?.packaging, 60),
      qty: Math.min(99, Math.max(1, Math.trunc(Number(item?.qty) || 0))),
      price: Math.max(0, Number(item?.price) || 0),
    }))
    .filter((item) => item.name && item.qty > 0 && item.price > 0);

  if (items.length === 0) return null;

  const total = Math.max(0, Number(input.total) || 0);
  const subtotal = items.reduce((sum, item) => sum + item.price * item.qty, 0);
  const deliveryFee =
    fulfillment === 'delivery'
      ? Math.min(50, Math.max(0, Math.round((Number(input.deliveryFee) || 0) * 100) / 100))
      : 0;
  // Il totale deve tornare con righe più spedizione: un corpo inventato non passa.
  if (Math.abs(total - (subtotal + deliveryFee)) > 0.05) return null;

  return {
    id,
    code,
    name,
    phone,
    email,
    date,
    time,
    fulfillment,
    address: fulfillment === 'delivery' ? address : '',
    deliveryFee,
    notes: clean(input.notes, 400),
    total,
    items,
    dateLabel: longDate(date),
  };
};

/* ------------------------------------------- email di conferma al cliente */

const euroFmt = (value) => euro.format(value);

/** Oggetto, HTML e testo della conferma che riceve chi ha prenotato. */
const customerMail = (reservation, from) => {
  const rows = reservation.items
    .map(
      (item) => `<tr>
        <td style="padding:9px 0;border-bottom:1px solid #ece6da;color:#1b2b26;font-size:14px">
          ${item.qty}× ${escapeHtml(item.name)}${
            item.packaging ? ` <span style="color:#7a7367">· ${escapeHtml(item.packaging)}</span>` : ''
          }
        </td>
        <td align="right" style="padding:9px 0;border-bottom:1px solid #ece6da;color:#1b2b26;font-size:14px;white-space:nowrap">
          ${euroFmt(item.price * item.qty)}
        </td>
      </tr>`,
    )
    .join('');

  const when = [reservation.dateLabel, reservation.time ? `ore ${reservation.time}` : '']
    .filter(Boolean)
    .join(' · ');
  const delivery = reservation.fulfillment === 'delivery';
  const shop = clean(from.replace(/^.*<|>.*$/g, ''), 160);

  const html = `<div style="background:#f7f3ea;padding:28px 16px;font-family:Georgia,'Times New Roman',serif">
    <div style="max-width:560px;margin:0 auto;background:#fff;border:1px solid #ece6da;border-radius:14px;padding:28px">
      <p style="margin:0 0 6px;font-family:Helvetica,Arial,sans-serif;font-size:11px;letter-spacing:.18em;text-transform:uppercase;color:#b9975b">
        Prenotazione confermata
      </p>
      <h1 style="margin:0 0 6px;font-size:24px;font-weight:500;color:#0c322b">Grazie ${escapeHtml(
        reservation.name,
      )}!</h1>
      <p style="margin:0 0 20px;font-family:Helvetica,Arial,sans-serif;font-size:13px;color:#7a7367">
        Abbiamo ricevuto la tua prenotazione. Il codice è
        <strong style="color:#0c322b">${escapeHtml(reservation.code)}</strong>: conservalo.
      </p>

      <p style="margin:0 0 18px;padding:14px 16px;background:#f7f3ea;border-radius:10px;font-family:Helvetica,Arial,sans-serif;font-size:14px;color:#1b2b26">
        <strong>${delivery ? 'Consegna a casa' : 'Ritiro in negozio'}</strong><br>
        ${escapeHtml(when)}
        ${
          delivery && reservation.address
            ? `<br><span style="color:#7a7367">${escapeHtml(reservation.address)}</span>`
            : ''
        }
      </p>

      <table width="100%" cellpadding="0" cellspacing="0" style="border-collapse:collapse">
        ${rows}
        ${
          reservation.deliveryFee > 0
            ? `<tr>
                <td style="padding:9px 0;border-bottom:1px solid #ece6da;font-family:Helvetica,Arial,sans-serif;font-size:13px;color:#7a7367">Spedizione</td>
                <td align="right" style="padding:9px 0;border-bottom:1px solid #ece6da;font-size:14px;color:#1b2b26;white-space:nowrap">${euroFmt(
                  reservation.deliveryFee,
                )}</td>
              </tr>`
            : ''
        }
        <tr>
          <td style="padding:12px 0 0;font-family:Helvetica,Arial,sans-serif;font-size:13px;color:#7a7367">Totale</td>
          <td align="right" style="padding:12px 0 0;font-size:18px;color:#0c322b">${euroFmt(
            reservation.total,
          )}</td>
        </tr>
      </table>

      <p style="margin:16px 0 0;font-family:Helvetica,Arial,sans-serif;font-size:13px;color:#a4551f">
        Paghi ${delivery ? 'alla consegna' : 'al ritiro'}, in negozio. Non serve pagare online.
      </p>

      ${
        reservation.notes
          ? `<p style="margin:14px 0 0;padding-top:14px;border-top:1px dashed #ece6da;font-family:Helvetica,Arial,sans-serif;font-size:13px;color:#7a7367">
              <strong style="color:#1b2b26">Le tue note:</strong> ${escapeHtml(reservation.notes)}
            </p>`
          : ''
      }

      <p style="margin:18px 0 0;padding-top:14px;border-top:1px dashed #ece6da;font-family:Helvetica,Arial,sans-serif;font-size:12px;color:#7a7367">
        Per modificare o annullare, rispondi a questa email${shop ? ` (${escapeHtml(shop)})` : ''}.
      </p>
    </div>
  </div>`;

  const text = [
    `Grazie ${reservation.name}, la tua prenotazione è confermata.`,
    '',
    `Codice: ${reservation.code}`,
    `${delivery ? 'Consegna a casa' : 'Ritiro in negozio'}: ${when}`,
    delivery && reservation.address ? `Indirizzo: ${reservation.address}` : '',
    '',
    ...reservation.items.map(
      (item) =>
        `${item.qty}× ${item.name}${item.packaging ? ` · ${item.packaging}` : ''} — ${euroFmt(
          item.price * item.qty,
        )}`,
    ),
    reservation.deliveryFee > 0 ? `Spedizione: ${euroFmt(reservation.deliveryFee)}` : '',
    `Totale: ${euroFmt(reservation.total)}`,
    `Paghi ${delivery ? 'alla consegna' : 'al ritiro'}, in negozio. Non serve pagare online.`,
    reservation.notes ? `Le tue note: ${reservation.notes}` : '',
    '',
    'Per modificare o annullare, rispondi a questa email.',
  ]
    .filter(Boolean)
    .join('\n');

  return {
    subject: `Prenotazione confermata · ${reservation.code} · Dolci D'Angelo`,
    html,
    text,
  };
};

/* ------------------------------------------------------- protezione spam */

const WINDOW_MS = 10 * 60 * 1000;
// Ogni prenotazione ora manda due email: il tetto per IP scende.
const LIMIT_PER_WINDOW = 15;
const SENT_TTL_MS = 24 * 60 * 60 * 1000;

/** Invii per IP nella finestra corrente. */
const hits = new Map();
/** Prenotazioni già avvisate, per non mandare doppioni. */
const sent = new Map();

const clientIp = (req) => {
  const forwarded = req.headers['x-forwarded-for'];
  const first = Array.isArray(forwarded) ? forwarded[0] : String(forwarded ?? '').split(',')[0];
  return first.trim() || req.socket?.remoteAddress || 'sconosciuto';
};

/** true quando l'IP ha già esaurito gli invii della finestra. */
const overLimit = (ip) => {
  const now = Date.now();
  const recent = (hits.get(ip) ?? []).filter((time) => now - time < WINDOW_MS);
  recent.push(now);
  hits.set(ip, recent);
  // La mappa non deve crescere all'infinito: dimentica gli IP fermi da un giro.
  if (hits.size > 1000) {
    for (const [key, times] of hits) {
      if (now - times[times.length - 1] > WINDOW_MS) hits.delete(key);
    }
  }
  return recent.length > LIMIT_PER_WINDOW;
};

const alreadySent = (id) => {
  const now = Date.now();
  for (const [key, time] of sent) {
    if (now - time > SENT_TTL_MS) sent.delete(key);
  }
  if (sent.has(id)) return true;
  return false;
};

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ error: 'method_not_allowed' });
  }

  const body = readJsonBody(req);
  if (!body) return res.status(400).json({ error: 'invalid_body' });

  if (!isSameSite(req)) return res.status(403).json({ error: 'forbidden_origin' });

  const reservation = readReservation(body.reservation);
  if (!reservation) return res.status(400).json({ error: 'invalid_reservation' });

  // Stessa prenotazione (es. un doppio invio del browser): non si avvisa due
  // volte e non consuma il tetto dell'IP.
  if (alreadySent(reservation.id)) return res.status(200).json({ ok: true, duplicate: true });

  if (overLimit(clientIp(req))) {
    res.setHeader('Retry-After', String(Math.round(WINDOW_MS / 1000)));
    return res.status(429).json({ error: 'too_many_requests' });
  }

  // Destinatario deciso dal server: l'indirizzo della dashboard, letto dallo
  // store. Un eventuale `to` nel corpo è ignorato.
  const key = process.env.RESEND_API_KEY;
  if (!key || !storeReady()) return res.status(503).json({ error: 'mail_not_configured' });

  let to = '';
  try {
    to = clean(await readNotifyEmail(), 160);
  } catch {
    return res.status(502).json({ error: 'store_error' });
  }
  if (!EMAIL_RE.test(to)) return res.status(503).json({ error: 'mail_not_configured' });

  const rows = reservation.items
    .map(
      (item) => `<tr>
        <td style="padding:9px 0;border-bottom:1px solid #ece6da;color:#1b2b26;font-size:14px">
          ${item.qty}× ${escapeHtml(item.name)}${
            item.packaging ? ` <span style="color:#7a7367">· ${escapeHtml(item.packaging)}</span>` : ''
          }
        </td>
        <td align="right" style="padding:9px 0;border-bottom:1px solid #ece6da;color:#1b2b26;font-size:14px;white-space:nowrap">
          ${euro.format(item.price * item.qty)}
        </td>
      </tr>`,
    )
    .join('');

  const html = `<div style="background:#f7f3ea;padding:28px 16px;font-family:Georgia,'Times New Roman',serif">
    <div style="max-width:560px;margin:0 auto;background:#fff;border:1px solid #ece6da;border-radius:14px;padding:28px">
      <p style="margin:0 0 6px;font-family:Helvetica,Arial,sans-serif;font-size:11px;letter-spacing:.18em;text-transform:uppercase;color:#b9975b">
        Nuova prenotazione
      </p>
      <h1 style="margin:0 0 4px;font-size:24px;font-weight:500;color:#0c322b">${escapeHtml(
        reservation.name,
      )}</h1>
      <p style="margin:0 0 20px;font-family:Helvetica,Arial,sans-serif;font-size:13px;color:#7a7367">
        Codice <strong style="color:#0c322b">${escapeHtml(reservation.code)}</strong> ·
        ${escapeHtml(reservation.phone)}
        ${reservation.email ? ` · ${escapeHtml(reservation.email)}` : ''}
      </p>

      <p style="margin:0 0 18px;padding:14px 16px;background:#f7f3ea;border-radius:10px;font-family:Helvetica,Arial,sans-serif;font-size:14px;color:#1b2b26">
        <strong>${reservation.fulfillment === 'delivery' ? 'Consegna' : 'Ritiro'}</strong>
        ${escapeHtml(reservation.dateLabel)}
        ${
          reservation.fulfillment === 'delivery'
            ? `<br><span style="color:#7a7367">${escapeHtml(reservation.address)}</span>`
            : ''
        }
      </p>

      <table width="100%" cellpadding="0" cellspacing="0" style="border-collapse:collapse">
        ${rows}
        <tr>
          <td style="padding:12px 0 0;font-family:Helvetica,Arial,sans-serif;font-size:13px;color:#7a7367">Totale</td>
          <td align="right" style="padding:12px 0 0;font-size:18px;color:#0c322b">${euro.format(
            reservation.total,
          )}</td>
        </tr>
      </table>

      <p style="margin:16px 0 0;font-family:Helvetica,Arial,sans-serif;font-size:13px;color:#a4551f">
        Da incassare ${reservation.fulfillment === 'delivery' ? 'alla consegna' : 'al ritiro'}
      </p>

      ${
        reservation.notes
          ? `<p style="margin:14px 0 0;padding-top:14px;border-top:1px dashed #ece6da;font-family:Helvetica,Arial,sans-serif;font-size:13px;color:#7a7367">
              <strong style="color:#1b2b26">Note:</strong> ${escapeHtml(reservation.notes)}
            </p>`
          : ''
      }
    </div>
  </div>`;

  const text = [
    `Nuova prenotazione ${reservation.code}`,
    '',
    `Cliente: ${reservation.name}`,
    `Telefono: ${reservation.phone}`,
    reservation.email ? `Email: ${reservation.email}` : '',
    `${reservation.fulfillment === 'delivery' ? 'Consegna' : 'Ritiro'}: ${
      reservation.dateLabel
    }`,
    reservation.address ? `Indirizzo: ${reservation.address}` : '',
    '',
    ...reservation.items.map(
      (item) =>
        `${item.qty}× ${item.name}${item.packaging ? ` · ${item.packaging}` : ''} — ${euro.format(
          item.price * item.qty,
        )}`,
    ),
    reservation.deliveryFee > 0
      ? `Spedizione: ${euro.format(reservation.deliveryFee)}`
      : '',
    `Totale: ${euro.format(reservation.total)}`,
    reservation.fulfillment === 'delivery' ? 'Da incassare alla consegna' : 'Da incassare al ritiro',
    reservation.notes ? `Note: ${reservation.notes}` : '',
  ]
    .filter(Boolean)
    .join('\n');

  const from =
    process.env.RESERVATION_FROM || "Dolci D'Angelo <onboarding@resend.dev>";
  const subject = `Nuova prenotazione · ${reservation.name} · ${[
    reservation.date,
    reservation.time,
  ]
    .filter(Boolean)
    .join(' ')}`;

  try {
    const response = await fetch(RESEND_ENDPOINT, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${key}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ from, to: [to], subject, html, text }),
    });

    if (!response.ok) {
      const detail = await response.json().catch(() => null);
      console.error('resend error', response.status, detail?.message);
      return res.status(502).json({ error: 'mail_error' });
    }

    // Segnata solo dopo l'invio riuscito: un errore può essere ritentato.
    sent.set(reservation.id, Date.now());

    // Conferma al cliente, se ha lasciato un indirizzo. Se questa mail non
    // parte, il titolare è già avvisato: la prenotazione resta valida.
    let customer = reservation.email ? 'failed' : 'skipped';
    if (reservation.email) {
      const mail = customerMail(reservation, from);
      try {
        const reply = await fetch(RESEND_ENDPOINT, {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${key}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            from,
            to: [reservation.email],
            reply_to: to,
            subject: mail.subject,
            html: mail.html,
            text: mail.text,
          }),
        });
        if (reply.ok) {
          customer = 'sent';
        } else {
          const detail = await reply.json().catch(() => null);
          console.error('resend customer error', reply.status, detail?.message);
        }
      } catch (error) {
        console.error('resend customer unreachable', error);
      }
    }

    return res.status(200).json({ ok: true, customer });
  } catch (error) {
    console.error('resend unreachable', error);
    return res.status(502).json({ error: 'mail_unreachable' });
  }
}
