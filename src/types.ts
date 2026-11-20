export type Location = 'bancone' | 'freezer';

export interface Product {
  id: string;
  name: string;
  location: Location;
  price: number;
  unit: string;
  description: string;
  ingredients: string[];
  image: string;
  tag?: string;
}

export interface CartLine {
  productId: string;
  qty: number;
}

export interface ReservationItem {
  productId: string;
  name: string;
  qty: number;
  price: number;
}

export interface Reservation {
  id: string;
  code: string;
  name: string;
  phone: string;
  date: string;
  time: string;
  items: ReservationItem[];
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
  username: string;
  password: string;
  avatar: string | null;
}

export interface ShopState {
  products: Product[];
  cart: CartLine[];
  reservations: Reservation[];
  hours: WeekHours;
  closures: Closure[];
  reviews: Review[];
  contacts: Contacts;
  account: Account;
  loggedIn: boolean;
}
