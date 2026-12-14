'use client';

import React, { createContext, useContext, useEffect, useState } from 'react';
import { Kanban, Layers, LayoutList, X } from 'lucide-react';
import { DEAL_STATUSES, LEAD_STATUSES, type CrmCurrency, type DealStatus, type LeadStatus } from '@/lib/crm-types';

const DEFAULT_LOGO = '/images/water-adventure-logo.png';

interface CurrencyCtxValue {
  currency: CrmCurrency;
  currencyRate: number;
  logoUrl: string;
  formatMoney: (amountAED: number) => string;
}

const CurrencyCtx = createContext<CurrencyCtxValue>({
  currency: 'AED',
  currencyRate: 1,
  logoUrl: DEFAULT_LOGO,
  formatMoney: (n) => `AED ${Math.round(n).toLocaleString('en-US')}`,
});

export function formatMoneyWithCurrency(amountAED: number, currency: CrmCurrency, rate: number): string {
  const converted = (Number(amountAED) || 0) * (rate || 1);
  if (currency === 'AED' || Math.abs(rate - 1) < 0.0001) {
    return `${currency} ${Math.round(converted).toLocaleString('en-US')}`;
  }
  return `${currency} ${converted.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

export function CrmCurrencyProvider({
  initialCurrency,
  initialRate,
  initialLogoUrl = DEFAULT_LOGO,
  children,
}: {
  initialCurrency: CrmCurrency;
  initialRate: number;
  initialLogoUrl?: string;
  children: React.ReactNode;
}) {
  const [currency, setCurrency] = useState<CrmCurrency>(initialCurrency);
  const [currencyRate, setCurrencyRate] = useState<number>(initialRate || 1);
  const [logoUrl, setLogoUrl] = useState<string>(initialLogoUrl || DEFAULT_LOGO);

  useEffect(() => {
    setCurrency(initialCurrency);
    setCurrencyRate(initialRate || 1);
    if (initialLogoUrl) setLogoUrl(initialLogoUrl);
  }, [initialCurrency, initialRate, initialLogoUrl]);

  useEffect(() => {
    const onUpdated = (e: Event) => {
      const detail = (e as CustomEvent<{ currency?: CrmCurrency; currencyRate?: number; logoUrl?: string }>).detail;
      if (detail?.currency) setCurrency(detail.currency);
      if (detail?.currencyRate) setCurrencyRate(detail.currencyRate || 1);
      if (detail?.logoUrl) setLogoUrl(detail.logoUrl);
    };
    window.addEventListener('wad-crm-currency-updated', onUpdated);
    return () => window.removeEventListener('wad-crm-currency-updated', onUpdated);
  }, []);

  const formatMoney = (amountAED: number) => formatMoneyWithCurrency(amountAED, currency, currencyRate);

  return (
    <CurrencyCtx.Provider value={{ currency, currencyRate, logoUrl, formatMoney }}>
      {children}
    </CurrencyCtx.Provider>
  );
}

export function useCrmMoney() {
  return useContext(CurrencyCtx);
}

export function formatTimeAgo(iso: string): string {
  const diff = Date.now() - new Date(iso).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return 'Just now';
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  if (days < 30) return `${days}d ago`;
  return new Date(iso).toLocaleDateString('en-AE', { day: 'numeric', month: 'short' });
}

export function formatShortDate(iso: string): string {
  if (!iso) return '—';
  const d = new Date(iso.length === 10 ? `${iso}T00:00:00` : iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString('en-AE', { day: 'numeric', month: 'short', year: 'numeric' });
}

export function getInitials(name: string): string {
  return (
    (name || '?')
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((p) => p[0]?.toUpperCase() ?? '')
      .join('') || '?'
  );
}

export function Avatar({ name, size = 'sm' }: { name: string; size?: 'xs' | 'sm' | 'md' | 'lg' }) {
  const sz =
    size === 'xs'
      ? 'h-6 w-6 text-[11px]'
      : size === 'sm'
        ? 'h-8 w-8 text-xs'
        : size === 'md'
          ? 'h-10 w-10 text-sm'
          : 'h-11 w-11 text-sm';
  return (
    <span
      className={`inline-flex shrink-0 items-center justify-center rounded-full bg-[#F4F4F4] font-semibold text-[#111111] ${sz}`}
    >
      {getInitials(name)}
    </span>
  );
}

