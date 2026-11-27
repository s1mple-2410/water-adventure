'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { Mail, MessageCircle, Phone } from 'lucide-react';
import type { CrmContact, CrmDeal } from '@/lib/crm-types';
import { Avatar, buildWhatsappUrl, formatShortDate, StatusBadge, useCrmMoney } from './CrmUi';

export default function ContactDetailClient({
  initialContact,
  deals,
}: {
  initialContact: CrmContact;
  deals: CrmDeal[];
}) {
  const { formatMoney: formatAED } = useCrmMoney();
  const [contact, setContact] = useState<CrmContact>(initialContact);
  const [saving, setSaving] = useState(false);

  const lifetimeSpend = deals
    .filter((d) => d.status !== 'Cancelled')
    .reduce((s, d) => s + d.dealValueAED, 0);

  const patchContact = async (patch: Partial<CrmContact>) => {
    setSaving(true);
    try {
      const res = await fetch(`/api/crm/contacts/${contact.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(patch),
      });
      if (res.ok) {
        const { contact: updated } = await res.json();
        setContact(updated);
      }
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="grid gap-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2 text-[14px]">
          <Link href="/contacts" className="text-[#8A8A8A] hover:text-[#111111]">
            Contacts
          </Link>
          <span className="text-[#BDBDBD]">/</span>
          <h1 className="font-sans text-[20px] font-semibold text-[#111111]">{contact.fullName}</h1>
          <span className="font-mono text-[12px] text-[#8A8A8A]">({contact.id})</span>
        </div>
        <div className="text-[14px] text-[#8A8A8A]">
          Lifetime Spend: <strong className="text-[#111111]">{formatAED(lifetimeSpend)}</strong>
        </div>
      </div>

      <div className="grid gap-5 lg:grid-cols-[2fr_1fr]">
        <section className="rounded-[18px] border border-[#ECECEC] bg-white p-6">
          <h2 className="mb-4 font-sans text-[17px] font-semibold text-[#111111]">
            Booking Deals ({deals.length})
          </h2>
          {deals.length === 0 ? (
            <p className="py-8 text-center text-[#8A8A8A]">No bookings linked to this guest yet.</p>
          ) : (
            <div className="space-y-3">
              {deals.map((d) => (
                <Link
                  key={d.id}
                  href={`/deals/${d.id}`}
                  className="flex items-center justify-between rounded-[14px] border border-[#ECECEC] p-4 transition hover:border-[#BDBDBD]"
                >
                  <div>
                    <div className="font-semibold text-[#111111]">{d.title}</div>
                    <div className="mt-1 text-[13px] text-[#8A8A8A]">
                      {formatShortDate(d.bookingDate)} · {d.guests} guests ·{' '}
                      {d.centre === 'jbr-1' ? 'JBR Centre 1' : 'JBR Centre 2'}
                    </div>
                    <div className="mt-0.5 font-mono text-[12px] text-[#8A8A8A]">{d.reference || d.id}</div>
                  </div>
                  <div className="text-right">
                    <div className="mb-1.5 font-semibold text-[#111111]">{formatAED(d.dealValueAED)}</div>
                    <StatusBadge kind="deal" status={d.status} />
                  </div>
                </Link>
              ))}
            </div>
          )}
        </section>

        <aside className="rounded-[18px] border border-[#ECECEC] bg-white p-6">
          <div className="flex items-center gap-3.5 border-b border-[#ECECEC] pb-4">
            <Avatar name={contact.fullName} size="lg" />
            <div className="min-w-0">
              <div className="truncate font-semibold text-[#111111]">{contact.fullName}</div>
              <p className="text-[13px] text-[#8A8A8A]">{contact.tags.join(' · ')}</p>
            </div>
          </div>

          <div className="flex gap-2 border-b border-[#ECECEC] py-4">
            <a
              href={buildWhatsappUrl(contact.phone, `Hi ${contact.firstName}, greetings from Water Adventure Dubai!`)}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-[10px] bg-[#F4F4F4] py-2 text-[13px] font-medium text-[#111111] hover:bg-[#E9E9E9]"
            >
              <MessageCircle size={14} />
              <span>WhatsApp</span>
            </a>
            <a
              href={contact.email ? `mailto:${contact.email}` : '#'}
              className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-[10px] bg-[#F4F4F4] py-2 text-[13px] font-medium text-[#111111] hover:bg-[#E9E9E9]"
            >
              <Mail size={14} />
              <span>Email</span>
            </a>
            <a
              href={contact.phone ? `tel:${contact.phone}` : '#'}
              className="inline-flex items-center justify-center rounded-[10px] bg-[#F4F4F4] px-3 py-2 text-[#111111] hover:bg-[#E9E9E9]"
            >
              <Phone size={14} />
            </a>
          </div>

          <div className="space-y-3 pt-4 text-[13px]">
            <div className="flex items-center justify-between">
              <span className="font-semibold text-[#111111]">Guest Profile</span>
              {saving && <span className="text-[12px] text-[#8A8A8A]">Saving...</span>}
            </div>
            <div>
              <label className="text-[12px] text-[#8A8A8A]">Email</label>
              <input
                defaultValue={contact.email}
                onBlur={(e) => e.target.value !== contact.email && patchContact({ email: e.target.value })}
                className="mt-1 w-full rounded-[10px] border border-[#ECECEC] px-3 py-2"
              />
            </div>
            <div>
              <label className="text-[12px] text-[#8A8A8A]">Phone</label>
              <input
                defaultValue={contact.phone}
                onBlur={(e) => e.target.value !== contact.phone && patchContact({ phone: e.target.value })}
                className="mt-1 w-full rounded-[10px] border border-[#ECECEC] px-3 py-2"
              />
            </div>
            <div>
              <label className="text-[12px] text-[#8A8A8A]">ID Requirement</label>
              <input
                defaultValue={contact.idType || ''}
                onBlur={(e) => patchContact({ idType: e.target.value })}
                className="mt-1 w-full rounded-[10px] border border-[#ECECEC] px-3 py-2"
              />
            </div>
            <div>
              <label className="text-[12px] text-[#8A8A8A]">Address / Hotel</label>
              <input
                defaultValue={contact.address || ''}
                onBlur={(e) => patchContact({ address: e.target.value })}
                className="mt-1 w-full rounded-[10px] border border-[#ECECEC] px-3 py-2"
              />
            </div>
            <div>
              <label className="text-[12px] text-[#8A8A8A]">Notes</label>
              <textarea
                rows={3}
                defaultValue={contact.notes || ''}
                onBlur={(e) => patchContact({ notes: e.target.value })}
                className="mt-1 w-full rounded-[10px] border border-[#ECECEC] p-2.5"
              />
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
