'use client';

import { createContext, useContext, useEffect, useState } from 'react';

export interface CartItem {
  id: string;
  slug: string;
  name: string;
  optionId: string;
  optionLabel: string;
  date: string;
  timePref: string;
  timeLabel: string;
  guests: number;
  total: number;
  isFrom?: boolean;
  centreId?: 'jbr-1' | 'jbr-2';
  centreName?: string;
}

export interface InvoiceBilling {
  firstName: string;
  lastName: string;
  company?: string;
  country: string;
  address: string;
  apartment?: string;
  city: string;
  phone: string;
  email: string;
  idType?: string;
  notes?: string;
}

export interface InvoiceRecord {
  invoiceNumber: string;
  issuedAt: string;
  status: 'request_received';
  items: (CartItem & { reference: string })[];
  totalAED: number;
  billing: InvoiceBilling;
  paymentMethod: 'pay_at_centre' | 'online_card';
}

interface CartCtx {
  items: CartItem[];
  invoices: InvoiceRecord[];
  open: boolean;
  setOpen: (v: boolean) => void;
  addItem: (item: Omit<CartItem, 'id'>) => void;
  removeItem: (id: string) => void;
  clearCart: () => void;
  saveInvoice: (inv: InvoiceRecord) => void;
}

const Ctx = createContext<CartCtx | null>(null);
const CART_KEY = 'wad_trip_cart_v1';
const INV_KEY = 'wad_invoices_v1';

export function CartProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = useState<CartItem[]>([]);
  const [invoices, setInvoices] = useState<InvoiceRecord[]>([]);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    try {
      const rawCart = localStorage.getItem(CART_KEY);
      if (rawCart) {
        const parsed = JSON.parse(rawCart);
        if (Array.isArray(parsed)) setItems(parsed);
      }
      const rawInv = localStorage.getItem(INV_KEY);
      if (rawInv) {
        const parsedInv = JSON.parse(rawInv);
        if (Array.isArray(parsedInv)) setInvoices(parsedInv);
      }
    } catch {
      /* ignore storage errors */
    }
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(CART_KEY, JSON.stringify(items));
    } catch {
      /* ignore storage errors */
    }
  }, [items]);

  useEffect(() => {
    try {
      localStorage.setItem(INV_KEY, JSON.stringify(invoices));
    } catch {
      /* ignore storage errors */
    }
  }, [invoices]);

  const addItem = (item: Omit<CartItem, 'id'>) => {
    const id = `${item.slug}-${item.optionId}-${Date.now().toString(36)}`;
    setItems((prev) => [...prev, { ...item, id }]);
    setOpen(true);
  };

  const removeItem = (id: string) => setItems((prev) => prev.filter((x) => x.id !== id));
  const clearCart = () => setItems([]);
  const saveInvoice = (inv: InvoiceRecord) => setInvoices((prev) => [inv, ...prev]);

  return (
    <Ctx.Provider value={{ items, invoices, open, setOpen, addItem, removeItem, clearCart, saveInvoice }}>
      {children}
    </Ctx.Provider>
  );
}

export function useCart() {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error('useCart must be used within CartProvider');
  return ctx;
}