export function StatusBadge({
  kind,
  status,
}: {
  kind: 'lead' | 'deal';
  status: LeadStatus | DealStatus;
}) {
  const list = kind === 'lead' ? LEAD_STATUSES : DEAL_STATUSES;
  const meta = list.find((s) => s.value === status) ?? list[0];
  const isStrong = status === 'Completed' || status === 'Confirmed' || status === 'Converted' || status === 'Qualified';
  return (
    <span
      className={`inline-block whitespace-nowrap rounded-lg px-3 py-1 text-[13px] font-medium ${
        isStrong ? 'bg-[#111111] text-white' : 'bg-[#F4F4F4] text-[#444444]'
      }`}
    >
      {meta.label}
    </span>
  );
}

export function StatusDot({ kind, status }: { kind: 'lead' | 'deal'; status: LeadStatus | DealStatus }) {
  const isStrong = status === 'Completed' || status === 'Confirmed' || status === 'Converted' || status === 'Qualified';
  return (
    <span
      aria-label={status}
      className={`inline-block h-2 w-2 shrink-0 rounded-full ${
        isStrong ? 'bg-[#111111]' : status === 'Cancelled' || status === 'Lost' ? 'bg-[#8A8A8A]' : 'bg-[#BDBDBD]'
      }`}
    />
  );
}

export type ViewMode = 'list' | 'group' | 'kanban';

export function ViewModeSwitch({
  value,
  onChange,
  modes = ['list', 'group', 'kanban'],
}: {
  value: ViewMode;
  onChange: (v: ViewMode) => void;
  modes?: ViewMode[];
}) {
  const items: { id: ViewMode; label: string; icon: React.ReactNode }[] = [
    { id: 'list', label: 'List', icon: <LayoutList size={14} /> },
    { id: 'group', label: 'Group By', icon: <Layers size={14} /> },
    { id: 'kanban', label: 'Kanban', icon: <Kanban size={14} /> },
  ];
  return (
    <div className="inline-flex items-center rounded-[10px] border border-[#ECECEC] bg-[#F4F4F4] p-0.5">
      {items
        .filter((i) => modes.includes(i.id))
        .map((i) => {
          const active = value === i.id;
          return (
            <button
              key={i.id}
              type="button"
              onClick={() => onChange(i.id)}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-[13px] font-medium transition ${
                active ? 'bg-[#111111] text-white' : 'text-[#555555] hover:text-[#111111]'
              }`}
            >
              {i.icon}
              <span>{i.label}</span>
            </button>
          );
        })}
    </div>
  );
}

export function CrmModal({
  open,
  onClose,
  title,
  subtitle,
  children,
  maxWidth = 'max-w-lg',
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  children: React.ReactNode;
  maxWidth?: string;
}) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/35 p-4">
      <div className={`w-full ${maxWidth} overflow-hidden rounded-[18px] border border-[#ECECEC] bg-white shadow-xl`}>
        <div className="flex items-start justify-between border-b border-[#ECECEC] px-6 py-4">
          <div>
            <h2 className="font-sans text-[18px] font-semibold text-[#111111]">{title}</h2>
            {subtitle && <p className="mt-0.5 text-[13px] text-[#8A8A8A]">{subtitle}</p>}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="grid h-9 w-9 place-items-center rounded-full bg-[#F4F4F4] text-[#111111] hover:bg-[#E9E9E9]"
          >
            <X size={16} />
          </button>
        </div>
        <div className="max-h-[80vh] overflow-y-auto p-6">{children}</div>
      </div>
    </div>
  );
}

export function SlideOverPanel({
  open,
  onClose,
  title,
  children,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  children: React.ReactNode;
}) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <>
      <div className="fixed inset-0 z-40 bg-black/35" onClick={onClose} />
      <aside className="fixed right-0 top-0 z-50 flex h-full w-full max-w-[460px] flex-col overflow-y-auto bg-white p-6 shadow-2xl">
        <div className="mb-4 flex items-center justify-between">
          <h3 className="font-sans text-[18px] font-semibold text-[#111111]">{title}</h3>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="grid h-9 w-9 place-items-center rounded-full bg-[#F4F4F4] text-lg text-[#111111] hover:bg-[#E9E9E9]"
          >
            <X size={16} />
          </button>
        </div>
        <div className="space-y-4">{children}</div>
      </aside>
    </>
  );
}

export interface CrmToastDetail {
  message: string;
  variant?: 'success' | 'error';
}

export function showCrmToast(message: string, variant: 'success' | 'error' = 'success') {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(new CustomEvent<CrmToastDetail>('wad-crm-toast', { detail: { message, variant } }));
}

export function buildWhatsappUrl(phone: string, text: string): string {
  const digits = (phone || '').replace(/[^0-9]/g, '');
  const q = `?text=${encodeURIComponent(text)}`;
  return digits ? `https://wa.me/${digits}${q}` : `https://wa.me/971544115599${q}`;
}
