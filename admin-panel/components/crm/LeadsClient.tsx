'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { ChevronDown, ChevronRight, Mail, Phone, Plus, Trash2 } from 'lucide-react';
import { LEAD_STATUSES, type CrmLead, type CrmUser, type LeadStatus } from '@/lib/crm-types';
import {
  Avatar,
  CrmModal,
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
  price: number;
}

export default function LeadsClient({
  initialLeads,
  users,
  activities,
}: {
  initialLeads: CrmLead[];
  users: CrmUser[];
  activities: ActivityChoice[];
}) {
  const { formatMoney: formatAED } = useCrmMoney();
  const [leads, setLeads] = useState<CrmLead[]>(initialLeads);
  const [view, setView] = useState<ViewMode>('list');
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [collapsedGroups, setCollapsedGroups] = useState<Set<string>>(new Set());
  const [dragId, setDragId] = useState<string | null>(null);
  const [createOpen, setCreateOpen] = useState(false);
  const [createBusy, setCreateBusy] = useState(false);
  const [form, setForm] = useState({
    firstName: '',
    lastName: '',
    email: '',
    phone: '',
    source: 'WhatsApp' as CrmLead['source'],
    status: 'New' as LeadStatus,
    owner: users[0]?.name || 'Booking Desk Admin',
    interestActivitySlug: 'jet-ski',
    preferredDate: new Date().toISOString().slice(0, 10),
    guests: 2,
    estimatedValueAED: 500,
    hotelOrLocation: '',
    notes: '',
  });

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return leads.filter((l) => {
      if (statusFilter !== 'all' && l.status !== statusFilter) return false;
      if (q && !`${l.id} ${l.fullName} ${l.email} ${l.phone} ${l.notes ?? ''}`.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [leads, search, statusFilter]);

  const toggleSelect = (id: string) => {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const handleBulkDelete = async () => {
    if (!selected.size) return;
    const ids = Array.from(selected);
    const res = await fetch('/api/crm/leads', {
      method: 'DELETE',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ids }),
    });
    if (res.ok) {
      setLeads((prev) => prev.filter((l) => !selected.has(l.id)));
      setSelected(new Set());
    }
  };

  const handleStatusChange = async (id: string, status: LeadStatus) => {
    setLeads((prev) => prev.map((l) => (l.id === id ? { ...l, status } : l)));
    const res = await fetch(`/api/crm/leads/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status }),
    });
    if (res.ok) {
      const { lead } = await res.json();
      setLeads((prev) => prev.map((l) => (l.id === id ? lead : l)));
    }
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.firstName.trim()) return;
    setCreateBusy(true);
    try {
      const res = await fetch('/api/crm/leads', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      });
      if (res.ok) {
        const { lead } = await res.json();
        setLeads((prev) => [lead, ...prev]);
        setCreateOpen(false);
        setForm((f) => ({ ...f, firstName: '', lastName: '', email: '', phone: '', hotelOrLocation: '', notes: '' }));
      }
    } finally {
      setCreateBusy(false);
    }
  };

  const activityName = (slug?: string) => activities.find((a) => a.slug === slug)?.name ?? slug ?? 'General Enquiry';

  return (
    <div className="grid gap-5">
      <div className="hidden items-center justify-between lg:flex">
        <div className="flex items-center gap-3">
          <h1 className="font-sans text-[22px] font-semibold text-[#111111]">Leads</h1>
          <span className="rounded-lg bg-white px-2.5 py-0.5 text-[13px] font-medium text-[#8A8A8A] ring-1 ring-[#ECECEC]">
            {filtered.length}
          </span>
        </div>
        <button
          type="button"
          onClick={() => {
            setForm((f) => ({ ...f, status: 'New' }));
            setCreateOpen(true);
          }}
          className="inline-flex items-center gap-1.5 rounded-[10px] bg-[#111111] px-4 py-2 text-[13px] font-medium text-white hover:bg-[#333333]"
        >
          <Plus size={15} />
          <span>Add Lead</span>
        </button>
      </div>

      <section className="rounded-[18px] border border-[#ECECEC] bg-white p-6">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2.5">
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search leads..."
              className="rounded-[10px] border border-[#ECECEC] bg-white px-3 py-2 text-[13px] focus:border-[#BDBDBD] focus:outline-none"
            />
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="rounded-[10px] border border-[#ECECEC] bg-white px-3 py-2 text-[13px] focus:border-[#BDBDBD] focus:outline-none"
            >
              <option value="all">All Statuses</option>
              {LEAD_STATUSES.map((s) => (
                <option key={s.value} value={s.value}>
                  {s.label}
                </option>
              ))}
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
                setForm((f) => ({ ...f, status: 'New' }));
                setCreateOpen(true);
              }}
              className="inline-flex items-center gap-1.5 rounded-[10px] bg-[#111111] px-3.5 py-2 text-[13px] font-medium text-white lg:hidden"
            >
              <Plus size={14} />
              <span>Add</span>
            </button>
          </div>
        </div>

        {view === 'list' && (
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left">
              <thead>
                <tr className="border-b border-[#ECECEC] bg-[#FAFAFA] text-[#8A8A8A]">
                  <th className="w-9 px-3 py-2.5">
                    <input
                      type="checkbox"
                      aria-label="Select all leads"
                      checked={filtered.length > 0 && selected.size === filtered.length}
                      onChange={(e) =>
                        setSelected(e.target.checked ? new Set(filtered.map((l) => l.id)) : new Set())
                      }
                      className="h-4 w-4 accent-[#111111]"
                    />
                  </th>
                  <th className="whitespace-nowrap px-3 py-2.5 font-medium">Name</th>
                  <th className="whitespace-nowrap px-3 py-2.5 font-medium">Status</th>
                  <th className="whitespace-nowrap px-3 py-2.5 font-medium">Interest</th>
                  <th className="whitespace-nowrap px-3 py-2.5 font-medium">Contact</th>
                  <th className="whitespace-nowrap px-3 py-2.5 font-medium">Source</th>
                  <th className="whitespace-nowrap px-3 py-2.5 text-right font-medium">Est. Value</th>
                  <th className="whitespace-nowrap px-3 py-2.5 text-right font-medium">Updated</th>
                </tr>
              </thead>
              <tbody>
                {filtered.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="py-10 text-center text-[#8A8A8A]">
                      No leads match your filter.
                    </td>
                  </tr>
                ) : (
                  filtered.map((lead) => (
                    <tr key={lead.id} className="border-b border-[#ECECEC] hover:bg-[#FAFAFA]">
                      <td className="px-3 py-3.5">
                        <input
                          type="checkbox"
                          checked={selected.has(lead.id)}
                          onChange={() => toggleSelect(lead.id)}
                          aria-label={`Select ${lead.fullName}`}
                          className="h-4 w-4 accent-[#111111]"
                        />
                      </td>
                      <td className="whitespace-nowrap px-3 py-3.5">
                        <Link href={`/leads/${lead.id}`} className="flex items-center gap-3">
                          <Avatar name={lead.fullName} size="sm" />
                          <div>
                            <div className="font-semibold text-[#111111]">{lead.fullName}</div>
                            <div className="text-[12px] text-[#8A8A8A]">{lead.id}</div>
                          </div>
                        </Link>
                      </td>
                      <td className="whitespace-nowrap px-3 py-3.5">
                        <StatusBadge kind="lead" status={lead.status} />
                      </td>
                      <td className="whitespace-nowrap px-3 py-3.5 text-[#555555]">
                        {activityName(lead.interestActivitySlug)}
                        {lead.guests ? <span className="ml-1 text-[#8A8A8A]">({lead.guests}p)</span> : null}
                      </td>
                      <td className="whitespace-nowrap px-3 py-3.5 text-[13px] text-[#555555]">
                        {lead.email && (
                          <div className="flex items-center gap-1.5">
                            <Mail size={12} className="text-[#8A8A8A]" />
                            {lead.email}
                          </div>
                        )}
                        {lead.phone && (
                          <div className="flex items-center gap-1.5">
                            <Phone size={12} className="text-[#8A8A8A]" />
                            {lead.phone}
                          </div>
                        )}
                      </td>
                      <td className="whitespace-nowrap px-3 py-3.5 text-[#555555]">{lead.source}</td>
                      <td className="whitespace-nowrap px-3 py-3.5 text-right font-semibold text-[#111111]">
                        {lead.estimatedValueAED ? formatAED(lead.estimatedValueAED) : '—'}
                      </td>
                      <td className="whitespace-nowrap px-3 py-3.5 text-right text-[#8A8A8A]">
                        {formatTimeAgo(lead.updatedAt)}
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
            {LEAD_STATUSES.map((st) => {
              const rows = filtered.filter((l) => l.status === st.value);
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
                      <StatusDot kind="lead" status={st.value} />
                      <span>{st.label}</span>
                      <span className="rounded-lg bg-[#ECECEC] px-2 py-0.5 text-[12px] font-medium text-[#555555]">
                        {rows.length}
                      </span>
                    </div>
                    <span className="text-[13px] text-[#555555]">
                      {formatAED(rows.reduce((s, r) => s + r.estimatedValueAED, 0))}
                    </span>
                  </button>
                  {!isCollapsed && (
                    <div className="divide-y divide-[#ECECEC]">
                      {rows.length === 0 ? (
                        <div className="px-10 py-3 text-[13px] text-[#8A8A8A]">No leads in {st.label}</div>
                      ) : (
                        rows.map((lead) => (
                          <Link
                            key={lead.id}
                            href={`/leads/${lead.id}`}
                            className="flex items-center justify-between px-6 py-3 hover:bg-[#FAFAFA]"
                          >
                            <div className="flex items-center gap-3">
                              <Avatar name={lead.fullName} size="sm" />
                              <div>
                                <div className="font-semibold text-[#111111]">{lead.fullName}</div>
                                <div className="text-[12px] text-[#8A8A8A]">
                                  {lead.source} · {lead.email || lead.phone}
                                </div>
                              </div>
                            </div>
                            <div className="flex items-center gap-5">
                              <span className="font-medium text-[#111111]">
                                {lead.estimatedValueAED ? formatAED(lead.estimatedValueAED) : '—'}
                              </span>
                              <span className="text-[13px] text-[#8A8A8A]">{formatTimeAgo(lead.updatedAt)}</span>
                            </div>
                          </Link>
                        ))
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}

        {view === 'kanban' && (
          <div className="flex gap-3.5 overflow-x-auto pb-2">
            {LEAD_STATUSES.map((col) => {
              const rows = filtered.filter((l) => l.status === col.value);
              return (
                <div
                  key={col.value}
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={() => {
                    if (dragId) {
                      handleStatusChange(dragId, col.value);
                      setDragId(null);
                    }
                  }}
                  className="flex w-72 shrink-0 flex-col rounded-[16px] border border-[#ECECEC] bg-[#F7F7F7] p-2.5"
                >
                  <div className="flex items-center justify-between px-1.5 pb-2.5 pt-1">
                    <div className="flex items-center gap-2 text-[13px] font-semibold text-[#111111]">
                      <StatusDot kind="lead" status={col.value} />
                      <span>{col.label}</span>
                      <span className="rounded-md bg-white px-2 py-0.5 text-[11px] font-medium text-[#8A8A8A]">
                        {rows.length}
                      </span>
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
                    {rows.map((lead) => (
                      <Link
                        key={lead.id}
                        href={`/leads/${lead.id}`}
                        draggable
                        onDragStart={() => setDragId(lead.id)}
                        className="block rounded-[12px] border border-[#ECECEC] bg-white p-3.5 transition hover:border-[#BDBDBD]"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <span className="font-semibold text-[#111111]">{lead.fullName}</span>
                          {lead.estimatedValueAED > 0 && (
                            <span className="shrink-0 text-[12px] font-semibold text-[#111111]">
                              {formatAED(lead.estimatedValueAED)}
                            </span>
                          )}
                        </div>
                        <div className="mt-1 text-[12px] text-[#8A8A8A]">
                          {activityName(lead.interestActivitySlug)} · {lead.source}
                        </div>
                        {lead.notes && (
                          <p className="mt-1.5 line-clamp-2 text-[12px] text-[#555555]">{lead.notes}</p>
                        )}
                        <div className="mt-2.5 flex items-center justify-between border-t border-[#ECECEC] pt-2 text-[11px] text-[#8A8A8A]">
                          <span>{lead.owner.split(' ')[0]}</span>
                          <span>{formatTimeAgo(lead.updatedAt)}</span>
                        </div>
                      </Link>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      <CrmModal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        title="Add Lead"
        subtitle="Log an enquiry from WhatsApp, walk-in, phone, or website"
      >
        <form onSubmit={handleCreate} className="grid gap-3.5 text-[14px]">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-[13px] text-[#8A8A8A]">First Name *</label>
              <input
                required
                value={form.firstName}
                onChange={(e) => setForm({ ...form, firstName: e.target.value })}
                className="mt-1 w-full rounded-[10px] border border-[#ECECEC] px-3 py-2 focus:border-[#BDBDBD] focus:outline-none"
              />
            </div>
            <div>
              <label className="text-[13px] text-[#8A8A8A]">Last Name</label>
              <input
                value={form.lastName}
                onChange={(e) => setForm({ ...form, lastName: e.target.value })}
                className="mt-1 w-full rounded-[10px] border border-[#ECECEC] px-3 py-2 focus:border-[#BDBDBD] focus:outline-none"
              />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-[13px] text-[#8A8A8A]">Email</label>
              <input
                type="email"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                className="mt-1 w-full rounded-[10px] border border-[#ECECEC] px-3 py-2 focus:border-[#BDBDBD] focus:outline-none"
              />
            </div>
            <div>
              <label className="text-[13px] text-[#8A8A8A]">Phone / WhatsApp</label>
              <input
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                placeholder="+971 50 ..."
                className="mt-1 w-full rounded-[10px] border border-[#ECECEC] px-3 py-2 focus:border-[#BDBDBD] focus:outline-none"
              />
            </div>
          </div>
          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="text-[13px] text-[#8A8A8A]">Source</label>
              <select
                value={form.source}
                onChange={(e) => setForm({ ...form, source: e.target.value as CrmLead['source'] })}
                className="mt-1 w-full rounded-[10px] border border-[#ECECEC] bg-white px-2.5 py-2"
              >
                <option value="WhatsApp">WhatsApp</option>
                <option value="Walk-in JBR">Walk-in JBR</option>
                <option value="Website Contact">Website Contact</option>
                <option value="Phone">Phone</option>
                <option value="Manual">Manual</option>
              </select>
            </div>
            <div>
              <label className="text-[13px] text-[#8A8A8A]">Status</label>
              <select
                value={form.status}
                onChange={(e) => setForm({ ...form, status: e.target.value as LeadStatus })}
                className="mt-1 w-full rounded-[10px] border border-[#ECECEC] bg-white px-2.5 py-2"
              >
                {LEAD_STATUSES.map((s) => (
                  <option key={s.value} value={s.value}>
                    {s.label}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="text-[13px] text-[#8A8A8A]">Est. AED</label>
              <input
                type="number"
                min={0}
                value={form.estimatedValueAED}
                onChange={(e) => setForm({ ...form, estimatedValueAED: Number(e.target.value) })}
                className="mt-1 w-full rounded-[10px] border border-[#ECECEC] px-3 py-2"
              />
            </div>
          </div>
          <div className="grid grid-cols-3 gap-3">
            <div className="col-span-2">
              <label className="text-[13px] text-[#8A8A8A]">Activity Interest</label>
              <select
                value={form.interestActivitySlug}
                onChange={(e) => {
                  const act = activities.find((a) => a.slug === e.target.value);
                  setForm({
                    ...form,
                    interestActivitySlug: e.target.value,
                    estimatedValueAED: act ? act.price * form.guests : form.estimatedValueAED,
                  });
                }}
                className="mt-1 w-full rounded-[10px] border border-[#ECECEC] bg-white px-2.5 py-2"
              >
                {activities.map((a) => (
                  <option key={a.slug} value={a.slug}>
                    {a.name} (from AED {a.price})
                  </option>
                ))}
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
          <div>
            <label className="text-[13px] text-[#8A8A8A]">Notes</label>
            <textarea
              rows={3}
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
              {createBusy ? 'Saving...' : 'Save Lead'}
            </button>
          </div>
        </form>
      </CrmModal>
    </div>
  );
}
