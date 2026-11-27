'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { Mail, MapPin, MessageCircle, Phone, Plus, Send } from 'lucide-react';
import {
  DEAL_STATUSES,
  LOST_REASONS,
  type CrmActivityItem,
  type CrmContact,
  type CrmDeal,
  type CrmNote,
  type CrmTask,
  type CrmUser,
  type DealStatus,
} from '@/lib/crm-types';
import { Avatar, buildWhatsappUrl, CrmModal, formatShortDate, formatTimeAgo, StatusBadge, useCrmMoney } from './CrmUi';

type TabKey = 'activity' | 'items' | 'tasks' | 'notes';

export default function DealDetailClient({
  initialDeal,
  contact,
  initialActivities,
  initialTasks,
  initialNotes,
  users,
}: {
  initialDeal: CrmDeal;
  contact: CrmContact | null;
  initialActivities: CrmActivityItem[];
  initialTasks: CrmTask[];
  initialNotes: CrmNote[];
  users: CrmUser[];
}) {
  const { formatMoney: formatAED } = useCrmMoney();
  const [deal, setDeal] = useState<CrmDeal>(initialDeal);
  const [activities, setActivities] = useState<CrmActivityItem[]>(initialActivities);
  const [tasks, setTasks] = useState<CrmTask[]>(initialTasks);
  const [notes, setNotes] = useState<CrmNote[]>(initialNotes);
  const [tab, setTab] = useState<TabKey>('activity');
  const [commentText, setCommentText] = useState('');
  const [saving, setSaving] = useState(false);
  const [lostReason, setLostReason] = useState<string | null>(null);
  const [taskTitle, setTaskTitle] = useState('');
  const [noteTitle, setNoteTitle] = useState('');
  const [noteBody, setNoteBody] = useState('');

  const patchDeal = async (patch: Partial<CrmDeal>) => {
    if (patch.status === 'Cancelled' && !patch.lostReason) {
      setLostReason(LOST_REASONS[0]);
      return;
    }
    setSaving(true);
    try {
      const res = await fetch(`/api/crm/deals/${deal.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(patch),
      });
      if (res.ok) {
        const data = await res.json();
        setDeal(data.deal);
        const full = await fetch(`/api/crm/deals/${deal.id}`);
        if (full.ok) {
          const j = await full.json();
          setActivities(j.activities);
        }
      }
    } finally {
      setSaving(false);
    }
  };

  const logAction = async (type: CrmActivityItem['type'], title: string, body?: string) => {
    const res = await fetch(`/api/crm/deals/${deal.id}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'activity', type, title, body }),
    });
    if (res.ok) {
      const { activity } = await res.json();
      setActivities((p) => [activity, ...p]);
    }
  };

  const submitComment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!commentText.trim()) return;
    await logAction('comment', 'Comment added', commentText.trim());
    setCommentText('');
  };

  const addTask = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!taskTitle.trim()) return;
    const res = await fetch('/api/crm/tasks', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        title: taskTitle.trim(),
        priority: 'High',
        dueDate: deal.bookingDate,
        assignedTo: deal.owner,
        recordKind: 'deal',
        recordId: deal.id,
        recordLabel: deal.title,
      }),
    });
    if (res.ok) {
      const { task } = await res.json();
      setTasks((p) => [task, ...p]);
      setTaskTitle('');
    }
  };

  const addNote = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!noteTitle.trim()) return;
    const res = await fetch('/api/crm/notes', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        title: noteTitle.trim(),
        content: noteBody.trim(),
        recordKind: 'deal',
        recordId: deal.id,
        recordLabel: deal.title,
      }),
    });
    if (res.ok) {
      const { note } = await res.json();
      setNotes((p) => [note, ...p]);
      setNoteTitle('');
      setNoteBody('');
    }
  };

  const whatsappConfirmText = `Hi ${deal.contactName}, regarding your Water Adventure Dubai booking ${deal.reference || deal.id} for ${deal.items[0]?.activityName ?? 'water sports'} on ${deal.bookingDate} (${deal.guests} guests, ${formatAED(deal.dealValueAED)}). Our team at ${deal.centre === 'jbr-1' ? 'JBR Centre 1 (Opposite Starbucks)' : 'JBR Centre 2 (Left of Flying Cup)'} is confirming your slot!`;

  return (
    <div className="grid gap-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2 text-[14px]">
          <Link href="/deals" className="text-[#8A8A8A] hover:text-[#111111]">
            Deals
          </Link>
          <span className="text-[#BDBDBD]">/</span>
          <h1 className="font-sans text-[20px] font-semibold text-[#111111]">{deal.title}</h1>
          {deal.reference && <span className="font-mono text-[12px] text-[#8A8A8A]">({deal.reference})</span>}
        </div>

        <select
          value={deal.status}
          onChange={(e) => patchDeal({ status: e.target.value as DealStatus })}
          className="rounded-[10px] border border-[#ECECEC] bg-white px-3 py-2 text-[13px] font-medium"
        >
          {DEAL_STATUSES.map((s) => (
            <option key={s.value} value={s.value}>
              {s.label}
            </option>
          ))}
        </select>
      </div>

      <div className="grid gap-5 lg:grid-cols-[2fr_1fr]">
        <section className="rounded-[18px] border border-[#ECECEC] bg-white p-6">
          <div className="mb-5 flex flex-wrap items-center gap-6 border-b border-[#ECECEC] text-[13px] font-medium">
            {(
              [
                ['activity', `Activity (${activities.length})`],
                ['items', `Activities (${deal.items.length})`],
                ['tasks', `Tasks (${tasks.length})`],
                ['notes', `Notes (${notes.length})`],
              ] as [TabKey, string][]
            ).map(([k, label]) => (
              <button
                key={k}
                type="button"
                onClick={() => setTab(k)}
                className={`border-b-2 pb-3 transition ${
                  tab === k ? 'border-[#111111] text-[#111111]' : 'border-transparent text-[#8A8A8A] hover:text-[#111111]'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          {tab === 'activity' && (
            <div className="space-y-4">
              <form onSubmit={submitComment} className="rounded-[14px] border border-[#ECECEC] bg-[#FAFAFA] p-3.5">
                <textarea
                  rows={2}
                  value={commentText}
                  onChange={(e) => setCommentText(e.target.value)}
                  placeholder="Add slot confirmation note, weather update, or guest message..."
                  className="w-full resize-none border-0 bg-transparent text-[13px] text-[#111111] placeholder:text-[#8A8A8A] focus:outline-none"
                />
                <div className="mt-2 flex items-center justify-between border-t border-[#ECECEC] pt-2.5">
                  <span className="text-[12px] text-[#8A8A8A]">Visible to operations team</span>
                  <button
                    type="submit"
                    className="inline-flex items-center gap-1.5 rounded-[10px] bg-[#111111] px-3.5 py-1.5 text-[12px] font-medium text-white"
                  >
                    <Send size={12} />
                    <span>Comment</span>
                  </button>
                </div>
              </form>

              <div className="divide-y divide-[#ECECEC]">
                {activities.map((a) => (
                  <div key={a.id} className="flex gap-3 py-3.5 text-[13px]">
                    <Avatar name={a.author} size="sm" />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-semibold text-[#111111]">{a.title}</span>
                        <span className="text-[12px] text-[#8A8A8A]">{formatTimeAgo(a.createdAt)}</span>
                      </div>
                      {a.body && <p className="mt-1 whitespace-pre-wrap text-[#555555]">{a.body}</p>}
                      <p className="mt-1 text-[12px] text-[#8A8A8A]">by {a.author}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {tab === 'items' && (
            <div className="space-y-4">
              <div className="overflow-x-auto">
                <table className="w-full border-collapse text-left">
                  <thead>
                    <tr className="border-b border-[#ECECEC] bg-[#FAFAFA] text-[#8A8A8A]">
                      <th className="px-3 py-2.5 font-medium">Activity</th>
                      <th className="px-3 py-2.5 font-medium">Package</th>
                      <th className="px-3 py-2.5 font-medium">Centre</th>
                      <th className="px-3 py-2.5 text-right font-medium">Guests</th>
                      <th className="px-3 py-2.5 text-right font-medium">Amount</th>
                    </tr>
                  </thead>
                  <tbody>
                    {deal.items.map((item, idx) => (
                      <tr key={idx} className="border-b border-[#ECECEC]">
                        <td className="px-3 py-3 font-semibold text-[#111111]">{item.activityName}</td>
                        <td className="px-3 py-3 text-[#555555]">{item.optionLabel}</td>
                        <td className="px-3 py-3 text-[#555555]">
                          {item.centre === 'jbr-1' ? 'JBR Centre 1' : 'JBR Centre 2'}
                        </td>
                        <td className="px-3 py-3 text-right text-[#555555]">{item.guests}</td>
                        <td className="px-3 py-3 text-right font-semibold text-[#111111]">
                          {formatAED(item.totalAED)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {deal.billingAddress && (
                <div className="rounded-[14px] bg-[#F7F7F7] p-4 text-[13px]">
                  <div className="font-semibold text-[#111111]">Billing &amp; ID Details</div>
                  <div className="mt-1 text-[#555555]">Address: {deal.billingAddress}</div>
                  {deal.idType && <div className="mt-0.5 text-[#555555]">ID Type: {deal.idType}</div>}
                </div>
              )}
            </div>
          )}

          {tab === 'tasks' && (
            <div className="space-y-4">
              <form onSubmit={addTask} className="flex gap-2">
                <input
                  value={taskTitle}
                  onChange={(e) => setTaskTitle(e.target.value)}
                  placeholder="Add operational task..."
                  className="flex-1 rounded-[10px] border border-[#ECECEC] px-3 py-2 text-[13px]"
                />
                <button
                  type="submit"
                  className="inline-flex items-center gap-1.5 rounded-[10px] bg-[#111111] px-4 py-2 text-[13px] font-medium text-white"
                >
                  <Plus size={14} />
                  <span>Add Task</span>
                </button>
              </form>
              <div className="divide-y divide-[#ECECEC]">
                {tasks.map((t) => (
                  <div key={t.id} className="flex items-center justify-between py-3 text-[13px]">
                    <div>
                      <div className="font-semibold text-[#111111]">{t.title}</div>
                      <div className="text-[12px] text-[#8A8A8A]">
                        {t.status} · {t.priority} · {t.assignedTo}
                      </div>
                    </div>
                    <span className="rounded-lg bg-[#F4F4F4] px-2.5 py-1 text-[12px] text-[#555555]">
                      {t.dueDate ? formatShortDate(t.dueDate) : t.id}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {tab === 'notes' && (
            <div className="space-y-4">
              <form onSubmit={addNote} className="space-y-2.5 rounded-[14px] border border-[#ECECEC] p-3.5">
                <input
                  value={noteTitle}
                  onChange={(e) => setNoteTitle(e.target.value)}
                  placeholder="Note title..."
                  className="w-full border-b border-[#ECECEC] pb-2 font-medium text-[#111111] focus:outline-none"
                />
                <textarea
                  rows={2}
                  value={noteBody}
                  onChange={(e) => setNoteBody(e.target.value)}
                  placeholder="Write note..."
                  className="w-full resize-none text-[13px] text-[#555555] focus:outline-none"
                />
                <div className="flex justify-end">
                  <button
                    type="submit"
                    className="rounded-[10px] bg-[#111111] px-3.5 py-1.5 text-[12px] font-medium text-white"
                  >
                    Save Note
                  </button>
                </div>
              </form>
              <div className="space-y-2.5">
                {notes.map((n) => (
                  <div key={n.id} className="rounded-[14px] border border-[#ECECEC] p-4 text-[13px]">
                    <div className="font-semibold text-[#111111]">{n.title}</div>
                    <p className="mt-1 whitespace-pre-wrap text-[#555555]">{n.content}</p>
                    <div className="mt-2 text-[12px] text-[#8A8A8A]">
                      {n.author} · {formatTimeAgo(n.createdAt)}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </section>

        <aside className="rounded-[18px] border border-[#ECECEC] bg-white p-6">
          <div className="flex items-center justify-between border-b border-[#ECECEC] pb-4">
            <span className="font-mono text-[12px] text-[#8A8A8A]">{deal.id}</span>
            <StatusBadge kind="deal" status={deal.status} />
          </div>

          <div className="flex items-center gap-3.5 border-b border-[#ECECEC] py-4">
            <Avatar name={deal.contactName} size="lg" />
            <div className="min-w-0">
              {contact ? (
                <Link href={`/contacts/${contact.id}`} className="block truncate font-semibold text-[#111111] underline">
                  {deal.contactName}
                </Link>
              ) : (
                <div className="truncate font-semibold text-[#111111]">{deal.contactName}</div>
              )}
              <div className="text-[13px] text-[#8A8A8A]">
                {formatAED(deal.dealValueAED)} · {deal.source}
              </div>
            </div>
          </div>

          <div className="flex gap-2 border-b border-[#ECECEC] py-4">
            <a
              href={buildWhatsappUrl(deal.phone, whatsappConfirmText)}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => logAction('whatsapp', 'Sent WhatsApp booking message', whatsappConfirmText)}
              className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-[10px] bg-[#F4F4F4] py-2 text-[13px] font-medium text-[#111111] hover:bg-[#E9E9E9]"
            >
              <MessageCircle size={14} />
              <span>WhatsApp</span>
            </a>
            <a
              href={
                deal.email
                  ? `mailto:${deal.email}?subject=${encodeURIComponent(`Water Adventure Dubai Booking ${deal.reference || deal.id}`)}&body=${encodeURIComponent(whatsappConfirmText)}`
                  : '#'
              }
              onClick={() => deal.email && logAction('email', 'Sent booking email', `Emailed ${deal.email}`)}
              className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-[10px] bg-[#F4F4F4] py-2 text-[13px] font-medium text-[#111111] hover:bg-[#E9E9E9]"
            >
              <Mail size={14} />
              <span>Email</span>
            </a>
            <a
              href={deal.phone ? `tel:${deal.phone}` : '#'}
              onClick={() => deal.phone && logAction('call', 'Logged phone call', `Called ${deal.phone}`)}
              className="inline-flex items-center justify-center rounded-[10px] bg-[#F4F4F4] px-3 py-2 text-[#111111] hover:bg-[#E9E9E9]"
            >
              <Phone size={14} />
            </a>
          </div>

          <div className="space-y-3 pt-4 text-[13px]">
            <div className="flex items-center justify-between">
              <span className="font-semibold text-[#111111]">Booking Details</span>
              {saving && <span className="text-[12px] text-[#8A8A8A]">Saving...</span>}
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label className="text-[12px] text-[#8A8A8A]">Date</label>
                <input
                  type="date"
                  value={deal.bookingDate}
                  onChange={(e) => patchDeal({ bookingDate: e.target.value })}
                  className="mt-1 w-full rounded-[10px] border border-[#ECECEC] px-2.5 py-2"
                />
              </div>
              <div>
                <label className="text-[12px] text-[#8A8A8A]">Time / Slot</label>
                <input
                  defaultValue={deal.slot || deal.timePref}
                  onBlur={(e) => patchDeal({ slot: e.target.value })}
                  className="mt-1 w-full rounded-[10px] border border-[#ECECEC] px-2.5 py-2"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label className="text-[12px] text-[#8A8A8A]">Value (AED)</label>
                <input
                  type="number"
                  defaultValue={deal.dealValueAED}
                  onBlur={(e) => patchDeal({ dealValueAED: Number(e.target.value) || 0 })}
                  className="mt-1 w-full rounded-[10px] border border-[#ECECEC] px-2.5 py-2 font-semibold"
                />
              </div>
              <div>
                <label className="text-[12px] text-[#8A8A8A]">Payment</label>
                <select
                  value={deal.paymentStatus}
                  onChange={(e) => patchDeal({ paymentStatus: e.target.value as CrmDeal['paymentStatus'] })}
                  className="mt-1 w-full rounded-[10px] border border-[#ECECEC] bg-white px-2.5 py-2"
                >
                  <option value="Unpaid">Unpaid</option>
                  <option value="Link Sent">Link Sent</option>
                  <option value="Paid">Paid</option>
                </select>
              </div>
            </div>

            <div>
              <label className="text-[12px] text-[#8A8A8A]">JBR Beach Centre</label>
              <div className="mt-1 flex items-center gap-2 rounded-[10px] bg-[#F4F4F4] px-3 py-2 text-[#1F1F1F]">
                <MapPin size={14} />
                <span>{deal.centre === 'jbr-1' ? 'Centre 1 · Opposite Starbucks' : 'Centre 2 · Left of Flying Cup'}</span>
              </div>
            </div>

            <div>
              <label className="text-[12px] text-[#8A8A8A]">Owner</label>
              <select
                value={deal.owner}
                onChange={(e) => patchDeal({ owner: e.target.value })}
                className="mt-1 w-full rounded-[10px] border border-[#ECECEC] bg-white px-2.5 py-2"
              >
                {users.map((u) => (
                  <option key={u.id} value={u.name}>
                    {u.name}
                  </option>
                ))}
              </select>
            </div>

            {deal.lostReason && (
              <div className="rounded-[10px] bg-[#F4F4F4] p-3 text-[#1F1F1F]">
                <div className="font-semibold">Lost Reason</div>
                <div>{deal.lostReason}</div>
              </div>
            )}

            <div>
              <label className="text-[12px] text-[#8A8A8A]">Notes</label>
              <textarea
                rows={3}
                defaultValue={deal.notes || ''}
                onBlur={(e) => patchDeal({ notes: e.target.value })}
                className="mt-1 w-full rounded-[10px] border border-[#ECECEC] p-2.5"
              />
            </div>
          </div>
        </aside>
      </div>

      <CrmModal
        open={lostReason !== null}
        onClose={() => setLostReason(null)}
        title="Cancellation Reason"
        subtitle="Record why this booking was cancelled"
      >
        <div className="space-y-4">
          <select
            value={lostReason || LOST_REASONS[0]}
            onChange={(e) => setLostReason(e.target.value)}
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
              onClick={() => setLostReason(null)}
              className="rounded-[10px] bg-[#F4F4F4] px-4 py-2 font-medium text-[#1F1F1F]"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={() => {
                const reason = lostReason || LOST_REASONS[0];
                setLostReason(null);
                patchDeal({ status: 'Cancelled', lostReason: reason });
              }}
              className="rounded-[10px] bg-[#111111] px-4 py-2 font-medium text-white"
            >
              Confirm Cancelled
            </button>
          </div>
        </div>
      </CrmModal>
    </div>
  );
}
