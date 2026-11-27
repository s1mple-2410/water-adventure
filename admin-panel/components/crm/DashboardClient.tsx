'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import {
  AlertCircle,
  Banknote,
  Check,
  Clock,
  ShoppingBag,
  Users,
} from 'lucide-react';
import { DEAL_STATUSES, type CrmDatabase, type CrmDeal, type DealStatus } from '@/lib/crm-types';
import { Avatar, formatShortDate, SlideOverPanel, StatusBadge, useCrmMoney } from './CrmUi';

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export default function DashboardClient({ initialDb }: { initialDb: CrmDatabase }) {
  const { formatMoney: formatAED } = useCrmMoney();
  const [db, setDb] = useState<CrmDatabase>(initialDb);
  const [activeStat, setActiveStat] = useState(0);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [panelDeal, setPanelDeal] = useState<CrmDeal | null>(null);
  const [panelStatus, setPanelStatus] = useState<DealStatus>('New Request');
  const [panelPayment, setPanelPayment] = useState<CrmDeal['paymentStatus']>('Unpaid');
  const [saving, setSaving] = useState(false);

  const weekOrders = useMemo(() => {
    const cutoff = Date.now() - 7 * 24 * 60 * 60 * 1000;
    return db.deals.filter((d) => new Date(d.createdAt).getTime() >= cutoff).length;
  }, [db.deals]);

  const stats = useMemo(() => {
    const valid = db.deals.filter((d) => d.status !== 'Cancelled');
    const totalAED = valid.reduce((s, d) => s + d.dealValueAED, 0);
    const confirmed = db.deals.filter((d) => d.status === 'Confirmed' || d.status === 'Completed').length;
    const pending = db.deals.filter((d) => d.status === 'New Request' || d.status === 'Slot Check').length;
    const openLeads = db.leads.filter((l) => l.status !== 'Converted' && l.status !== 'Lost').length;
    return [
      { label: 'Total Bookings', value: String(db.deals.length), icon: <ShoppingBag size={20} strokeWidth={1.7} /> },
      { label: 'Revenue', value: formatAED(totalAED), icon: <Banknote size={20} strokeWidth={1.7} /> },
      { label: 'Confirmed', value: String(confirmed), icon: <Check size={20} strokeWidth={1.7} /> },
      { label: 'Guests', value: String(db.contacts.length), icon: <Users size={20} strokeWidth={1.7} /> },
      { label: 'Pending', value: String(pending), icon: <Clock size={20} strokeWidth={1.7} /> },
      { label: 'Open Leads', value: String(openLeads), icon: <AlertCircle size={20} strokeWidth={1.7} /> },
    ];
  }, [db]);

  const monthlyChart = useMemo(() => {
    const bookings = new Array(12).fill(0);
    const paid = new Array(12).fill(0);
    const year = new Date().getFullYear();
    for (const d of db.deals) {
      const dt = new Date(d.bookingDate || d.createdAt);
      if (Number.isNaN(dt.getTime()) || dt.getFullYear() !== year) continue;
      const m = dt.getMonth();
      bookings[m] += 1;
      if (d.paymentStatus === 'Paid' || d.status === 'Confirmed' || d.status === 'Completed') {
        paid[m] += 1;
      }
    }
    const max = Math.max(1, ...bookings, ...paid);
    return { bookings, paid, max };
  }, [db.deals]);

  const pendingOrders = useMemo(
    () => db.deals.filter((d) => d.status === 'New Request' || d.status === 'Slot Check').slice(0, 6),
    [db.deals],
  );

  const filteredDeals = useMemo(() => {
    const q = search.trim().toLowerCase();
    return db.deals.filter((d) => {
      if (statusFilter && d.status !== statusFilter) return false;
      if (q && !`${d.reference ?? ''} ${d.id} ${d.contactName} ${d.phone} ${d.title}`.toLowerCase().includes(q)) {
        return false;
      }
      return true;
    });
  }, [db.deals, search, statusFilter]);

  const openPanel = (deal: CrmDeal) => {
    setPanelDeal(deal);
    setPanelStatus(deal.status);
    setPanelPayment(deal.paymentStatus);
  };

  const savePanel = async () => {
    if (!panelDeal) return;
    setSaving(true);
    try {
      const res = await fetch(`/api/crm/deals/${panelDeal.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: panelStatus, paymentStatus: panelPayment }),
      });
      if (res.ok) {
        const { deal } = await res.json();
        setDb((prev) => ({
          ...prev,
          deals: prev.deals.map((d) => (d.id === deal.id ? deal : d)),
        }));
        setPanelDeal(null);
      }
    } finally {
      setSaving(false);
    }
  };

  const exportCsv = () => {
    const head = ['Reference', 'Guest', 'Phone', 'Activity', 'Centre', 'Date', 'Total AED', 'Status', 'Payment'];
    const rows = filteredDeals.map((d) => [
      d.reference || d.id,
      d.contactName,
      d.phone,
      d.items.map((i) => i.activityName).join('; '),
      d.centre,
      d.bookingDate,
      d.dealValueAED,
      d.status,
      d.paymentStatus,
    ]);
    const csv = [head, ...rows]
      .map((line) => line.map((v) => `"${String(v ?? '').replace(/"/g, '""')}"`).join(','))
      .join('\n');
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv' }));
    a.download = 'wateradventure-bookings.csv';
    a.click();
  };

  return (
    <div className="grid gap-5">
      <div className="hidden items-center justify-between lg:flex">
        <h1 className="font-sans text-[22px] font-semibold text-[#111111]">Dashboard</h1>
        <Link
          href="/deals"
          className="rounded-[10px] bg-[#111111] px-4 py-2 text-[13px] font-medium text-white hover:bg-[#333333]"
        >
          Open Pipeline
        </Link>
      </div>

      {/* Quick Stats Card */}
      <section className="rounded-[18px] border border-[#ECECEC] bg-white p-6">
        <h2 className="font-sans text-[20px] font-semibold text-[#111111]">Quick Stats</h2>
        <p className="mb-4 mt-1 text-[#8A8A8A]">{weekOrders} new booking requests in the last 7 days</p>
        <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-3 xl:grid-cols-6">
          {stats.map((s, i) => {
            const on = activeStat === i;
            return (
              <button
                key={s.label}
                type="button"
                onClick={() => setActiveStat(i)}
                className={`rounded-[16px] border p-4 text-left transition ${
                  on ? 'border-[#BDBDBD]' : 'border-[#ECECEC] hover:border-[#CFCFCF]'
                }`}
              >
                <span
                  className={`mb-3.5 grid h-11 w-11 place-items-center rounded-full transition ${
                    on ? 'bg-[#111111] text-white' : 'bg-[#F4F4F4] text-[#111111]'
                  }`}
                >
                  {s.icon}
                </span>
                <div className="text-[24px] font-semibold leading-tight text-[#111111]">{s.value}</div>
                <div className="mt-0.5 text-[13px] text-[#8A8A8A]">{s.label}</div>
              </button>
            );
          })}
        </div>
      </section>

      {/* 2:1 Statistics & Pending Requests */}
      <div className="grid gap-5 lg:grid-cols-[2fr_1fr]">
        <section className="rounded-[18px] border border-[#ECECEC] bg-white p-6">
          <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
            <h3 className="font-sans text-[17px] font-semibold text-[#111111]">
              Statistics {new Date().getFullYear()}
            </h3>
            <div className="flex items-center gap-3 text-[13px] text-[#8A8A8A]">
              <span className="inline-flex items-center gap-1.5">
                <i className="inline-block h-2.5 w-2.5 rounded-full bg-[#111111]" />
                Bookings
              </span>
              <span className="inline-flex items-center gap-1.5">
                <i className="inline-block h-2.5 w-2.5 rounded-full bg-[#DCDCDC]" />
                Confirmed / Paid
              </span>
            </div>
          </div>

          <div className="grid h-[240px] grid-cols-12 gap-1.5">
            {MONTHS.map((m, i) => (
              <div key={m} className="group relative flex h-full flex-col items-center">
                <div className="flex w-full flex-1 items-end justify-center gap-1">
                  <span
                    className="w-1.5 rounded-md bg-[#111111] sm:w-3"
                    style={{
                      height: `${Math.max(3, Math.round((monthlyChart.bookings[i] / monthlyChart.max) * 100))}%`,
                    }}
                  />
                  <span
                    className="w-1.5 rounded-md bg-[#DCDCDC] sm:w-3"
                    style={{
                      height: `${Math.max(3, Math.round((monthlyChart.paid[i] / monthlyChart.max) * 100))}%`,
                    }}
                  />
                </div>
                <div className="mt-2 text-[13px] text-[#8A8A8A]">{m}</div>
                <div className="pointer-events-none absolute top-0 z-10 whitespace-nowrap rounded-[10px] bg-[#111111] px-2.5 py-1.5 text-[12px] text-white opacity-0 transition group-hover:opacity-100">
                  {monthlyChart.bookings[i]} bookings · {monthlyChart.paid[i]} confirmed
                </div>
              </div>
            ))}
          </div>
        </section>

        <section className="rounded-[18px] border border-[#ECECEC] bg-white p-6">
          <div className="mb-4 flex items-center justify-between gap-2">
            <h3 className="font-sans text-[17px] font-semibold text-[#111111]">Pending Requests</h3>
            <Link href="/deals" className="text-[13px] text-[#8A8A8A] hover:text-[#111111]">
              See all
            </Link>
          </div>
          {pendingOrders.length === 0 ? (
            <div className="py-10 text-center text-[#8A8A8A]">No pending requests</div>
          ) : (
            <div className="divide-y divide-[#ECECEC]">
              {pendingOrders.map((o) => (
                <button
                  key={o.id}
                  type="button"
                  onClick={() => openPanel(o)}
                  className="flex w-full items-center gap-3 py-2.5 text-left hover:bg-[#FAFAFA]"
                >
                  <Avatar name={o.contactName} size="md" />
                  <span className="min-w-0 flex-1">
                    <b className="block truncate font-semibold text-[#111111]">{o.contactName}</b>
                    <small className="block truncate text-[13px] text-[#8A8A8A]">
                      {o.reference || o.id} · {formatAED(o.dealValueAED)}
                    </small>
                  </span>
                  <span className="rounded-lg bg-[#F4F4F4] px-3 py-1 text-[13px] text-[#444444]">
                    {o.status}
                  </span>
                </button>
              ))}
            </div>
          )}
        </section>
      </div>

      {/* Manage Bookings Table */}
      <section className="rounded-[18px] border border-[#ECECEC] bg-white p-6">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <h3 className="font-sans text-[17px] font-semibold text-[#111111]">Manage Bookings</h3>
          <div className="flex flex-wrap items-center gap-2.5">
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search guest, phone, ref"
              className="rounded-[10px] border border-[#ECECEC] bg-white px-3 py-2 text-[13px] focus:border-[#BDBDBD] focus:outline-none"
            />
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="rounded-[10px] border border-[#ECECEC] bg-white px-3 py-2 text-[13px] focus:border-[#BDBDBD] focus:outline-none"
            >
              <option value="">Status</option>
              {DEAL_STATUSES.map((s) => (
                <option key={s.value} value={s.value}>
                  {s.label}
                </option>
              ))}
            </select>
            <button
              type="button"
              onClick={exportCsv}
              className="rounded-[10px] bg-[#111111] px-4 py-2 text-[13px] font-medium text-white hover:bg-[#333333]"
            >
              Export
            </button>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left">
            <thead>
              <tr className="border-b border-[#ECECEC] bg-[#FAFAFA] text-[#8A8A8A]">
                <th className="whitespace-nowrap px-3 py-2.5 font-medium">Reference</th>
                <th className="whitespace-nowrap px-3 py-2.5 font-medium">Customer</th>
                <th className="whitespace-nowrap px-3 py-2.5 font-medium">Activity</th>
                <th className="whitespace-nowrap px-3 py-2.5 font-medium">Total</th>
                <th className="whitespace-nowrap px-3 py-2.5 font-medium">Date</th>
                <th className="whitespace-nowrap px-3 py-2.5 font-medium">Status</th>
                <th className="whitespace-nowrap px-3 py-2.5 font-medium">Paid</th>
              </tr>
            </thead>
            <tbody>
              {filteredDeals.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-7 text-center text-[#8A8A8A]">
                    No bookings yet
                  </td>
                </tr>
              ) : (
                filteredDeals.slice(0, 10).map((d) => (
                  <tr
                    key={d.id}
                    onClick={() => openPanel(d)}
                    className="cursor-pointer border-b border-[#ECECEC] hover:bg-[#FAFAFA]"
                  >
                    <td className="whitespace-nowrap px-3 py-3.5 font-mono text-[13px]">{d.reference || d.id}</td>
                    <td className="whitespace-nowrap px-3 py-3.5 font-medium text-[#111111]">{d.contactName}</td>
                    <td className="whitespace-nowrap px-3 py-3.5 text-[#555555]">
                      {d.items[0]?.activityName ?? d.title}
                    </td>
                    <td className="whitespace-nowrap px-3 py-3.5 font-medium text-[#111111]">
                      {formatAED(d.dealValueAED)}
                    </td>
                    <td className="whitespace-nowrap px-3 py-3.5 text-[#555555]">{formatShortDate(d.bookingDate)}</td>
                    <td className="whitespace-nowrap px-3 py-3.5">
                      <StatusBadge kind="deal" status={d.status} />
                    </td>
                    <td className="whitespace-nowrap px-3 py-3.5">
                      <span className="inline-block rounded-lg bg-[#F4F4F4] px-3 py-1 text-[13px] text-[#444444]">
                        {d.paymentStatus}
                      </span>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>

      <SlideOverPanel
        open={Boolean(panelDeal)}
        onClose={() => setPanelDeal(null)}
        title={panelDeal?.reference || panelDeal?.id || ''}
      >
        {panelDeal && (
          <>
            <dl className="grid grid-cols-[110px_1fr] gap-x-3 gap-y-2 text-[14px]">
              <dt className="text-[#8A8A8A]">Customer</dt>
              <dd className="font-medium text-[#111111]">{panelDeal.contactName}</dd>
              <dt className="text-[#8A8A8A]">Phone</dt>
              <dd>
                <a href={`tel:${panelDeal.phone}`} className="underline">
                  {panelDeal.phone || '—'}
                </a>
              </dd>
              <dt className="text-[#8A8A8A]">Email</dt>
              <dd className="break-all">{panelDeal.email || '—'}</dd>
              <dt className="text-[#8A8A8A]">Centre</dt>
              <dd>{panelDeal.centre === 'jbr-1' ? 'JBR Centre 1' : 'JBR Centre 2'}</dd>
              <dt className="text-[#8A8A8A]">Date</dt>
              <dd>
                {formatShortDate(panelDeal.bookingDate)} · {panelDeal.slot || panelDeal.timePref}
              </dd>
              <dt className="text-[#8A8A8A]">Notes</dt>
              <dd>{panelDeal.notes || '—'}</dd>
            </dl>

            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-left">
                <thead>
                  <tr className="border-b border-[#ECECEC] bg-[#FAFAFA] text-[#8A8A8A]">
                    <th className="px-3 py-2 font-medium">Activity</th>
                    <th className="px-3 py-2 font-medium">Guests</th>
                    <th className="px-3 py-2 font-medium">Amount</th>
                  </tr>
                </thead>
                <tbody>
                  {panelDeal.items.map((item, idx) => (
                    <tr key={idx} className="border-b border-[#ECECEC]">
                      <td className="px-3 py-2.5">{item.activityName}</td>
                      <td className="px-3 py-2.5">{item.guests}</td>
                      <td className="px-3 py-2.5">{formatAED(item.totalAED)}</td>
                    </tr>
                  ))}
                  <tr>
                    <td className="px-3 py-2.5 font-semibold">Total</td>
                    <td />
                    <td className="px-3 py-2.5 font-semibold">{formatAED(panelDeal.dealValueAED)}</td>
                  </tr>
                </tbody>
              </table>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <label className="grid gap-1.5">
                <span className="text-[13px] text-[#8A8A8A]">Status</span>
                <select
                  value={panelStatus}
                  onChange={(e) => setPanelStatus(e.target.value as DealStatus)}
                  className="rounded-[10px] border border-[#ECECEC] bg-white px-3 py-2 text-[14px]"
                >
                  {DEAL_STATUSES.map((s) => (
                    <option key={s.value} value={s.value}>
                      {s.label}
                    </option>
                  ))}
                </select>
              </label>
              <label className="grid gap-1.5">
                <span className="text-[13px] text-[#8A8A8A]">Payment</span>
                <select
                  value={panelPayment}
                  onChange={(e) => setPanelPayment(e.target.value as CrmDeal['paymentStatus'])}
                  className="rounded-[10px] border border-[#ECECEC] bg-white px-3 py-2 text-[14px]"
                >
                  <option value="Unpaid">Unpaid</option>
                  <option value="Link Sent">Link Sent</option>
                  <option value="Paid">Paid</option>
                </select>
              </label>
            </div>

            <div className="flex gap-2 pt-2">
              <button
                type="button"
                disabled={saving}
                onClick={savePanel}
                className="flex-1 rounded-[10px] bg-[#111111] px-4 py-2.5 font-medium text-white hover:bg-[#333333] disabled:opacity-50"
              >
                {saving ? 'Saving...' : 'Save'}
              </button>
              <Link
                href={`/deals/${panelDeal.id}`}
                className="rounded-[10px] bg-[#F4F4F4] px-4 py-2.5 font-medium text-[#1F1F1F] hover:bg-[#E9E9E9]"
              >
                Full Page
              </Link>
            </div>
          </>
        )}
      </SlideOverPanel>
    </div>
  );
}
