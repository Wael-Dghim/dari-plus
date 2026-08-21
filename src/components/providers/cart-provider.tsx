"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  useTransition,
  type ReactNode,
} from "react";
import type { Cart, Locale } from "@/lib/types";
import {
  addToCartAction,
  clearCartAction,
  removeFromCartAction,
  setQuantityAction,
} from "@/server/actions/cart";

interface CartContextValue {
  cart: Cart;
  /** True while any mutation is in flight. */
  pending: boolean;
  /** Rises on every successful add — drives the icon's acknowledgement. */
  pulse: number;
  open: boolean;
  openCart: () => void;
  closeCart: () => void;
  add: (variantId: string, quantity?: number) => Promise<boolean>;
  setQuantity: (variantId: string, quantity: number) => void;
  remove: (variantId: string) => void;
  clear: () => void;
}

const CartContext = createContext<CartContextValue | null>(null);

const EMPTY_CART: Cart = {
  lines: [],
  totals: {
    subtotal: 0,
    shipping: 0,
    total: 0,
    itemCount: 0,
    currency: "TND",
    freeShippingThreshold: 2_000_000,
  },
  removed: [],
};

export function CartProvider({
  initialCart,
  locale,
  children,
}: {
  initialCart: Cart;
  locale: Locale;
  children: ReactNode;
}) {
  const [cart, setCart] = useState<Cart>(initialCart ?? EMPTY_CART);
  const [open, setOpen] = useState(false);
  const [pulse, setPulse] = useState(0);
  const [pending, startTransition] = useTransition();

  // The server re-renders the layout after every mutation, so a fresh
  // `initialCart` is authoritative — adopt it unless we have a newer local one.
  const localVersion = useRef(0);
  useEffect(() => {
    if (localVersion.current === 0) setCart(initialCart ?? EMPTY_CART);
  }, [initialCart]);

  const openCart = useCallback(() => setOpen(true), []);
  const closeCart = useCallback(() => setOpen(false), []);

  const add = useCallback(
    async (variantId: string, quantity = 1) => {
      localVersion.current += 1;
      const result = await addToCartAction(variantId, quantity, locale);
      setCart(result.cart);

      if (result.ok) {
        setPulse((n) => n + 1);
        setOpen(true);
      }
      return result.ok;
    },
    [locale],
  );

  /**
   * Quantity changes are optimistic: the number moves the instant it is
   * clicked, then reconciles with whatever the server allows. Waiting a round
   * trip to redraw a stepper makes the whole interface feel slow.
   */
  const setQuantity = useCallback(
    (variantId: string, quantity: number) => {
      localVersion.current += 1;

      setCart((current) => {
        const lines = current.lines
          .map((line) =>
            line.variantId === variantId
              ? { ...line, quantity, lineTotal: line.unitPrice * quantity }
              : line,
          )
          .filter((line) => line.quantity > 0);

        const subtotal = lines.reduce((sum, l) => sum + l.lineTotal, 0);
        const shipping =
          subtotal === 0 || subtotal >= current.totals.freeShippingThreshold
            ? 0
            : 45_000;

        return {
          ...current,
          lines,
          totals: {
            ...current.totals,
            subtotal,
            shipping,
            total: subtotal + shipping,
            itemCount: lines.reduce((sum, l) => sum + l.quantity, 0),
          },
        };
      });

      startTransition(async () => {
        const result = await setQuantityAction(variantId, quantity, locale);
        setCart(result.cart);
      });
    },
    [locale],
  );

  const remove = useCallback(
    (variantId: string) => {
      localVersion.current += 1;
      setCart((current) => {
        const lines = current.lines.filter((l) => l.variantId !== variantId);
        const subtotal = lines.reduce((sum, l) => sum + l.lineTotal, 0);
        const shipping =
          subtotal === 0 || subtotal >= current.totals.freeShippingThreshold ? 0 : 45_000;
        return {
          ...current,
          lines,
          totals: {
            ...current.totals,
            subtotal,
            shipping,
            total: subtotal + shipping,
            itemCount: lines.reduce((sum, l) => sum + l.quantity, 0),
          },
        };
      });

      startTransition(async () => {
        const result = await removeFromCartAction(variantId, locale);
        setCart(result.cart);
      });
    },
    [locale],
  );

  const clear = useCallback(() => {
    localVersion.current += 1;
    setCart(EMPTY_CART);
    startTransition(async () => {
      const result = await clearCartAction(locale);
      setCart(result.cart);
    });
  }, [locale]);

  const value = useMemo<CartContextValue>(
    () => ({
      cart,
      pending,
      pulse,
      open,
      openCart,
      closeCart,
      add,
      setQuantity,
      remove,
      clear,
    }),
    [cart, pending, pulse, open, openCart, closeCart, add, setQuantity, remove, clear],
  );

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart(): CartContextValue {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error("useCart must be used inside <CartProvider>");
  return ctx;
}
