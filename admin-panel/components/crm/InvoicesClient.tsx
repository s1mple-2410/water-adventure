'use client';

import React, { useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import {
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  Banknote,
  Calendar,
  CheckCircle2,
  FileText,
  Mail,
  MessageCircle,
  Plus,
  Printer,
  Receipt,
} from 'lucide-react';
import type { CrmInvoice, InvoiceStatus } from '@/lib/crm-types';
import { site } from '@/lib/site';
import { buildWhatsappUrl, CrmModal, formatShortDate, useCrmMoney } from './CrmUi';

interface ActivityChoice {
  slug: string;
  name: string;
  centre: 'jbr-1' | 'jbr-2';
  price: number;
}

type SortKey = 'issuedAt' | 'bookingDate' | 'totalAED' | 'customerName' | 'id' | 'status';
type SortDir = 'asc' | 'desc';

function formatDmy(isoDate: string): string {
  const m = isoDate.match(/^(\d{4})-(\d{2})-(\d{2})/);
  return m ? `${m[3]}-${m[2]}-${m[1]}` : isoDate;
}

function normalizeDateQuery(input: string): string {
  const s = input.trim();
  const dmy = s.match(/^(\d{1,2})[-/](\d{1,2})[-/](\d{4})$/);
  if (dmy) return `${dmy[3]}-${dmy[2].padStart(2, '0')}-${dmy[1].padStart(2, '0')}`;
  const ymd = s.match(/^(\d{4})[-/](\d{1,2})[-/](\d{1,2})$/);
  if (ymd) return `${ymd[1]}-${ymd[2].padStart(2, '0')}-${ymd[3].padStart(2, '0')}`;
  return s.toLowerCase();
}

export default function InvoicesClient({
  initialInvoices,
  activitiesList,
}: {
  initialInvoices: CrmInvoice[];
  activitiesList: ActivityChoice[];
}) {
  const { formatMoney: formatAED, logoUrl } = useCrmMoney();
  const [invoices, setInvoices] = useState<CrmInvoice[]>(initialInvoices);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | InvoiceStatus>('all');
  const [dateFilter, setDateFilter] = useState('');
  const datePickerRef = useRef<HTMLInputElement>(null);
  const [sortKey, setSortKey] = useState<SortKey>('issuedAt');
  const [sortDir, setSortDir] = useState<SortDir>('desc');
  const [activeInvoice, setActiveInvoice] = useState<CrmInvoice | null>(null);
  const [createOpen, setCreateOpen] = useState(false);
  const [busy, setBusy] = useState(false);

  const [form, setForm] = useState({
    customerName: '',
    email: '',
    phone: '',
    billingAddress: '',
    idType: 'Tourist (Original Passport)',
    activitySlug: activitiesList[0]?.slug || 'jet-ski',
    quantity: 2,
    unitPriceAED: activitiesList[0]?.price || 250,
    paymentMethod: 'Pay at JBR Centre' as CrmInvoice['paymentMethod'],
    status: 'Issued' as InvoiceStatus,
    notes: '',
  });

  const stats = useMemo(() => {
    const valid = invoices.filter((i) => i.status !== 'Void');
    const paid = valid.filter((i) => i.status === 'Paid');
    const issued = valid.filter((i) => i.status === 'Issued' || i.status === 'Draft');
    return {
      totalCount: invoices.length,
      paidAED: paid.reduce((s, i) => s + i.totalAED, 0),
      outstandingAED: issued.reduce((s, i) => s + i.totalAED, 0),
      paidCount: paid.length,
    };
  }, [invoices]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const dq = dateFilter.trim() ? normalizeDateQuery(dateFilter) : '';
    const list = invoices.filter((inv) => {
      if (statusFilter !== 'all' && inv.status !== statusFilter) return false;
      if (dq) {
        const issuedIso = inv.issuedAt.slice(0, 10);
        const sessionIso = inv.bookingDate || '';
        const haystack = `${issuedIso} ${formatDmy(issuedIso)} ${sessionIso} ${formatDmy(sessionIso)}`.toLowerCase();
        if (!haystack.includes(dq)) return false;
      }
      if (
        q &&
        !`${inv.id} ${inv.bookingReference ?? ''} ${inv.customerName} ${inv.email} ${inv.phone}`
          .toLowerCase()
          .includes(q)
      ) {
        return false;
      }
      return true;
    });
    const mult = sortDir === 'asc' ? 1 : -1;
    return [...list].sort((a, b) => {
      if (sortKey === 'totalAED') return (a.totalAED - b.totalAED) * mult;
      if (sortKey === 'customerName') return a.customerName.localeCompare(b.customerName) * mult;
      if (sortKey === 'id') return a.id.localeCompare(b.id) * mult;
      if (sortKey === 'status') return a.status.localeCompare(b.status) * mult;
      if (sortKey === 'bookingDate') {
        const da = a.bookingDate || a.issuedAt.slice(0, 10);
        const db = b.bookingDate || b.issuedAt.slice(0, 10);
        return da.localeCompare(db) * mult;
      }
      return (new Date(a.issuedAt).getTime() - new Date(b.issuedAt).getTime()) * mult;
    });
  }, [invoices, search, statusFilter, dateFilter, sortKey, sortDir]);

  const toggleSort = (key: SortKey) => {
    if (sortKey === key) {
      setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortKey(key);
      setSortDir(key === 'customerName' ? 'asc' : 'desc');
    }
  };

  const SortIcon = ({ col }: { col: SortKey }) =>
    sortKey !== col ? (
      <ArrowUpDown size={13} className="text-[#BDBDBD]" />
    ) : sortDir === 'asc' ? (
      <ArrowUp size={13} className="text-[#111111]" />
    ) : (
      <ArrowDown size={13} className="text-[#111111]" />
    );

  const updateStatus = async (id: string, status: InvoiceStatus) => {
    setInvoices((prev) => prev.map((inv) => (inv.id === id ? { ...inv, status } : inv)));
    if (activeInvoice?.id === id) setActiveInvoice((prev) => (prev ? { ...prev, status } : null));
    const res = await fetch('/api/crm/invoices', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id, status }),
    });
    if (res.ok) {
      const { invoice } = await res.json();
      setInvoices((prev) => prev.map((inv) => (inv.id === id ? invoice : inv)));
      if (activeInvoice?.id === id) setActiveInvoice(invoice);
    }
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.customerName.trim()) return;
    setBusy(true);
    try {
      const act = activitiesList.find((a) => a.slug === form.activitySlug);
      const amountAED = (Number(form.unitPriceAED) || 0) * (Number(form.quantity) || 1);
      const res = await fetch('/api/crm/invoices', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          customerName: form.customerName,
          email: form.email,
          phone: form.phone,
          billingAddress: form.billingAddress,
          idType: form.idType,
          centre: act?.centre ?? 'jbr-1',
          paymentMethod: form.paymentMethod,
          status: form.status,
          notes: form.notes,
          items: [
            {
              description: act?.name ?? form.activitySlug,
              detail: 'JBR Beach Session',
              quantity: Number(form.quantity) || 1,
              unitPriceAED: Number(form.unitPriceAED) || 0,
              amountAED,
            },
          ],
        }),
      });
      if (res.ok) {
        const { invoice } = await res.json();
        setInvoices((prev) => [invoice, ...prev]);
        setCreateOpen(false);
        setActiveInvoice(invoice);
        setForm((f) => ({ ...f, customerName: '', email: '', phone: '', billingAddress: '', notes: '' }));
      }
    } finally {
      setBusy(false);
    }
  };

  const exportCsv = () => {
    const head = ['Invoice #', 'Booking Ref', 'Customer', 'Phone', 'Email', 'Date', 'Total AED', 'Payment Method', 'Status'];
    const rows = filtered.map((inv) => [
      inv.id,
      inv.bookingReference || '',
      inv.customerName,
      inv.phone,
      inv.email,
      inv.issuedAt.slice(0, 10),
      inv.totalAED,
      inv.paymentMethod,
      inv.status,
    ]);
    const csv = [head, ...rows]
      .map((line) => line.map((v) => `"${String(v ?? '').replace(/"/g, '""')}"`).join(','))
      .join('\n');
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv' }));
    a.download = 'wateradventure-invoices.csv';
    a.click();
  };

  return (
    <div className="grid gap-5">
      <div className="hidden items-center justify-between lg:flex">
        <div className="flex items-center gap-3">
          <h1 className="font-sans text-[22px] font-semibold text-[#111111]">Bills / Invoices</h1>
          <span className="rounded-lg bg-white px-2.5 py-0.5 text-[13px] font-medium text-[#8A8A8A] ring-1 ring-[#ECECEC]">
            {filtered.length}
          </span>
        </div>
        <button
          type="button"
          onClick={() => setCreateOpen(true)}
          className="inline-flex items-center gap-1.5 rounded-[10px] bg-[#111111] px-4 py-2 text-[13px] font-medium text-white hover:bg-[#333333]"
        >
          <Plus size={15} />
          <span>New Bill / Invoice</span>
        </button>
      </div>

      {/* Quick Stats */}
      <section className="rounded-[18px] border border-[#ECECEC] bg-white p-6">
        <div className="grid grid-cols-2 gap-3.5 lg:grid-cols-4">
          <div className="rounded-[16px] border border-[#ECECEC] p-4">
            <span className="mb-3 grid h-11 w-11 place-items-center rounded-full bg-[#111111] text-white">
              <Receipt size={20} strokeWidth={1.8} />
            </span>
            <div className="text-[22px] font-semibold text-[#111111]">{stats.totalCount}</div>
            <div className="text-[13px] text-[#8A8A8A]">Total Invoices</div>
          </div>

          <div className="rounded-[16px] border border-[#ECECEC] p-4">
            <span className="mb-3 grid h-11 w-11 place-items-center rounded-full bg-[#F4F4F4] text-[#111111]">
              <Banknote size={20} strokeWidth={1.8} />
            </span>
            <div className="text-[22px] font-semibold text-[#111111]">{formatAED(stats.paidAED)}</div>
            <div className="text-[13px] text-[#8A8A8A]">Paid Amount</div>
          </div>

          <div className="rounded-[16px] border border-[#ECECEC] p-4">
            <span className="mb-3 grid h-11 w-11 place-items-center rounded-full bg-[#F4F4F4] text-[#111111]">
              <FileText size={20} strokeWidth={1.8} />
            </span>
            <div className="text-[22px] font-semibold text-[#111111]">{formatAED(stats.outstandingAED)}</div>
            <div className="text-[13px] text-[#8A8A8A]">Pending / Unpaid</div>
          </div>

          <div className="rounded-[16px] border border-[#ECECEC] p-4">
            <span className="mb-3 grid h-11 w-11 place-items-center rounded-full bg-[#F4F4F4] text-[#111111]">
              <CheckCircle2 size={20} strokeWidth={1.8} />
            </span>
            <div className="text-[22px] font-semibold text-[#111111]">{stats.paidCount}</div>
            <div className="text-[13px] text-[#8A8A8A]">Settled Bills</div>
          </div>
        </div>
      </section>

      {/* Invoices Table */}
      <section className="rounded-[18px] border border-[#ECECEC] bg-white p-6">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2.5">
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search INV #, booking ref, customer..."
              className="rounded-[10px] border border-[#ECECEC] bg-white px-3 py-2 text-[13px] focus:border-[#BDBDBD] focus:outline-none"
            />
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as 'all' | InvoiceStatus)}
              className="rounded-[10px] border border-[#ECECEC] bg-white px-3 py-2 text-[13px]"
            >
              <option value="all">All Statuses</option>
              <option value="Issued">Issued</option>
              <option value="Paid">Paid</option>
              <option value="Draft">Draft</option>
              <option value="Void">Void</option>
            </select>
            <div className="relative flex items-center rounded-[10px] border border-[#ECECEC] bg-white focus-within:border-[#BDBDBD]">
              <input
                type="text"
                aria-label="Filter by date"
                value={dateFilter}
                onChange={(e) => setDateFilter(e.target.value)}
                placeholder="dd-mm-yyyy or YYYY-MM-DD"
                className="w-44 rounded-[10px] border-0 bg-transparent px-3 py-2 pr-8 text-[13px] focus:outline-none"
              />
              <button
                type="button"
                aria-label="Open date picker"
                onClick={() => {
                  const el = datePickerRef.current;
                  if (!el) return;
                  if (typeof el.showPicker === 'function') el.showPicker();
                  else el.click();
                }}
                className="absolute right-2 rounded p-1 text-[#8A8A8A] hover:text-[#111111]"
              >
                <Calendar size={14} />
              </button>
              <input
                ref={datePickerRef}
                type="date"
                tabIndex={-1}
                aria-hidden="true"
                value={/^\d{4}-\d{2}-\d{2}$/.test(normalizeDateQuery(dateFilter)) ? normalizeDateQuery(dateFilter) : ''}
                onChange={(e) => setDateFilter(e.target.value ? formatDmy(e.target.value) : '')}
                className="pointer-events-none absolute right-0 top-0 h-0 w-0 opacity-0"
              />
            </div>
            {dateFilter && (
              <button
                type="button"
                onClick={() => setDateFilter('')}
                className="rounded-[10px] bg-[#F4F4F4] px-2.5 py-2 text-[12px] font-medium text-[#555555] hover:text-[#111111]"
              >
                Clear date
              </button>
            )}
            <select
              aria-label="Sort invoices"
              value={`${sortKey}:${sortDir}`}
              onChange={(e) => {
                const [k, d] = e.target.value.split(':') as [SortKey, SortDir];
                setSortKey(k);
                setSortDir(d);
              }}
              className="rounded-[10px] border border-[#ECECEC] bg-white px-3 py-2 text-[13px]"
            >
              <option value="issuedAt:desc">Sort by Date: Newest first</option>
              <option value="issuedAt:asc">Sort by Date: Oldest first</option>
              <option value="bookingDate:desc">Sort by Session Date: Latest first</option>
              <option value="bookingDate:asc">Sort by Session Date: Earliest first</option>
              <option value="totalAED:desc">Sort by Amount: High to Low</option>
              <option value="totalAED:asc">Sort by Amount: Low to High</option>
              <option value="customerName:asc">Sort by Customer: A–Z</option>
              <option value="customerName:desc">Sort by Customer: Z–A</option>
              <option value="id:desc">Sort by Invoice #: High to Low</option>
              <option value="id:asc">Sort by Invoice #: Low to High</option>
              <option value="status:asc">Sort by Status: A–Z</option>
            </select>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={exportCsv}
              className="rounded-[10px] bg-[#F4F4F4] px-4 py-2 text-[13px] font-medium text-[#1F1F1F] hover:bg-[#E9E9E9]"
            >
              Export CSV
            </button>
            <button
              type="button"
              onClick={() => setCreateOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-[10px] bg-[#111111] px-3.5 py-2 text-[13px] font-medium text-white lg:hidden"
            >
              <Plus size={14} />
              <span>New</span>
            </button>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left">
            <thead>
              <tr className="border-b border-[#ECECEC] bg-[#FAFAFA] text-[#8A8A8A]">
                <th className="whitespace-nowrap px-3 py-2.5 font-medium">
                  <button type="button" onClick={() => toggleSort('id')} className="inline-flex items-center gap-1 hover:text-[#111111]">
                    <span>Invoice #</span>
                    <SortIcon col="id" />
                  </button>
                </th>
                <th className="whitespace-nowrap px-3 py-2.5 font-medium">
                  <button type="button" onClick={() => toggleSort('customerName')} className="inline-flex items-center gap-1 hover:text-[#111111]">
                    <span>Customer</span>
                    <SortIcon col="customerName" />
                  </button>
                </th>
                <th className="whitespace-nowrap px-3 py-2.5 font-medium">Items</th>
                <th className="whitespace-nowrap px-3 py-2.5 font-medium">
                  <button type="button" onClick={() => toggleSort('issuedAt')} className="inline-flex items-center gap-1 hover:text-[#111111]">
                    <span>Issued Date</span>
                    <SortIcon col="issuedAt" />
                  </button>
                </th>
                <th className="whitespace-nowrap px-3 py-2.5 font-medium">
                  <button type="button" onClick={() => toggleSort('bookingDate')} className="inline-flex items-center gap-1 hover:text-[#111111]">
                    <span>Session Date</span>
                    <SortIcon col="bookingDate" />
                  </button>
                </th>
                <th className="whitespace-nowrap px-3 py-2.5 font-medium">Method</th>
                <th className="whitespace-nowrap px-3 py-2.5 text-right font-medium">
                  <button type="button" onClick={() => toggleSort('totalAED')} className="inline-flex items-center gap-1 hover:text-[#111111]">
                    <span>Total</span>
                    <SortIcon col="totalAED" />
                  </button>
                </th>
                <th className="whitespace-nowrap px-3 py-2.5 font-medium">
                  <button type="button" onClick={() => toggleSort('status')} className="inline-flex items-center gap-1 hover:text-[#111111]">
                    <span>Status</span>
                    <SortIcon col="status" />
                  </button>
                </th>
                <th className="whitespace-nowrap px-3 py-2.5 text-right font-medium">Bill</th>
              </tr>
            </thead>
            <tbody>
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={9} className="py-10 text-center text-[#8A8A8A]">
                    No bills or invoices match your filter.
                  </td>
                </tr>
              ) : (
                filtered.map((inv) => (
                  <tr
                    key={inv.id}
                    onClick={() => setActiveInvoice(inv)}
                    className="cursor-pointer border-b border-[#ECECEC] hover:bg-[#FAFAFA]"
                  >
                    <td className="whitespace-nowrap px-3 py-3.5">
                      <div className="font-mono text-[13px] font-semibold text-[#111111]">{inv.id}</div>
                      {inv.bookingReference && (
                        <div className="font-mono text-[11px] text-[#8A8A8A]">{inv.bookingReference}</div>
                      )}
                    </td>
                    <td className="whitespace-nowrap px-3 py-3.5">
                      <div className="font-semibold text-[#111111]">{inv.customerName}</div>
                      <div className="text-[12px] text-[#8A8A8A]">{inv.phone || inv.email || '—'}</div>
                    </td>
                    <td className="whitespace-nowrap px-3 py-3.5 text-[#555555]">
                      {inv.items[0]?.description}
                      {inv.items.length > 1 ? ` +${inv.items.length - 1}` : ''}
                    </td>
                    <td className="whitespace-nowrap px-3 py-3.5 text-[#555555]">
                      {formatShortDate(inv.issuedAt)}
                    </td>
                    <td className="whitespace-nowrap px-3 py-3.5 text-[#555555]">
                      {inv.bookingDate ? formatShortDate(inv.bookingDate) : '—'}
                    </td>
                    <td className="whitespace-nowrap px-3 py-3.5 text-[#555555]">{inv.paymentMethod}</td>
                    <td className="whitespace-nowrap px-3 py-3.5 text-right font-semibold text-[#111111]">
                      {formatAED(inv.totalAED)}
                    </td>
                    <td className="whitespace-nowrap px-3 py-3.5" onClick={(e) => e.stopPropagation()}>
                      <select
                        value={inv.status}
                        onChange={(e) => updateStatus(inv.id, e.target.value as InvoiceStatus)}
                        className={`rounded-lg border border-[#ECECEC] px-2.5 py-1 text-[12px] font-medium ${
                          inv.status === 'Paid' ? 'bg-[#111111] text-white' : 'bg-[#F4F4F4] text-[#444444]'
                        }`}
                      >
                        <option value="Draft">Draft</option>
                        <option value="Issued">Issued</option>
                        <option value="Paid">Paid</option>
                        <option value="Void">Void</option>
                      </select>
                    </td>
                    <td className="whitespace-nowrap px-3 py-3.5 text-right">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setActiveInvoice(inv);
                        }}
                        className="rounded-lg bg-[#F4F4F4] px-3 py-1.5 text-[12px] font-medium text-[#111111] hover:bg-[#E9E9E9]"
                      >
                        View Bill
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>

      {/* Printable Customer Bill / Invoice Modal */}
      <CrmModal
        open={Boolean(activeInvoice)}
        onClose={() => setActiveInvoice(null)}
        title={activeInvoice ? `Invoice ${activeInvoice.id}` : 'Invoice'}
        maxWidth="max-w-2xl"
      >
        {activeInvoice && (
          <div className="space-y-5 text-[14px]">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#ECECEC] pb-4">
              <div className="flex items-center gap-3">
                <img src={logoUrl} alt="Water Adventure Dubai" className="h-11 w-auto max-w-[160px] object-contain" />
                <div>
                  <div className="font-semibold text-[#111111]">{site.name}</div>
                  <div className="text-[12px] text-[#8A8A8A]">JBR The Beach, Dubai · {site.phone}</div>
                </div>
              </div>
              <div className="text-right">
                <div className="font-mono font-bold text-[#111111]">{activeInvoice.id}</div>
                <div className="text-[12px] text-[#8A8A8A]">Issued {formatShortDate(activeInvoice.issuedAt)}</div>
                <span
                  className={`mt-1 inline-block rounded-lg px-2.5 py-0.5 text-[12px] font-medium ${
                    activeInvoice.status === 'Paid' ? 'bg-[#111111] text-white' : 'bg-[#F4F4F4] text-[#444444]'
                  }`}
                >
                  {activeInvoice.status}
                </span>
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="rounded-[14px] bg-[#F7F7F7] p-4">
                <div className="text-[12px] font-semibold uppercase text-[#8A8A8A]">Billed To</div>
                <div className="mt-1 font-semibold text-[#111111]">{activeInvoice.customerName}</div>
                {activeInvoice.phone && <div className="text-[13px] text-[#555555]">{activeInvoice.phone}</div>}
                {activeInvoice.email && <div className="text-[13px] text-[#555555]">{activeInvoice.email}</div>}
                {activeInvoice.billingAddress && (
                  <div className="mt-1 text-[13px] text-[#555555]">{activeInvoice.billingAddress}</div>
                )}
              </div>

              <div className="rounded-[14px] bg-[#F7F7F7] p-4">
                <div className="text-[12px] font-semibold uppercase text-[#8A8A8A]">Booking &amp; Payment</div>
                <div className="mt-1 text-[13px] text-[#555555]">
                  Payment: <strong className="text-[#111111]">{activeInvoice.paymentMethod}</strong>
                </div>
                {activeInvoice.bookingDate && (
                  <div className="text-[13px] text-[#555555]">
                    Session Date: <strong className="text-[#111111]">{formatShortDate(activeInvoice.bookingDate)}</strong>
                  </div>
                )}
                {activeInvoice.bookingReference && (
                  <div className="text-[13px] text-[#555555]">
                    Ref: <span className="font-mono font-medium text-[#111111]">{activeInvoice.bookingReference}</span>
                  </div>
                )}
                {activeInvoice.dealId && (
                  <Link href={`/deals/${activeInvoice.dealId}`} className="mt-1 inline-block text-[12px] font-medium text-[#111111] underline">
                    Open Deal {activeInvoice.dealId}
                  </Link>
                )}
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-left">
                <thead>
                  <tr className="border-b border-[#ECECEC] bg-[#FAFAFA] text-[#8A8A8A]">
                    <th className="px-3 py-2 font-medium">Description</th>
                    <th className="px-3 py-2 text-right font-medium">Qty / Guests</th>
                    <th className="px-3 py-2 text-right font-medium">Amount</th>
                  </tr>
                </thead>
                <tbody>
                  {activeInvoice.items.map((item, idx) => (
                    <tr key={idx} className="border-b border-[#ECECEC]">
                      <td className="px-3 py-3">
                        <div className="font-semibold text-[#111111]">{item.description}</div>
                        {item.detail && <div className="text-[12px] text-[#8A8A8A]">{item.detail}</div>}
                      </td>
                      <td className="px-3 py-3 text-right text-[#555555]">{item.quantity}</td>
                      <td className="px-3 py-3 text-right font-semibold text-[#111111]">
                        {formatAED(item.amountAED)}
                      </td>
                    </tr>
                  ))}
                </tbody>
                <tfoot>
                  <tr className="border-b border-[#ECECEC]">
                    <td colSpan={2} className="px-3 py-2.5 text-right text-[#8A8A8A]">
                      UAE VAT (5%)
                    </td>
                    <td className="px-3 py-2.5 text-right text-[#555555]">Included</td>
                  </tr>
                  <tr>
                    <td colSpan={2} className="px-3 py-3 text-right font-semibold text-[#111111]">
                      Total
                    </td>
                    <td className="px-3 py-3 text-right text-[18px] font-bold text-[#111111]">
                      {formatAED(activeInvoice.totalAED)}
                    </td>
                  </tr>
                </tfoot>
              </table>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#ECECEC] pt-4">
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="inline-flex items-center gap-1.5 rounded-[10px] bg-[#111111] px-4 py-2 text-[13px] font-medium text-white hover:bg-[#333333]"
                >
                  <Printer size={14} />
                  <span>Print / Save PDF</span>
                </button>
                <a
                  href={buildWhatsappUrl(
                    activeInvoice.phone,
                    `Hi ${activeInvoice.customerName}, here is your Water Adventure Dubai invoice ${activeInvoice.id} for ${formatAED(activeInvoice.totalAED)} (${activeInvoice.items.map((i) => i.description).join(', ')}). Status: ${activeInvoice.status}.`,
                  )}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-[10px] bg-[#F4F4F4] px-3.5 py-2 text-[13px] font-medium text-[#111111] hover:bg-[#E9E9E9]"
                >
                  <MessageCircle size={14} />
                  <span>WhatsApp</span>
                </a>
                {activeInvoice.email && (
                  <a
                    href={`mailto:${activeInvoice.email}?subject=${encodeURIComponent(`Water Adventure Dubai Invoice ${activeInvoice.id}`)}&body=${encodeURIComponent(`Hi ${activeInvoice.customerName},\n\nInvoice: ${activeInvoice.id}\nTotal: ${formatAED(activeInvoice.totalAED)}\nStatus: ${activeInvoice.status}\n\nThank you,\nWater Adventure Dubai`)}`}
                    className="inline-flex items-center gap-1.5 rounded-[10px] bg-[#F4F4F4] px-3.5 py-2 text-[13px] font-medium text-[#111111] hover:bg-[#E9E9E9]"
                  >
                    <Mail size={14} />
                    <span>Email</span>
                  </a>
                )}
              </div>

              {activeInvoice.status !== 'Paid' && (
                <button
                  type="button"
                  onClick={() => updateStatus(activeInvoice.id, 'Paid')}
                  className="inline-flex items-center gap-1.5 rounded-[10px] bg-[#111111] px-4 py-2 text-[13px] font-medium text-white hover:bg-[#333333]"
                >
                  <CheckCircle2 size={14} />
                  <span>Mark Paid</span>
                </button>
              )}
            </div>
          </div>
        )}
      </CrmModal>

      {/* Create Custom Invoice Modal */}
      <CrmModal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        title="New Customer Bill / Invoice"
        subtitle="Create a bill for walk-in riders, group packages, or custom bookings"
      >
        <form onSubmit={handleCreate} className="grid gap-3.5 text-[14px]">
          <div>
            <label className="text-[13px] text-[#8A8A8A]">Customer Name *</label>
            <input
              required
              value={form.customerName}
              onChange={(e) => setForm({ ...form, customerName: e.target.value })}
              className="mt-1 w-full rounded-[10px] border border-[#ECECEC] px-3 py-2"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-[13px] text-[#8A8A8A]">Phone</label>
              <input
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                placeholder="+971 50 ..."
                className="mt-1 w-full rounded-[10px] border border-[#ECECEC] px-3 py-2"
              />
            </div>
            <div>
              <label className="text-[13px] text-[#8A8A8A]">Email</label>
              <input
                type="email"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                className="mt-1 w-full rounded-[10px] border border-[#ECECEC] px-3 py-2"
              />
            </div>
          </div>
          <div className="grid grid-cols-3 gap-3">
            <div className="col-span-2">
              <label className="text-[13px] text-[#8A8A8A]">Activity / Service</label>
              <select
                value={form.activitySlug}
                onChange={(e) => {
                  const act = activitiesList.find((a) => a.slug === e.target.value);
                  setForm({
                    ...form,
                    activitySlug: e.target.value,
                    unitPriceAED: act?.price ?? form.unitPriceAED,
                  });
                }}
                className="mt-1 w-full rounded-[10px] border border-[#ECECEC] bg-white px-2.5 py-2"
              >
                {activitiesList.map((a) => (
                  <option key={a.slug} value={a.slug}>
                    {a.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="text-[13px] text-[#8A8A8A]">Guests / Qty</label>
              <input
                type="number"
                min={1}
                value={form.quantity}
                onChange={(e) => setForm({ ...form, quantity: Number(e.target.value) })}
                className="mt-1 w-full rounded-[10px] border border-[#ECECEC] px-3 py-2"
              />
            </div>
          </div>
          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="text-[13px] text-[#8A8A8A]">Unit AED</label>
              <input
                type="number"
                min={0}
                value={form.unitPriceAED}
                onChange={(e) => setForm({ ...form, unitPriceAED: Number(e.target.value) })}
                className="mt-1 w-full rounded-[10px] border border-[#ECECEC] px-3 py-2"
              />
            </div>
            <div>
              <label className="text-[13px] text-[#8A8A8A]">Method</label>
              <select
                value={form.paymentMethod}
                onChange={(e) => setForm({ ...form, paymentMethod: e.target.value as CrmInvoice['paymentMethod'] })}
                className="mt-1 w-full rounded-[10px] border border-[#ECECEC] bg-white px-2 py-2"
              >
                <option value="Pay at JBR Centre">Pay at JBR Centre</option>
                <option value="Online Card">Online Card</option>
                <option value="WhatsApp Link">WhatsApp Link</option>
                <option value="Cash">Cash</option>
              </select>
            </div>
            <div>
              <label className="text-[13px] text-[#8A8A8A]">Status</label>
              <select
                value={form.status}
                onChange={(e) => setForm({ ...form, status: e.target.value as InvoiceStatus })}
                className="mt-1 w-full rounded-[10px] border border-[#ECECEC] bg-white px-2 py-2"
              >
                <option value="Issued">Issued</option>
                <option value="Paid">Paid</option>
                <option value="Draft">Draft</option>
              </select>
            </div>
          </div>
          <div>
            <label className="text-[13px] text-[#8A8A8A]">Billing Address / Hotel</label>
            <input
              value={form.billingAddress}
              onChange={(e) => setForm({ ...form, billingAddress: e.target.value })}
              className="mt-1 w-full rounded-[10px] border border-[#ECECEC] px-3 py-2"
            />
          </div>
          <div className="flex items-center justify-between border-t border-[#ECECEC] pt-3">
            <div className="text-[14px]">
              Total: <strong>{formatAED((Number(form.unitPriceAED) || 0) * (Number(form.quantity) || 1))}</strong>
            </div>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setCreateOpen(false)}
                className="rounded-[10px] bg-[#F4F4F4] px-4 py-2 font-medium text-[#1F1F1F]"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={busy}
                className="rounded-[10px] bg-[#111111] px-4 py-2 font-medium text-white"
              >
                {busy ? 'Creating...' : 'Create Invoice'}
              </button>
            </div>
          </div>
        </form>
      </CrmModal>
    </div>
  );
}
