import type { Fulfillment, PaymentMethod } from './types';

/**
 * Pagamento online con Stripe Checkout.
 *
 * Il browser non vede mai la chiave segreta: manda l'ordine a `/api/checkout`
 * (la function in `api/checkout.js`, pronta per Vercel) che crea la sessione
 * Stripe e restituisce l'URL a cui reindirizzare. Al ritorno il checkout
 * ritrova l'ordine in sospeso in sessionStorage e chiude la prenotazione.
 */

export type PendingOrder = {
  name: string;
  phone: string;
  date: string;
  time: string;
  fulfillment: Fulfillment;
  address: string;
  notes: string;
  payment: PaymentMethod;
};

export type CheckoutLine = {
  name: string;
  qty: number;
  price: number;
  /** Confezione scelta nella scheda del panettone. */
  packaging?: string;
};

export type OnlinePaymentResult = { ok: true } | { ok: false; error: 'not-configured' | 'failed' };

const PENDING_KEY = 'dolci-dangelo:pending-order';

export const PAYMENT_RETURN_PARAM = 'pagato';
export const PAYMENT_CANCEL_PARAM = 'annullato';

export const savePendingOrder = (order: PendingOrder) => {
  try {
    sessionStorage.setItem(PENDING_KEY, JSON.stringify(order));
  } catch {
    // senza sessionStorage il ritorno dal pagamento riparte dal checkout:
    // meglio non bloccare chi sta pagando
  }
};

export const readPendingOrder = (): PendingOrder | null => {
  try {
    const raw = sessionStorage.getItem(PENDING_KEY);
    return raw ? (JSON.parse(raw) as PendingOrder) : null;
  } catch {
    return null;
  }
};

export const clearPendingOrder = () => {
  try {
    sessionStorage.removeItem(PENDING_KEY);
  } catch {
    // niente da fare
  }
};

export async function startOnlinePayment(input: {
  lines: CheckoutLine[];
  fulfillment: Fulfillment;
  /** Panettoni nell'ordine: il server ricalcola la consegna con questa regola. */
  panettoni: number;
  deliveryFee: number;
  customer: { name: string; phone: string; date: string; time: string; address: string };
  order: PendingOrder;
}): Promise<OnlinePaymentResult> {
  savePendingOrder(input.order);
  try {
    const response = await fetch('/api/checkout', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        items: input.lines,
        fulfillment: input.fulfillment,
        panettoni: input.panettoni,
        deliveryFee: input.deliveryFee,
        customer: input.customer,
      }),
    });

    // 503: nessuna chiave Stripe sul server · 404: endpoint assente (vite dev)
    if (response.status === 503 || response.status === 404) {
      clearPendingOrder();
      return { ok: false, error: 'not-configured' };
    }
    if (!response.ok) {
      clearPendingOrder();
      return { ok: false, error: 'failed' };
    }

    const data = (await response.json()) as { url?: string };
    if (!data.url) {
      clearPendingOrder();
      return { ok: false, error: 'failed' };
    }

    window.location.assign(data.url);
    return { ok: true };
  } catch {
    clearPendingOrder();
    return { ok: false, error: 'failed' };
  }
}
