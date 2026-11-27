'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { Calendar, ChevronDown, ChevronRight, MapPin, Plus, Trash2, Users } from 'lucide-react';
import { DEAL_STATUSES, LOST_REASONS, type CrmDeal, type CrmUser, type DealStatus } from '@/lib/crm-types';
import {
  Avatar,
  CrmModal,
  formatShortDate,
  formatTimeAgo,
  StatusBadge,
  StatusDot,
  useCrmMoney,
  ViewModeSwitch,
  type ViewMode,
} from './CrmUi';

interface ActivityChoice {
  slug: string;
  name: string;
  centre: 'jbr-1' | 'jbr-2';
  options: { id: string; label: string; price: number }[];
}

export default function DealsClient({
  initialDeals,
  users,
  activitiesList,
}: {
  initialDeals: CrmDeal[];
  users: CrmUser[];
  activitiesList: ActivityChoice[];
}) {
  const { formatMoney: formatAED } = useCrmMoney();
  const [deals, setDeals] = useState<CrmDeal[]>(initialDeals);
  const [view, setView] = useState<ViewMode>('kanban');
  const [search, setSearch] = useState('');
  const [centreFilter, setCentreFilter] = useState<'all' | 'jbr-1' | 'jbr-2'>('all');
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [collapsedGroups, setCollapsedGroups] = useState<Set<string>>(new Set());
  const [dragId, setDragId] = useState<string | null>(null);

  const [createOpen, setCreateOpen] = useState(false);
  const [createBusy, setCreateBusy] = useState(false);
  const [form, setForm] = useState({
    contactName: '',
    email: '',
    phone: '',
    activitySlug: activitiesList[0]?.slug || 'jet-ski',
    optionId: activitiesList[0]?.options[0]?.id || '15',
    bookingDate: new Date().toISOString().slice(0, 10),
    timePref: 'morning',
    slot: '',
    guests: 2,
    status: 'New Request' as DealStatus,
    owner: users[0]?.name || 'Booking Desk Admin',
    source: 'Walk-in' as CrmDeal['source'],
    notes: '',
  });

  const [lostModal, setLostModal] = useState<{ dealId: string; reason: string } | null>(null);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return deals.filter((d) => {
      if (centreFilter !== 'all' && d.centre !== centreFilter) return false;
      if (
        q &&
        !`${d.id} ${d.reference ?? ''} ${d.title} ${d.contactName} ${d.email} ${d.phone}`
          .toLowerCase()
          .includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [deals, search, centreFilter]);

  const moveDealStatus = async (id: string, status: DealStatus, lostReason?: string) => {
    if (status === 'Cancelled' && !lostReason) {
      setLostModal({ dealId: id, reason: LOST_REASONS[0] });
      return;
    }
    setDeals((prev) => prev.map((d) => (d.id === id ? { ...d, status, lostReason } : d)));
    const res = await fetch(`/api/crm/deals/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status, ...(lostReason ? { lostReason } : {}) }),
    });
    if (res.ok) {
      const { deal } = await res.json();
      setDeals((prev) => prev.map((d) => (d.id === id ? deal : d)));
    }
  };

  const handleBulkDelete = async () => {
    if (!selected.size) return;
    const ids = Array.from(selected);
    const res = await fetch('/api/crm/deals', {
      method: 'DELETE',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ids }),
    });
    if (res.ok) {
      setDeals((prev) => prev.filter((d) => !selected.has(d.id)));
      setSelected(new Set());
    }
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.contactName.trim()) return;
    setCreateBusy(true);
    try {
      const res = await fetch('/api/crm/deals', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      });
      if (res.ok) {
        const { deal } = await res.json();
        setDeals((prev) => [deal, ...prev]);
        setCreateOpen(false);
        setForm((f) => ({ ...f, contactName: '', email: '', phone: '', notes: '', slot: '' }));
      }
    } finally {
      setCreateBusy(false);
    }
  };

  const chosenAct = activitiesList.find((a) => a.slug === form.activitySlug) ?? activitiesList[0];

  return (
    <div className="grid gap-5">
      <div className="hidden items-center justify-between lg:flex">
        <div className="flex items-center gap-3">
          <h1 className="font-sans text-[22px] font-semibold text-[#111111]">Deals</h1>
          <span className="rounded-lg bg-white px-2.5 py-0.5 text-[13px] font-medium text-[#8A8A8A] ring-1 ring-[#ECECEC]">
            {filtered.length}
          </span>
        </div>
        <button
          type="button"
          onClick={() => {
            setForm((f) => ({ ...f, status: 'New Request' }));
            setCreateOpen(true);
          }}
          className="inline-flex items-center gap-1.5 rounded-[10px] bg-[#111111] px-4 py-2 text-[13px] font-medium text-white hover:bg-[#333333]"
        >
          <Plus size={15} />
          <span>Add Booking Deal</span>
        </button>
      </div>

      <section className="rounded-[18px] border border-[#ECECEC] bg-white p-6">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2.5">
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search guest, WAD-REQ, activity..."
              className="rounded-[10px] border border-[#ECECEC] bg-white px-3 py-2 text-[13px] focus:border-[#BDBDBD] focus:outline-none"
            />
            <select
              value={centreFilter}
              onChange={(e) => setCentreFilter(e.target.value as 'all' | 'jbr-1' | 'jbr-2')}
              className="rounded-[10px] border border-[#ECECEC] bg-white px-3 py-2 text-[13px] focus:border-[#BDBDBD] focus:outline-none"
            >
              <option value="all">All JBR Centres</option>
              <option value="jbr-1">Centre 1 · Opposite Starbucks</option>
              <option value="jbr-2">Centre 2 · Left of Flying Cup</option>
            </select>

            {selected.size > 0 && (
              <button
                type="button"
                onClick={handleBulkDelete}
                className="inline-flex items-center gap-1.5 rounded-[10px] bg-[#F4F4F4] px-3 py-2 text-[13px] font-medium text-[#111111] hover:bg-[#E9E9E9]"
              >
                <Trash2 size={14} />
                <span>Delete ({selected.size})</span>
              </button>
            )}
          </div>

          <div className="flex items-center gap-2">
            <ViewModeSwitch value={view} onChange={setView} />
            <button
              type="button"
              onClick={() => {
                setForm((f) => ({ ...f, status: 'New Request' }));
                setCreateOpen(true);
              }}
              className="inline-flex items-center gap-1.5 rounded-[10px] bg-[#111111] px-3.5 py-2 text-[13px] font-medium text-white lg:hidden"
            >
              <Plus size={14} />
              <span>Add</span>
            </button>
          </div>
        </div>

        {view === 'kanban' && (
          <div className="flex gap-3.5 overflow-x-auto pb-2">
            {DEAL_STATUSES.map((col) => {
              const rows = filtered.filter((d) => d.status === col.value);
              const sumAED = rows.reduce((s, r) => s + r.dealValueAED, 0);
              return (
                <div
                  key={col.value}
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={() => {
                    if (dragId) {
                      moveDealStatus(dragId, col.value);
                      setDragId(null);
                    }
                  }}
                  className="flex w-72 shrink-0 flex-col rounded-[16px] border border-[#ECECEC] bg-[#F7F7F7] p-2.5"
                >
                  <div className="flex items-center justify-between px-1.5 pb-2.5 pt-1">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 text-[13px] font-semibold text-[#111111]">
                        <StatusDot kind="deal" status={col.value} />
                        <span className="truncate">{col.label}</span>
                        <span className="rounded-md bg-white px-2 py-0.5 text-[11px] font-medium text-[#8A8A8A]">
                          {rows.length}
                        </span>
                      </div>
                      <div className="mt-0.5 pl-4 text-[12px] text-[#8A8A8A]">{formatAED(sumAED)}</div>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setForm((f) => ({ ...f, status: col.value }));
                        setCreateOpen(true);
                      }}
                      className="rounded-lg p-1 text-[#8A8A8A] hover:bg-white hover:text-[#111111]"
                    >
                      <Plus size={14} />
                    </button>
                  </div>

                  <div className="space-y-2">
                    {rows.map((deal) => (
                      <Link
                        key={deal.id}
                        href={`/deals/${deal.id}`}
                        draggable
                        onDragStart={() => setDragId(deal.id)}
                        className="block rounded-[12px] border border-[#ECECEC] bg-white p-3.5 transition hover:border-[#BDBDBD]"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <span className="font-semibold text-[#111111]">{deal.title}</span>
                          <span className="shrink-0 font-semibold text-[#111111]">
                            {formatAED(deal.dealValueAED)}
                          </span>
                        </div>
                        <div className="mt-1.5 flex flex-wrap items-center gap-2 text-[12px] text-[#8A8A8A]">
                          <span className="inline-flex items-center gap-1">
                            <Calendar size={12} />
                            {formatShortDate(deal.bookingDate)}
                          </span>
                          <span className="inline-flex items-center gap-1">
                            <Users size={12} />
                            {deal.guests}p
                          </span>
                          <span className="inline-flex items-center gap-1">
                            <MapPin size={12} />
                            {deal.centre === 'jbr-1' ? 'Centre 1' : 'Centre 2'}
                          </span>
                        </div>
                        <div className="mt-2.5 flex items-center justify-between border-t border-[#ECECEC] pt-2 text-[11px] text-[#8A8A8A]">
                          <span className="truncate font-mono">{deal.reference || deal.id}</span>
                          <span>{formatTimeAgo(deal.createdAt)}</span>
                        </div>
                      </Link>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {view === 'list' && (
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left">
              <thead>
                <tr className="border-b border-[#ECECEC] bg-[#FAFAFA] text-[#8A8A8A]">
                  <th className="w-9 px-3 py-2.5">
                    <input
                      type="checkbox"
                      aria-label="Select all deals"
                      checked={filtered.length > 0 && selected.size === filtered.length}
                      onChange={(e) =>
                        setSelected(e.target.checked ? new Set(filtered.map((d) => d.id)) : new Set())
                      }
                      className="h-4 w-4 accent-[#111111]"
                    />
                  </th>
                  <th className="whitespace-nowrap px-3 py-2.5 font-medium">Booking Deal</th>
                  <th className="whitespace-nowrap px-3 py-2.5 font-medium">Stage</th>
                  <th className="whitespace-nowrap px-3 py-2.5 font-medium">Session Date</th>
                  <th className="whitespace-nowrap px-3 py-2.5 font-medium">Centre</th>
                  <th className="whitespace-nowrap px-3 py-2.5 font-medium">Guests</th>
                  <th className="whitespace-nowrap px-3 py-2.5 text-right font-medium">Value</th>
                  <th className="whitespace-nowrap px-3 py-2.5 text-right font-medium">Created</th>
                </tr>
              </thead>
              <tbody>
                {filtered.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="py-10 text-center text-[#8A8A8A]">
                      No deals match your search.
                    </td>
                  </tr>
                ) : (
                  filtered.map((d) => (
                    <tr key={d.id} className="border-b border-[#ECECEC] hover:bg-[#FAFAFA]">
                      <td className="px-3 py-3.5">
                        <input
                          type="checkbox"
                          checked={selected.has(d.id)}
                          onChange={() =>
                            setSelected((prev) => {
                              const n = new Set(prev);
                              if (n.has(d.id)) n.delete(d.id);
                              else n.add(d.id);
                              return n;
                            })
                          }
                          aria-label={`Select ${d.title}`}
                          className="h-4 w-4 accent-[#111111]"
                        />
                      </td>
                      <td className="whitespace-nowrap px-3 py-3.5">
                        <Link href={`/deals/${d.id}`} className="flex items-center gap-3">
                          <Avatar name={d.contactName} size="sm" />
                          <div>
                            <div className="font-semibold text-[#111111]">{d.title}</div>
                            <div className="font-mono text-[12px] text-[#8A8A8A]">{d.reference || d.id}</div>
                          </div>
                        </Link>
                      </td>
                      <td className="whitespace-nowrap px-3 py-3.5">
                        <StatusBadge kind="deal" status={d.status} />
                      </td>
                      <td className="whitespace-nowrap px-3 py-3.5 text-[#555555]">
                        {formatShortDate(d.bookingDate)} · <span className="capitalize text-[#8A8A8A]">{d.timePref}</span>
                      </td>
                      <td className="whitespace-nowrap px-3 py-3.5 text-[#555555]">
                        {d.centre === 'jbr-1' ? 'JBR Centre 1' : 'JBR Centre 2'}
                      </td>
                      <td className="whitespace-nowrap px-3 py-3.5 text-[#555555]">{d.guests}</td>
                      <td className="whitespace-nowrap px-3 py-3.5 text-right font-semibold text-[#111111]">
                        {formatAED(d.dealValueAED)}
                      </td>
                      <td className="whitespace-nowrap px-3 py-3.5 text-right text-[#8A8A8A]">
                        {formatTimeAgo(d.createdAt)}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        )}

        {view === 'group' && (
          <div className="divide-y divide-[#ECECEC] overflow-hidden rounded-[14px] border border-[#ECECEC]">
            {DEAL_STATUSES.map((st) => {
              const rows = filtered.filter((d) => d.status === st.value);
              const isCollapsed = collapsedGroups.has(st.value);
              return (
                <div key={st.value}>
                  <button
                    type="button"
                    onClick={() =>
                      setCollapsedGroups((prev) => {
                        const n = new Set(prev);
                        if (n.has(st.value)) n.delete(st.value);
                        else n.add(st.value);
                        return n;
                      })
                    }
                    className="flex w-full items-center justify-between bg-[#FAFAFA] px-4 py-3 text-left font-semibold text-[#111111] hover:bg-[#F4F4F4]"
                  >
                    <div className="flex items-center gap-2.5">
                      {isCollapsed ? <ChevronRight size={15} /> : <ChevronDown size={15} />}
                      <StatusDot kind="deal" status={st.value} />
                      <span>{st.label}</span>
                      <span className="rounded-lg bg-[#ECECEC] px-2 py-0.5 text-[12px] font-medium text-[#555555]">
                        {rows.length}
                      </span>
                    </div>
                    <span className="text-[13px] font-semibold text-[#111111]">
                      {formatAED(rows.reduce((s, r) => s + r.dealValueAED, 0))}
                    </span>
                  </button>
                  {!isCollapsed && (
                    <div className="divide-y divide-[#ECECEC]">
                      {rows.map((d) => (
                        <Link
                          key={d.id}
                          href={`/deals/${d.id}`}
                          className="flex items-center justify-between px-6 py-3 hover:bg-[#FAFAFA]"
                        >
                          <div className="flex items-center gap-3">
                            <Avatar name={d.contactName} size="sm" />
                            <div>
                              <div className="font-semibold text-[#111111]">{d.title}</div>
                              <div className="text-[12px] text-[#8A8A8A]">
                                {formatShortDate(d.bookingDate)} · {d.guests} guests · {d.reference || d.id}
                              </div>
                            </div>
                          </div>
                          <span className="font-semibold text-[#111111]">{formatAED(d.dealValueAED)}</span>
                        </Link>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </section>

      <CrmModal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        title="Add Booking Deal"
        subtitle="Log a walk-in, phone, or concierge water sports booking"
      >
        <form onSubmit={handleCreate} className="grid gap-3.5 text-[14px]">
          <div>
            <label className="text-[13px] text-[#8A8A8A]">Guest Full Name *</label>
            <input
              required
              value={form.contactName}
              onChange={(e) => setForm({ ...form, contactName: e.target.value })}
              className="mt-1 w-full rounded-[10px] border border-[#ECECEC] px-3 py-2 focus:border-[#BDBDBD] focus:outline-none"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-[13px] text-[#8A8A8A]">Phone / WhatsApp</label>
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
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-[13px] text-[#8A8A8A]">Activity</label>
              <select
                value={form.activitySlug}
                onChange={(e) => {
                  const act = activitiesList.find((a) => a.slug === e.target.value);
                  setForm({
                    ...form,
                    activitySlug: e.target.value,
                    optionId: act?.options[0]?.id ?? '',
                  });
                }}
                className="mt-1 w-full rounded-[10px] border border-[#ECECEC] bg-white px-2.5 py-2"
              >
                {activitiesList.map((a) => (
                  <option key={a.slug} value={a.slug}>
                    {a.name} ({a.centre === 'jbr-1' ? 'Centre 1' : 'Centre 2'})
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="text-[13px] text-[#8A8A8A]">Package</label>
              <select
                value={form.optionId}
                onChange={(e) => setForm({ ...form, optionId: e.target.value })}
                className="mt-1 w-full rounded-[10px] border border-[#ECECEC] bg-white px-2.5 py-2"
              >
                {chosenAct?.options.map((o) => (
                  <option key={o.id} value={o.id}>
                    {o.label} ({formatAED(o.price)})
                  </option>
                ))}
              </select>
            </div>
          </div>
          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="text-[13px] text-[#8A8A8A]">Date</label>
              <input
                type="date"
                required
                value={form.bookingDate}
                onChange={(e) => setForm({ ...form, bookingDate: e.target.value })}
                className="mt-1 w-full rounded-[10px] border border-[#ECECEC] px-2.5 py-2"
              />
            </div>
            <div>
              <label className="text-[13px] text-[#8A8A8A]">Time Pref</label>
              <select
                value={form.timePref}
                onChange={(e) => setForm({ ...form, timePref: e.target.value })}
                className="mt-1 w-full rounded-[10px] border border-[#ECECEC] bg-white px-2 py-2"
              >
                <option value="morning">Morning</option>
                <option value="afternoon">Afternoon</option>
                <option value="sunset">Sunset</option>
                <option value="flexible">Flexible</option>
              </select>
            </div>
            <div>
              <label className="text-[13px] text-[#8A8A8A]">Guests</label>
              <input
                type="number"
                min={1}
                value={form.guests}
                onChange={(e) => setForm({ ...form, guests: Number(e.target.value) })}
                className="mt-1 w-full rounded-[10px] border border-[#ECECEC] px-3 py-2"
              />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-[13px] text-[#8A8A8A]">Stage</label>
              <select
                value={form.status}
                onChange={(e) => setForm({ ...form, status: e.target.value as DealStatus })}
                className="mt-1 w-full rounded-[10px] border border-[#ECECEC] bg-white px-2.5 py-2"
              >
                {DEAL_STATUSES.map((s) => (
                  <option key={s.value} value={s.value}>
                    {s.label}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="text-[13px] text-[#8A8A8A]">Source</label>
              <select
                value={form.source}
                onChange={(e) => setForm({ ...form, source: e.target.value as CrmDeal['source'] })}
                className="mt-1 w-full rounded-[10px] border border-[#ECECEC] bg-white px-2.5 py-2"
              >
                <option value="Walk-in">Walk-in (JBR Beach)</option>
                <option value="Manual">Phone / WhatsApp</option>
                <option value="Website Booking">Website Booking</option>
              </select>
            </div>
          </div>
          <div>
            <label className="text-[13px] text-[#8A8A8A]">Notes</label>
            <textarea
              rows={2}
              value={form.notes}
              onChange={(e) => setForm({ ...form, notes: e.target.value })}
              className="mt-1 w-full rounded-[10px] border border-[#ECECEC] p-2.5"
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setCreateOpen(false)}
              className="rounded-[10px] bg-[#F4F4F4] px-4 py-2 font-medium text-[#1F1F1F]"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={createBusy}
              className="rounded-[10px] bg-[#111111] px-4 py-2 font-medium text-white hover:bg-[#333333]"
            >
              {createBusy ? 'Saving...' : 'Create Deal'}
            </button>
          </div>
        </form>
      </CrmModal>

      <CrmModal
        open={Boolean(lostModal)}
        onClose={() => setLostModal(null)}
        title="Cancellation Reason"
        subtitle="Record why this booking deal was cancelled"
      >
        {lostModal && (
          <div className="space-y-4">
            <select
              value={lostModal.reason}
              onChange={(e) => setLostModal({ ...lostModal, reason: e.target.value })}
              className="w-full rounded-[10px] border border-[#ECECEC] bg-white px-3 py-2"
            >
              {LOST_REASONS.map((r) => (
                <option key={r} value={r}>
                  {r}
                </option>
              ))}
            </select>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setLostModal(null)}
                className="rounded-[10px] bg-[#F4F4F4] px-4 py-2 font-medium text-[#1F1F1F]"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  moveDealStatus(lostModal.dealId, 'Cancelled', lostModal.reason);
                  setLostModal(null);
                }}
                className="rounded-[10px] bg-[#111111] px-4 py-2 font-medium text-white hover:bg-[#333333]"
              >
                Confirm Cancelled
              </button>
            </div>
          </div>
        )}
      </CrmModal>
    </div>
  );
}
