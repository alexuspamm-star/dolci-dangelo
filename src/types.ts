export type Location = 'bancone' | 'freezer' | 'vetrina';

/** Ritiro in pasticceria o consegna a domicilio. */
export type Fulfillment = 'pickup' | 'delivery';

/** Pagamento in pasticceria/alla consegna oppure online con Stripe. */
export type PaymentMethod = 'store' | 'online';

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

export interface Reservation {
  id: string;
  code: string;
  name: string;
  phone: string;
  date: string;
  time: string;
  items: ReservationItem[];
  fulfillment: Fulfillment;
  address: string;
  notes: string;
  deliveryFee: number;
  total: number;
  payment: PaymentMethod;
  paid: boolean;
  paymentRef?: string;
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
  username: string;
  password: string;
  avatar: string | null;
}

export interface ShopState {
  products: Product[];
  /** Tipi di impacchettamento disponibili nella scheda del panettone. */
  packaging: Packaging[];
  /** Come ricevere l'ordine: scelta fatta nel carrello. */
  fulfillment: Fulfillment;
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
