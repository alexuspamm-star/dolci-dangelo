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
  Fulfillment,
  Packaging,
  PaymentMethod,
  Product,
  Reservation,
  Review,
  ShopState,
} from '../types';
import { seedProducts } from '../data/products';
import { cartLineId, priceWithPackaging, seedPackaging } from '../data/packaging';
import { deliveryFeeFor, panettoniIn } from '../data/delivery';
import { todayISO } from '../utils';
import { defaultHours } from '../components/Reviews';

const STORAGE_KEY = 'dolci-dangelo:v4';

export const STORAGE_FULL_MESSAGE =
  'Lo spazio del browser è pieno: il dolce non è stato salvato. Elimina qualche dolce con le foto più pesanti e riprova.';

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
  packaging: seedPackaging,
  fulfillment: 'pickup',
  panettoniSeeded: true,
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
    const stored = Array.isArray(parsed.products) ? parsed.products : seedProducts;
    // I panettoni di Natale arrivano dai seed: chi aveva già un catalogo
    // salvato li riceve una volta sola, così restano eliminabili dalla dashboard.
    const panettoni = parsed.panettoniSeeded
      ? []
      : seedProducts.filter(
          (product) =>
            product.location === 'vetrina' && !stored.some((item) => item.id === product.id),
        );
    // Le confezioni salvate prima dei supplementi non hanno price: prendono
    // il prezzo del seed o 0.
    const packaging: Packaging[] = (
      Array.isArray(parsed.packaging) && parsed.packaging.length
        ? parsed.packaging
        : seedPackaging
    ).map((pack: Packaging) => ({
      ...pack,
      price:
        Number.isFinite(pack.price) && pack.price >= 0
          ? Math.round(pack.price * 100) / 100
          : (seedPackaging.find((seed) => seed.id === pack.id)?.price ?? 0),
    }));
    // Righe salvate prima delle confezioni (o senza id): prendono la prima
    // confezione disponibile e un id che tiene separati i pacchi diversi.
    const vetrina = new Set(
      [...panettoni, ...stored]
        .filter((product) => product.location === 'vetrina')
        .map((product) => product.id),
    );
    const cart = Array.isArray(parsed.cart)
      ? parsed.cart.map((line: CartLine) => {
          const packagingId = vetrina.has(line.productId)
            ? line.packagingId && packaging.some((pack) => pack.id === line.packagingId)
              ? line.packagingId
              : packaging[0].id
            : undefined;
          return { ...line, packagingId, id: cartLineId(line.productId, packagingId) };
        })
      : [];
    return {
      ...initialState,
      ...parsed,
      products: [...panettoni, ...stored],
      packaging,
      cart,
      panettoniSeeded: true,
      fulfillment: parsed.fulfillment === 'delivery' ? 'delivery' : 'pickup',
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
  /** Pezzi della vetrina (i panettoni): contano per la consegna gratuita. */
  panettoneCount: number;
  deliveryFee: number;
  orderTotal: number;
  fulfillment: Fulfillment;
  setFulfillment: (fulfillment: Fulfillment) => void;
  cartOpen: boolean;
  setCartOpen: (open: boolean) => void;
  productById: (id: string) => Product | undefined;
  addProduct: (input: Omit<Product, 'id'>) => Product | null;
  updateProduct: (product: Product) => boolean;
  deleteProduct: (id: string) => void;
  addPackaging: (name: string, note: string, price: number) => Packaging | null;
  updatePackaging: (packaging: Packaging) => void;
  removePackaging: (id: string) => void;
  addToCart: (productId: string, qty: number, packagingId?: string) => void;
  setQty: (lineId: string, qty: number) => void;
  removeFromCart: (lineId: string) => void;
  clearCart: () => void;
  createReservation: (input: {
    name: string;
    phone: string;
    date: string;
    time: string;
    fulfillment: Fulfillment;
    address?: string;
    notes?: string;
    payment: PaymentMethod;
    paid?: boolean;
    paymentRef?: string;
  }) => Reservation | null;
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

  const addPackaging = useCallback(
    (name: string, note: string, price: number) => {
      const label = name.trim();
      if (!label) return null;
      const base = slugify(label) || 'confezione';
      let id = base;
      let suffix = 2;
      while (state.packaging.some((pack) => pack.id === id)) {
        id = `${base}-${suffix}`;
        suffix += 1;
      }
      const pack: Packaging = {
        id,
        name: label,
        note: note.trim(),
        price: Number.isFinite(price) ? Math.max(0, Math.round(price * 100) / 100) : 0,
      };
      const next: ShopState = { ...state, packaging: [...state.packaging, pack] };
      if (!persist(next)) return null;
      setState(next);
      return pack;
    },
    [persist, state],
  );

  const updatePackaging = useCallback(
    (packaging: Packaging) => {
      const name = packaging.name.trim();
      if (!name) return;
      setState((prev) => ({
        ...prev,
        packaging: prev.packaging.map((pack) =>
          pack.id === packaging.id
            ? {
                ...pack,
                name,
                note: packaging.note.trim(),
                price: Math.max(0, Math.round((packaging.price || 0) * 100) / 100),
              }
            : pack,
        ),
      }));
    },
    [],
  );

  const removePackaging = useCallback((id: string) => {
    setState((prev) => {
      if (prev.packaging.length <= 1) return prev;
      const packaging = prev.packaging.filter((pack) => pack.id !== id);
      const fallback = packaging[0].id;
      // Le righe della confezione eliminata passano alla prima rimasta; se
      // esisteva già una riga per quella confezione, le quantità si sommano.
      const cart = prev.cart
        .map((line) =>
          line.packagingId === id
            ? { ...line, packagingId: fallback, id: cartLineId(line.productId, fallback) }
            : line,
        )
        .reduce<CartLine[]>((lines, line) => {
          const index = lines.findIndex((item) => item.id === line.id);
          if (index < 0) lines.push(line);
          else lines[index] = { ...lines[index], qty: lines[index].qty + line.qty };
          return lines;
        }, []);
      return { ...prev, packaging, cart };
    });
  }, []);

  const addToCart = useCallback((productId: string, qty: number, packagingId?: string) => {
    setState((prev) => {
      const product = prev.products.find((item) => item.id === productId);
      // La confezione riguarda solo i panettoni della vetrina.
      const pack =
        product?.location === 'vetrina' ? (packagingId ?? prev.packaging[0]?.id) : undefined;
      const id = cartLineId(productId, pack);
      const existing = prev.cart.find((line) => line.id === id);
      const cart = existing
        ? prev.cart.map((line) => (line.id === id ? { ...line, qty: line.qty + qty } : line))
        : [...prev.cart, { id, productId, qty, packagingId: pack }];
      return { ...prev, cart };
    });
  }, []);

  const setQty = useCallback((lineId: string, qty: number) => {
    setState((prev) => ({
      ...prev,
      cart:
        qty <= 0
          ? prev.cart.filter((line) => line.id !== lineId)
          : prev.cart.map((line) => (line.id === lineId ? { ...line, qty } : line)),
    }));
  }, []);

  const removeFromCart = useCallback((lineId: string) => {
    setState((prev) => ({ ...prev, cart: prev.cart.filter((l) => l.id !== lineId) }));
  }, []);

  const clearCart = useCallback(() => setState((prev) => ({ ...prev, cart: [] })), []);

  const cartLines = useMemo(
    () =>
      state.cart.flatMap((line: CartLine) => {
        const product = state.products.find((item) => item.id === line.productId);
        return product
          ? [
              {
                id: line.id,
                product,
                qty: line.qty,
                packagingId: line.packagingId,
                unitPrice: priceWithPackaging(
                  product.price,
                  state.packaging,
                  line.packagingId,
                ),
              },
            ]
          : [];
      }),
    [state.cart, state.products, state.packaging],
  );

  const createReservation = useCallback(
    (input: {
      name: string;
      phone: string;
      date: string;
      time: string;
      fulfillment: Fulfillment;
      address?: string;
      notes?: string;
      payment: PaymentMethod;
      paid?: boolean;
      paymentRef?: string;
    }) => {
      if (cartLines.length === 0) return null;
      const items = cartLines.map(({ product, qty, packagingId, unitPrice }) => ({
        productId: product.id,
        name: product.name,
        qty,
        price: unitPrice,
        packaging:
          product.location === 'vetrina'
            ? state.packaging.find((pack) => pack.id === packagingId)?.name
            : undefined,
      }));
      const subtotal = items.reduce((sum, item) => sum + item.price * item.qty, 0);
      const deliveryFee = deliveryFeeFor(cartLines, input.fulfillment);
      const reservation: Reservation = {
        id: makeId(),
        code: makeCode(),
        name: input.name.trim(),
        phone: input.phone.trim(),
        date: input.date,
        time: input.time,
        items,
        fulfillment: input.fulfillment,
        address: input.address?.trim() ?? '',
        notes: input.notes?.trim() ?? '',
        deliveryFee,
        total: subtotal + deliveryFee,
        payment: input.payment,
        paid: input.paid ?? false,
        paymentRef: input.paymentRef,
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
    [cartLines, state.packaging],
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

  const cartCount = cartLines.reduce((sum, line) => sum + line.qty, 0);
  const cartTotal = cartLines.reduce((sum, line) => sum + line.qty * line.unitPrice, 0);
  const panettoneCount = panettoniIn(cartLines);
  const deliveryFee = deliveryFeeFor(cartLines, state.fulfillment);
  const orderTotal = cartTotal + deliveryFee;

  const setFulfillment = useCallback((fulfillment: Fulfillment) => {
    setState((prev) => ({ ...prev, fulfillment }));
  }, []);

  const value: ShopContextValue = {
    state,
    products: state.products,
    storageError,
    cartCount,
    cartTotal,
    panettoneCount,
    deliveryFee,
    orderTotal,
    fulfillment: state.fulfillment,
    setFulfillment,
    cartOpen,
    setCartOpen,
    productById,
    addProduct,
    updateProduct,
    deleteProduct,
    addPackaging,
    updatePackaging,
    removePackaging,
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
    return product
      ? [
          {
            id: line.id,
            product,
            qty: line.qty,
            packagingId: line.packagingId,
            unitPrice: priceWithPackaging(product.price, state.packaging, line.packagingId),
          },
        ]
      : [];
  });
}

export const shopDefaults = { defaultHours, defaultAccount, todayISO };
