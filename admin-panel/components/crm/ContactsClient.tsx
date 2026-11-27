'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { Mail, Phone, Plus } from 'lucide-react';
import type { CrmContact, CrmDeal } from '@/lib/crm-types';
import { Avatar, CrmModal, formatTimeAgo, useCrmMoney } from './CrmUi';

export default function ContactsClient({
  initialContacts,
  deals,
}: {
  initialContacts: CrmContact[];
  deals: CrmDeal[];
}) {
  const { formatMoney: formatAED } = useCrmMoney();
  const [contacts, setContacts] = useState<CrmContact[]>(initialContacts);
  const [search, setSearch] = useState('');
  const [createOpen, setCreateOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [form, setForm] = useState({
    fullName: '',
    email: '',
    phone: '',
    country: 'United Arab Emirates',
    city: 'Dubai',
    address: '',
    idType: 'Tourist (Original Passport)',
    notes: '',
  });

  const statsByContact = useMemo(() => {
    const map = new Map<string, { count: number; totalAED: number }>();
    for (const d of deals) {
      if (d.status === 'Cancelled') continue;
      const cur = map.get(d.contactId) ?? { count: 0, totalAED: 0 };
      cur.count += 1;
      cur.totalAED += d.dealValueAED;
      map.set(d.contactId, cur);
    }
    return map;
  }, [deals]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return contacts.filter((c) =>
      q ? `${c.id} ${c.fullName} ${c.email} ${c.phone} ${c.address ?? ''}`.toLowerCase().includes(q) : true,
    );
  }, [contacts, search]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.fullName.trim()) return;
    setBusy(true);
    try {
      const res = await fetch('/api/crm/contacts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      });
      if (res.ok) {
        const { contact } = await res.json();
        setContacts((prev) => {
          const exists = prev.some((c) => c.id === contact.id);
          return exists ? prev.map((c) => (c.id === contact.id ? contact : c)) : [contact, ...prev];
        });
        setCreateOpen(false);
        setForm({
          fullName: '',
          email: '',
          phone: '',
          country: 'United Arab Emirates',
          city: 'Dubai',
          address: '',
          idType: 'Tourist (Original Passport)',
          notes: '',
        });
      }
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="grid gap-5">
      <div className="hidden items-center justify-between lg:flex">
        <div className="flex items-center gap-3">
          <h1 className="font-sans text-[22px] font-semibold text-[#111111]">Contacts</h1>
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
          <span>Add Contact</span>
        </button>
      </div>

      <section className="rounded-[18px] border border-[#ECECEC] bg-white p-6">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search guests by name, phone, email, hotel..."
            className="w-full max-w-xs rounded-[10px] border border-[#ECECEC] bg-white px-3 py-2 text-[13px] focus:border-[#BDBDBD] focus:outline-none"
          />
          <button
            type="button"
            onClick={() => setCreateOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-[10px] bg-[#111111] px-3.5 py-2 text-[13px] font-medium text-white lg:hidden"
          >
            <Plus size={14} />
            <span>Add</span>
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left">
            <thead>
              <tr className="border-b border-[#ECECEC] bg-[#FAFAFA] text-[#8A8A8A]">
                <th className="whitespace-nowrap px-3 py-2.5 font-medium">Guest</th>
                <th className="whitespace-nowrap px-3 py-2.5 font-medium">Email &amp; Phone</th>
                <th className="whitespace-nowrap px-3 py-2.5 font-medium">ID / Location</th>
                <th className="whitespace-nowrap px-3 py-2.5 text-right font-medium">Bookings</th>
                <th className="whitespace-nowrap px-3 py-2.5 text-right font-medium">Lifetime Spend</th>
                <th className="whitespace-nowrap px-3 py-2.5 text-right font-medium">Updated</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((c) => {
                const st = statsByContact.get(c.id) ?? { count: 0, totalAED: 0 };
                return (
                  <tr key={c.id} className="border-b border-[#ECECEC] hover:bg-[#FAFAFA]">
                    <td className="whitespace-nowrap px-3 py-3.5">
                      <Link href={`/contacts/${c.id}`} className="flex items-center gap-3">
                        <Avatar name={c.fullName} size="sm" />
                        <div>
                          <div className="flex items-center gap-2 font-semibold text-[#111111]">
                            <span>{c.fullName}</span>
                            {st.count > 1 && (
                              <span className="rounded-lg bg-[#111111] px-2 py-0.5 text-[11px] font-medium text-white">
                                Repeat
                              </span>
                            )}
                          </div>
                          <div className="font-mono text-[12px] text-[#8A8A8A]">{c.id}</div>
                        </div>
                      </Link>
                    </td>
                    <td className="whitespace-nowrap px-3 py-3.5 text-[13px] text-[#555555]">
                      {c.email && (
                        <div className="flex items-center gap-1.5">
                          <Mail size={12} className="text-[#8A8A8A]" />
                          {c.email}
                        </div>
                      )}
                      {c.phone && (
                        <div className="flex items-center gap-1.5">
                          <Phone size={12} className="text-[#8A8A8A]" />
                          {c.phone}
                        </div>
                      )}
                    </td>
                    <td className="whitespace-nowrap px-3 py-3.5 text-[#555555]">
                      <div>{c.idType || '—'}</div>
                      {c.address && <div className="text-[12px] text-[#8A8A8A]">{c.address}</div>}
                    </td>
                    <td className="whitespace-nowrap px-3 py-3.5 text-right font-medium text-[#111111]">
                      {st.count}
                    </td>
                    <td className="whitespace-nowrap px-3 py-3.5 text-right font-semibold text-[#111111]">
                      {formatAED(st.totalAED)}
                    </td>
                    <td className="whitespace-nowrap px-3 py-3.5 text-right text-[#8A8A8A]">
                      {formatTimeAgo(c.updatedAt)}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      <CrmModal open={createOpen} onClose={() => setCreateOpen(false)} title="Add Contact">
        <form onSubmit={handleCreate} className="grid gap-3.5 text-[14px]">
          <div>
            <label className="text-[13px] text-[#8A8A8A]">Full Name *</label>
            <input
              required
              value={form.fullName}
              onChange={(e) => setForm({ ...form, fullName: e.target.value })}
              className="mt-1 w-full rounded-[10px] border border-[#ECECEC] px-3 py-2"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-[13px] text-[#8A8A8A]">Email</label>
              <input
                type="email"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                className="mt-1 w-full rounded-[10px] border border-[#ECECEC] px-3 py-2"
              />
            </div>
            <div>
              <label className="text-[13px] text-[#8A8A8A]">Phone</label>
              <input
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                className="mt-1 w-full rounded-[10px] border border-[#ECECEC] px-3 py-2"
              />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-[13px] text-[#8A8A8A]">ID Type</label>
              <select
                value={form.idType}
                onChange={(e) => setForm({ ...form, idType: e.target.value })}
                className="mt-1 w-full rounded-[10px] border border-[#ECECEC] bg-white px-2.5 py-2"
              >
                <option value="Tourist (Original Passport)">Tourist (Original Passport)</option>
                <option value="UAE Resident (Emirates ID)">UAE Resident (Emirates ID)</option>
              </select>
            </div>
            <div>
              <label className="text-[13px] text-[#8A8A8A]">Hotel / Address</label>
              <input
                value={form.address}
                onChange={(e) => setForm({ ...form, address: e.target.value })}
                className="mt-1 w-full rounded-[10px] border border-[#ECECEC] px-3 py-2"
              />
            </div>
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
              disabled={busy}
              className="rounded-[10px] bg-[#111111] px-4 py-2 font-medium text-white hover:bg-[#333333]"
            >
              {busy ? 'Saving...' : 'Save Contact'}
            </button>
          </div>
        </form>
      </CrmModal>
    </div>
  );
}
