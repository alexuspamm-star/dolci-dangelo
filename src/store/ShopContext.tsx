import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import type {
  Account,
  CartLine,
  Closure,
  Contacts,
  DayHours,
  Product,
  Reservation,
  Review,
  ShopState,
  WeekHours,
} from '../types';
import { seedProducts } from '../data/products';
import { todayISO } from '../utils';

const STORAGE_KEY = 'dolci-dangelo:v3';

export const STORAGE_FULL_MESSAGE =
  'Lo spazio del browser è pieno: il dolce non è stato salvato. Elimina qualche dolce con le foto più pesanti e riprova.';

const defaultHours: WeekHours = {
  '0': { closed: true, windows: [{ from: '08:00', to: '13:00' }] },
  '1': { closed: false, windows: [{ from: '07:30', to: '13:30' }, { from: '16:00', to: '20:00' }] },
  '2': { closed: false, windows: [{ from: '07:30', to: '13:30' }, { from: '16:00', to: '20:00' }] },
  '3': { closed: false, windows: [{ from: '07:30', to: '13:30' }, { from: '16:00', to: '20:00' }] },
  '4': { closed: false, windows: [{ from: '07:30', to: '13:30' }, { from: '16:00', to: '20:00' }] },
  '5': { closed: false, windows: [{ from: '07:30', to: '13:30' }, { from: '16:00', to: '20:00' }] },
  '6': { closed: false, windows: [{ from: '07:30', to: '13:30' }, { from: '16:00', to: '20:00' }] },
};

const defaultAccount: Account = {
  displayName: 'Angelo',
  username: 'titolare',
  password: 'DolciAngelo2026!',
  avatar: null,
};

const seedReviews: Review[] = [
  {
    id: 'seed-1',
    author: 'Marta C.',
    rating: 5,
    text: 'I cannoli sono i più buoni che abbia mangiato fuori dalla Sicilia. Ho prenotato dal sito e ritirato tutto in cinque minuti.',
    date: '2026-10-28',
  },
  {
    id: 'seed-2',
    author: 'Giuseppe R.',
    rating: 5,
    text: 'Torta Chantilly ai frutti di bosco per il compleanno di mia figlia: buonissima e pronta all\u2019ora concordata.',
    date: '2026-10-11',
  },
  {
    id: 'seed-3',
    author: 'Elena P.',
    rating: 4,
    text: 'Gentilezza e materie prime di qualità. La sfogliatella tiepida vale il viaggio.',
    date: '2026-09-19',
  },
];

const initialState: ShopState = {
  products: seedProducts,
  cart: [],
  reservations: [],
  hours: defaultHours,
  closures: [],
  reviews: seedReviews,
  contacts: {
    phone: '0864 567256',
    address: 'V.le della Repubblica 9/A, Sulmona (AQ)',
    instagram: 'dolcidangelo',
  },
  account: defaultAccount,
  loggedIn: false,
};

const loadState = (): ShopState => {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return initialState;
    const parsed = JSON.parse(raw) as Partial<ShopState>;
    // An empty array is a real state (catalogue cleared on purpose): only a
    // missing list falls back to the seeds.
    const products = Array.isArray(parsed.products) ? parsed.products : seedProducts;
    return {
      ...initialState,
      ...parsed,
      products,
      hours: { ...defaultHours, ...(parsed.hours ?? {}) },
      contacts: { ...initialState.contacts, ...(parsed.contacts ?? {}) },
      account: { ...defaultAccount, ...(parsed.account ?? {}) },
    };
  } catch {
    return initialState;
  }
};

