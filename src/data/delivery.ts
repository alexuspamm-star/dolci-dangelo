import type { Fulfillment, Location } from '../types';

/** Consegna a domicilio: zona, costo e regola della gratuità. */
export const DELIVERY = {
  fee: 4.9,
  /** Da questo numero di panettoni la consegna è gratuita. */
  freeFromItems: 3,
  zone: 'Sulmona e dintorni',
};

/** Riga d'ordine: basta il prodotto per sapere se è un panettone. */
type Line = { qty: number; product: { location: Location } };

/** Quanti panettoni (pezzi della vetrina) ci sono nell'ordine. */
export const panettoniIn = (lines: Line[]) =>
  lines.reduce((sum, line) => sum + (line.product.location === 'vetrina' ? line.qty : 0), 0);

/** Costo di consegna: 0 per il ritiro e da 3 panettoni in su. */
export const deliveryFeeFor = (lines: Line[], fulfillment: Fulfillment) =>
  fulfillment === 'delivery' && panettoniIn(lines) < DELIVERY.freeFromItems ? DELIVERY.fee : 0;
