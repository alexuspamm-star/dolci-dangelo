export type Location = 'bancone' | 'freezer' | 'vetrina';

export interface Product {
  id: string;
  name: string;
  location: Location;
  price: number;
  unit: string;
  description: string;
  ingredients: string[];
  /** Copertina del prodotto (prima foto della galleria). */
  image: string;
  /** Galleria: la prima foto è la copertina. */
  images?: string[];
  tag?: string;
}

/** Tipo di impacchettamento scelto per un panettone. */
export interface Packaging {
  id: string;
  name: string;
  note: string;
  /** Supplemento per pezzo, in euro. */
  price: number;
}

export interface CartLine {
  /** Prodotto + confezione: due confezioni diverse sono due righe distinte. */
  id: string;
  productId: string;
  qty: number;
  packagingId?: string;
}

export interface ReservationItem {
  productId: string;
  name: string;
  qty: number;
  price: number;
  packaging?: string;
}

/** Ritiro in pasticceria o consegna a casa. */
export type Fulfillment = 'pickup' | 'delivery';

export interface Reservation {
  id: string;
  code: string;
  name: string;
  phone: string;
  /** Email del cliente, se l'ha lasciata. */
  email: string;
  date: string;
  /** Ora dell'appuntamento. Vuota per il ritiro: si passa in giornata. */
  time: string;
  items: ReservationItem[];
  notes: string;
  /** Come riceve l'ordine il cliente. */
  fulfillment: Fulfillment;
  /** Indirizzo di consegna, vuoto per il ritiro. */
  address: string;
  /** Costo della spedizione, già dentro `total`. 0 per il ritiro. */
  deliveryFee: number;
  total: number;
  createdAt: string;
  collected: boolean;
}

export interface HoursWindow {
  from: string;
  to: string;
}

export interface DayHours {
  closed: boolean;
  windows: HoursWindow[];
}

export type WeekHours = Record<string, DayHours>;

export interface Closure {
  id: string;
  label: string;
  from: string;
  to: string;
}

export interface Review {
  id: string;
  author: string;
  rating: number;
  text: string;
  date: string;
}

export interface Contacts {
  phone: string;
  address: string;
  instagram: string;
}

export interface Account {
  displayName: string;
  avatar: string | null;
}

/** Offerte del negozio che il titolare accende dalla dashboard. */
export interface ShopOptions {
  /** Consegna a casa: accesa mostra al cliente anche la spedizione. */
  homeDelivery: boolean;
  /** Costo della spedizione, in euro. */
  deliveryFee: number;
}

export interface ShopState {
  /** Offerte attive: spente di default, si accendono con un click. */
  options: ShopOptions;
  /** Testi cambiati dalla dashboard: solo le chiavi diverse dal default. */
  texts: Record<string, string>;
  products: Product[];
  /** Tipi di impacchettamento disponibili nella scheda del panettone. */
  packaging: Packaging[];
  /** I panettoni della vetrina sono già stati uniti al catalogo salvato. */
  panettoniSeeded: boolean;
  cart: CartLine[];
  reservations: Reservation[];
  hours: WeekHours;
  closures: Closure[];
  reviews: Review[];
  contacts: Contacts;
  account: Account;
  loggedIn: boolean;
}
