import type { Packaging } from '../types';

/** Nome della confezione scelta, vuoto se non esiste più. */
export const packagingName = (packaging: Packaging[], id?: string) =>
  packaging.find((pack) => pack.id === id)?.name ?? '';

/** Supplemento della confezione scelta, 0 se non esiste più. */
export const packagingPrice = (packaging: Packaging[], id?: string) =>
  packaging.find((pack) => pack.id === id)?.price ?? 0;

/** Prezzo unitario effettivo: listino più confezione. */
export const priceWithPackaging = (price: number, packaging: Packaging[], id?: string) =>
  price + packagingPrice(packaging, id);

/** Riga di carrello: lo stesso dolce con due confezioni diverse resta separato. */
export const cartLineId = (productId: string, packagingId?: string) =>
  packagingId ? `${productId}::${packagingId}` : productId;

/** Confezioni proposte nella scheda del panettone. Si modificano dalla dashboard. */
export const seedPackaging: Packaging[] = [
  {
    id: 'scatola-regalo',
    name: 'Scatola regalo',
    note: 'Scatola rigida con nastro e biglietto',
    price: 4,
  },
  {
    id: 'sacchetto-regalo',
    name: 'Sacchetto regalo',
    note: 'Sacchetto di carta con manico',
    price: 2,
  },
  {
    id: 'senza-confezione',
    name: 'Senza confezione',
    note: 'Il panettone così com’è, per la tavola',
    price: 0,
  },
];
