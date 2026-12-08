/**
 * POST /api/checkout — crea una sessione Stripe Checkout e restituisce l'URL.
 *
 * Funziona su Vercel senza dipendenze: usa la REST API di Stripe.
 * Variabili d'ambiente da impostare su Vercel:
 *   STRIPE_SECRET_KEY  chiave segreta (sk_live_… / sk_test_…)
 *   APP_ORIGIN         es. https://dolcidangelo.it (per success_url e cancel_url)
 *
 * Nota per la produzione: qui l'importo arriva dal browser. Va bene per questa
 * demo, ma prima di incassare davvero conviene rileggere i prezzi dal catalogo
 * lato server, e verificare la sessione (`GET /v1/checkout/sessions/:id`) prima
 * di considerare l'ordine pagato.
 */

const STRIPE_SESSIONS = 'https://api.stripe.com/v1/checkout/sessions';

// Devono restare allineati a src/data/delivery.ts
const DELIVERY_FEE = 4.9;
const FREE_FROM_ITEMS = 3;

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ error: 'method_not_allowed' });
  }

  const key = process.env.STRIPE_SECRET_KEY;
  if (!key) return res.status(503).json({ error: 'stripe_not_configured' });

  let body = req.body;
  if (typeof body === 'string') {
    try {
      body = JSON.parse(body);
    } catch {
      return res.status(400).json({ error: 'invalid_json' });
    }
  }
  if (!body || typeof body !== 'object') {
    return res.status(400).json({ error: 'invalid_body' });
  }

  const items = (Array.isArray(body.items) ? body.items : [])
    .map((item) => {
      const name = String(item?.name ?? '').trim().slice(0, 120);
      const packaging = String(item?.packaging ?? '').trim().slice(0, 60);
      return {
        name: packaging ? `${name} · ${packaging}` : name,
        qty: Math.min(20, Math.max(1, Math.trunc(Number(item?.qty) || 0))),
        price: Math.round((Number(item?.price) || 0) * 100),
      };
    })
    .filter((item) => item.name && item.qty > 0 && item.price > 0);

  if (items.length === 0) return res.status(400).json({ error: 'empty_cart' });

  const panettoni = Math.max(0, Math.trunc(Number(body.panettoni) || 0));
  const delivery = body.fulfillment === 'delivery';
  const fee = delivery && panettoni < FREE_FROM_ITEMS ? Math.round(DELIVERY_FEE * 100) : 0;

  const origin = process.env.APP_ORIGIN || req.headers.origin;
  if (!origin || !/^https?:\/\/[^/]+$/.test(origin)) {
    return res.status(400).json({ error: 'bad_origin' });
  }

  const params = new URLSearchParams();
  params.set('mode', 'payment');
  params.set('success_url', `${origin}/#/checkout?pagato=1&sessione={CHECKOUT_SESSION_ID}`);
  params.set('cancel_url', `${origin}/#/checkout?annullato=1`);
  params.set('payment_method_types[0]', 'card');
  params.set('locale', 'it');

  items.forEach((item, index) => {
    params.set(`line_items[${index}][quantity]`, String(item.qty));
    params.set(`line_items[${index}][price_data][currency]`, 'eur');
    params.set(`line_items[${index}][price_data][unit_amount]`, String(item.price));
    params.set(`line_items[${index}][price_data][product_data][name]`, item.name);
  });

  if (fee > 0) {
    const index = items.length;
    params.set(`line_items[${index}][quantity]`, '1');
    params.set(`line_items[${index}][price_data][currency]`, 'eur');
    params.set(`line_items[${index}][price_data][unit_amount]`, String(fee));
    params.set(`line_items[${index}][price_data][product_data][name]`, 'Consegna a domicilio');
  }

  const customer = body.customer && typeof body.customer === 'object' ? body.customer : {};
  const metadata = {
    ritiro: delivery ? 'consegna' : 'pasticceria',
    cliente: customer.name,
    telefono: customer.phone,
    quando: customer.date && customer.time ? `${customer.date} ${customer.time}` : '',
    indirizzo: customer.address,
  };

  for (const [name, value] of Object.entries(metadata)) {
    if (!value) continue;
    params.set(`metadata[${name}]`, String(value).slice(0, 480));
  }

  try {
    const response = await fetch(STRIPE_SESSIONS, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${key}`,
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: params.toString(),
    });
    const session = await response.json();

    if (!response.ok) {
      console.error('stripe checkout error', response.status, session?.error?.message);
      return res.status(502).json({ error: 'stripe_error' });
    }

    return res.status(200).json({ url: session.url, id: session.id });
  } catch (error) {
    console.error('stripe checkout unreachable', error);
    return res.status(502).json({ error: 'stripe_unreachable' });
  }
}