const makeId = () =>
  typeof crypto !== 'undefined' && 'randomUUID' in crypto
    ? crypto.randomUUID()
    : `id-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

const makeCode = () => {
  const letters = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
  const l = () => letters[Math.floor(Math.random() * letters.length)];
  return `DA-${l()}${l()}${Math.floor(100 + Math.random() * 900)}`;
};

const slugify = (value: string) =>
  value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');

interface ShopContextValue {
  state: ShopState;
  products: Product[];
  storageError: string;
  cartCount: number;
  cartTotal: number;
  cartOpen: boolean;
  setCartOpen: (open: boolean) => void;
  productById: (id: string) => Product | undefined;
  addProduct: (input: Omit<Product, 'id'>) => Product | null;
  updateProduct: (product: Product) => boolean;
  deleteProduct: (id: string) => void;
  addToCart: (productId: string, qty: number) => void;
  setQty: (productId: string, qty: number) => void;
  removeFromCart: (productId: string) => void;
  clearCart: () => void;
  createReservation: (input: { name: string; phone: string; date: string; time: string }) => Reservation | null;
  toggleCollected: (id: string) => void;
  deleteReservation: (id: string) => void;
  updateDay: (weekday: string, day: DayHours) => void;
  addClosure: (closure: Omit<Closure, 'id'>) => void;
  removeClosure: (id: string) => void;
  addReview: (review: Omit<Review, 'id'>) => void;
  deleteReview: (id: string) => void;
  saveContacts: (contacts: Contacts) => void;
  saveAccount: (account: Account) => void;
  login: (username: string, password: string) => boolean;
  logout: () => void;
}

const ShopContext = createContext<ShopContextValue | null>(null);

export function ShopProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<ShopState>(loadState);
  const [cartOpen, setCartOpen] = useState(false);
  const [storageError, setStorageError] = useState('');

  // Payload already on disk: the effect below skips it, so a change written
  // ahead of time (a product with its photos) is never written twice.
  const saved = useRef('');

  const persist = useCallback((next: ShopState) => {
    const payload = JSON.stringify(next);
    if (payload === saved.current) return true;
    try {
      localStorage.setItem(STORAGE_KEY, payload);
      saved.current = payload;
      setStorageError('');
      return true;
    } catch {
      // Storage may be unavailable or full (private mode, many photos): the app
      // keeps working in memory but the owner has to know nothing is saved.
      setStorageError(STORAGE_FULL_MESSAGE);
      return false;
    }
  }, []);

  useEffect(() => {
    persist(state);
  }, [persist, state]);

  const productById = useCallback(
    (id: string) => state.products.find((product) => product.id === id),
    [state.products],
  );

  const addProduct = useCallback(
    (input: Omit<Product, 'id'>) => {
      const base = slugify(input.name) || 'dolce';
      let id = base;
      let suffix = 2;
      while (state.products.some((product) => product.id === id)) {
        id = `${base}-${suffix}`;
        suffix += 1;
      }
      const product: Product = { ...input, id };
      const next: ShopState = { ...state, products: [product, ...state.products] };
      if (!persist(next)) return null;
      setState(next);
      return product;
    },
    [persist, state],
  );

  const updateProduct = useCallback(
    (product: Product) => {
      const next: ShopState = {
        ...state,
        products: state.products.map((item) => (item.id === product.id ? product : item)),
      };
      if (!persist(next)) return false;
      setState(next);
      return true;
    },
    [persist, state],
  );

  const deleteProduct = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      products: prev.products.filter((product) => product.id !== id),
      cart: prev.cart.filter((line) => line.productId !== id),
    }));
  }, []);

  const addToCart = useCallback((productId: string, qty: number) => {
    setState((prev) => {
      const existing = prev.cart.find((line) => line.productId === productId);
      const cart = existing
        ? prev.cart.map((line) =>
            line.productId === productId ? { ...line, qty: line.qty + qty } : line,
          )
        : [...prev.cart, { productId, qty }];
      return { ...prev, cart };
    });
  }, []);

  const setQty = useCallback((productId: string, qty: number) => {
    setState((prev) => ({
      ...prev,
      cart:
        qty <= 0
          ? prev.cart.filter((line) => line.productId !== productId)
          : prev.cart.map((line) => (line.productId === productId ? { ...line, qty } : line)),
    }));
  }, []);

  const removeFromCart = useCallback((productId: string) => {
    setState((prev) => ({ ...prev, cart: prev.cart.filter((l) => l.productId !== productId) }));
  }, []);

  const clearCart = useCallback(() => setState((prev) => ({ ...prev, cart: [] })), []);

  const createReservation = useCallback(
    (input: { name: string; phone: string; date: string; time: string }) => {
      if (state.cart.length === 0) return null;
      const items = state.cart.flatMap((line) => {
        const product = state.products.find((item) => item.id === line.productId);
        return product
          ? [{ productId: product.id, name: product.name, qty: line.qty, price: product.price }]
          : [];
      });
      const reservation: Reservation = {
        id: makeId(),
        code: makeCode(),
        name: input.name.trim(),
        phone: input.phone.trim(),
        date: input.date,
        time: input.time,
        items,
        total: items.reduce((sum, item) => sum + item.price * item.qty, 0),
        createdAt: new Date().toISOString(),
        collected: false,
      };
      setState((prev) => ({
        ...prev,
        reservations: [reservation, ...prev.reservations],
        cart: [],
      }));
      return reservation;
    },
    [state.cart, state.products],
  );

  const toggleCollected = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      reservations: prev.reservations.map((r) =>
        r.id === id ? { ...r, collected: !r.collected } : r,
      ),
    }));
  }, []);

  const deleteReservation = useCallback((id: string) => {
    setState((prev) => ({ ...prev, reservations: prev.reservations.filter((r) => r.id !== id) }));
  }, []);

  const updateDay = useCallback((weekday: string, day: DayHours) => {
    setState((prev) => ({ ...prev, hours: { ...prev.hours, [weekday]: day } }));
  }, []);

  const addClosure = useCallback((closure: Omit<Closure, 'id'>) => {
    setState((prev) => ({
      ...prev,
      closures: [...prev.closures, { ...closure, id: makeId() }].sort((a, b) =>
        a.from.localeCompare(b.from),
      ),
    }));
  }, []);

  const removeClosure = useCallback((id: string) => {
    setState((prev) => ({ ...prev, closures: prev.closures.filter((c) => c.id !== id) }));
  }, []);

  const addReview = useCallback((review: Omit<Review, 'id'>) => {
    setState((prev) => ({
      ...prev,
      reviews: [{ ...review, id: makeId() }, ...prev.reviews],
    }));
  }, []);

  const deleteReview = useCallback((id: string) => {
    setState((prev) => ({ ...prev, reviews: prev.reviews.filter((r) => r.id !== id) }));
  }, []);

  const saveContacts = useCallback((contacts: Contacts) => {
    setState((prev) => ({ ...prev, contacts }));
  }, []);

  const saveAccount = useCallback((account: Account) => {
    setState((prev) => ({ ...prev, account }));
  }, []);

  const login = useCallback(
    (username: string, password: string) => {
      const ok =
        username.trim().toLowerCase() === state.account.username.toLowerCase() &&
        password === state.account.password;
      if (ok) setState((prev) => ({ ...prev, loggedIn: true }));
      return ok;
    },
    [state.account.username, state.account.password],
  );

  const logout = useCallback(() => setState((prev) => ({ ...prev, loggedIn: false })), []);

  const cartLines = useMemo(
    () =>
      state.cart.flatMap((line: CartLine) => {
        const product = state.products.find((item) => item.id === line.productId);
        return product ? [{ product, qty: line.qty }] : [];
      }),
    [state.cart, state.products],
  );

  const cartCount = cartLines.reduce((sum, line) => sum + line.qty, 0);
  const cartTotal = cartLines.reduce((sum, line) => sum + line.qty * line.product.price, 0);

  const value: ShopContextValue = {
    state,
    products: state.products,
    storageError,
    cartCount,
    cartTotal,
    cartOpen,
    setCartOpen,
    productById,
    addProduct,
    updateProduct,
    deleteProduct,
    addToCart,
    setQty,
    removeFromCart,
    clearCart,
    createReservation,
    toggleCollected,
    deleteReservation,
    updateDay,
    addClosure,
    removeClosure,
    addReview,
    deleteReview,
    saveContacts,
    saveAccount,
    login,
    logout,
  };

  return <ShopContext.Provider value={value}>{children}</ShopContext.Provider>;
}

export function useShop() {
  const ctx = useContext(ShopContext);
  if (!ctx) throw new Error('useShop must be used inside ShopProvider');
  return ctx;
}

/** Used by the checkout to show what is about to be booked. */
export function useCartLines() {
  const { state } = useShop();
  return state.cart.flatMap((line) => {
    const product = state.products.find((item) => item.id === line.productId);
    return product ? [{ product, qty: line.qty }] : [];
  });
}

export const shopDefaults = { defaultHours, defaultAccount, todayISO };
