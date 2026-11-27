'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowRight, Check, Mail, MessageCircle, Phone, Plus, Send } from 'lucide-react';
import {
  LEAD_STATUSES,
  type CrmActivityItem,
  type CrmLead,
  type CrmNote,
  type CrmTask,
  type CrmUser,
  type LeadStatus,
} from '@/lib/crm-types';
import { Avatar, buildWhatsappUrl, CrmModal, formatTimeAgo, StatusBadge, useCrmMoney } from './CrmUi';

type TabKey = 'activity' | 'comments' | 'tasks' | 'notes';

export default function LeadDetailClient({
  initialLead,
  initialActivities,
  initialTasks,
  initialNotes,
  users,
  activitiesList,
}: {
  initialLead: CrmLead;
  initialActivities: CrmActivityItem[];
  initialTasks: CrmTask[];
  initialNotes: CrmNote[];
  users: CrmUser[];
  activitiesList: { slug: string; name: string; options: { id: string; label: string; price: number }[] }[];
}) {
  const { formatMoney: formatAED } = useCrmMoney();
  const router = useRouter();
  const [lead, setLead] = useState<CrmLead>(initialLead);
  const [activities, setActivities] = useState<CrmActivityItem[]>(initialActivities);
  const [tasks, setTasks] = useState<CrmTask[]>(initialTasks);
  const [notes, setNotes] = useState<CrmNote[]>(initialNotes);
  const [tab, setTab] = useState<TabKey>('activity');
  const [commentText, setCommentText] = useState('');
  const [savingField, setSavingField] = useState(false);
  const [convertOpen, setConvertOpen] = useState(false);
  const [convertBusy, setConvertBusy] = useState(false);
  const [convertForm, setConvertForm] = useState({
    activitySlug: lead.interestActivitySlug || 'jet-ski',
    optionId: '',
    bookingDate: lead.preferredDate || new Date().toISOString().slice(0, 10),
    timePref: 'morning',
    guests: lead.guests || 2,
  });
  const [taskTitle, setTaskTitle] = useState('');
  const [noteTitle, setNoteTitle] = useState('');
  const [noteBody, setNoteBody] = useState('');

  const patchLead = async (patch: Partial<CrmLead>) => {
    setSavingField(true);
    try {
      const res = await fetch(`/api/crm/leads/${lead.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(patch),
      });
      if (res.ok) {
        const data = await res.json();
        setLead(data.lead);
        const full = await fetch(`/api/crm/leads/${lead.id}`);
        if (full.ok) {
          const j = await full.json();
          setActivities(j.activities);
        }
      }
    } finally {
      setSavingField(false);
    }
  };

  const logAction = async (type: CrmActivityItem['type'], title: string, body?: string) => {
    const res = await fetch(`/api/crm/leads/${lead.id}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'activity', type, title, body }),
    });
    if (res.ok) {
      const { activity } = await res.json();
      setActivities((prev) => [activity, ...prev]);
    }
  };

  const submitComment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!commentText.trim()) return;
    await logAction('comment', 'Comment added', commentText.trim());
    setCommentText('');
  };

  const handleConvert = async (e: React.FormEvent) => {
    e.preventDefault();
    setConvertBusy(true);
    try {
      const res = await fetch(`/api/crm/leads/${lead.id}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'convert', ...convertForm }),
      });
      if (res.ok) {
        const { deal } = await res.json();
        router.push(`/deals/${deal.id}`);
      }
    } finally {
      setConvertBusy(false);
    }
  };

  const addTask = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!taskTitle.trim()) return;
    const res = await fetch('/api/crm/tasks', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        title: taskTitle.trim(),
        priority: 'Medium',
        assignedTo: lead.owner,
        recordKind: 'lead',
        recordId: lead.id,
        recordLabel: lead.fullName,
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
        recordKind: 'lead',
        recordId: lead.id,
        recordLabel: lead.fullName,
      }),
    });
    if (res.ok) {
      const { note } = await res.json();
      setNotes((p) => [note, ...p]);
      setNoteTitle('');
      setNoteBody('');
    }
  };

  const selectedAct = activitiesList.find((a) => a.slug === convertForm.activitySlug) ?? activitiesList[0];

  return (
    <div className="grid gap-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2 text-[14px]">
          <Link href="/leads" className="text-[#8A8A8A] hover:text-[#111111]">
            Leads
          </Link>
          <span className="text-[#BDBDBD]">/</span>
          <h1 className="font-sans text-[20px] font-semibold text-[#111111]">{lead.fullName}</h1>
          <span className="font-mono text-[12px] text-[#8A8A8A]">({lead.id})</span>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <select
            value={lead.status}
            onChange={(e) => patchLead({ status: e.target.value as LeadStatus })}
            className="rounded-[10px] border border-[#ECECEC] bg-white px-3 py-2 text-[13px] font-medium"
          >
            {LEAD_STATUSES.map((s) => (
              <option key={s.value} value={s.value}>
                {s.label}
              </option>
            ))}
          </select>

          {lead.convertedDealId ? (
            <Link
              href={`/deals/${lead.convertedDealId}`}
              className="inline-flex items-center gap-1.5 rounded-[10px] bg-[#111111] px-4 py-2 text-[13px] font-medium text-white"
            >
              <Check size={14} />
              <span>Deal {lead.convertedDealId}</span>
            </Link>
          ) : (
            <button
              type="button"
              onClick={() => setConvertOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-[10px] bg-[#111111] px-4 py-2 text-[13px] font-medium text-white hover:bg-[#333333]"
            >
              <span>Convert to Deal</span>
              <ArrowRight size={14} />
            </button>
          )}
        </div>
      </div>

      <div className="grid gap-5 lg:grid-cols-[2fr_1fr]">
        <section className="rounded-[18px] border border-[#ECECEC] bg-white p-6">
          <div className="mb-5 flex items-center gap-6 border-b border-[#ECECEC] text-[13px] font-medium">
            {(
              [
                ['activity', `Activity (${activities.length})`],
                ['comments', 'Comments'],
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

          {(tab === 'activity' || tab === 'comments') && (
            <div className="space-y-4">
              <form onSubmit={submitComment} className="rounded-[14px] border border-[#ECECEC] bg-[#FAFAFA] p-3.5">
                <textarea
                  rows={2}
                  value={commentText}
                  onChange={(e) => setCommentText(e.target.value)}
                  placeholder="Add a comment, call summary, or WhatsApp note..."
                  className="w-full resize-none border-0 bg-transparent text-[13px] text-[#111111] placeholder:text-[#8A8A8A] focus:outline-none"
                />
                <div className="mt-2 flex items-center justify-between border-t border-[#ECECEC] pt-2.5">
                  <span className="text-[12px] text-[#8A8A8A]">Logged to Lead timeline</span>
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
                {(tab === 'comments' ? activities.filter((a) => a.type === 'comment') : activities).map((a) => (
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

          {tab === 'tasks' && (
            <div className="space-y-4">
              <form onSubmit={addTask} className="flex gap-2">
                <input
                  value={taskTitle}
                  onChange={(e) => setTaskTitle(e.target.value)}
                  placeholder="Add a follow-up task..."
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
                    <span className="rounded-lg bg-[#F4F4F4] px-2.5 py-1 text-[12px] text-[#555555]">{t.id}</span>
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
            <span className="font-mono text-[12px] text-[#8A8A8A]">{lead.id}</span>
            <StatusBadge kind="lead" status={lead.status} />
          </div>

          <div className="flex items-center gap-3.5 border-b border-[#ECECEC] py-4">
            <Avatar name={lead.fullName} size="lg" />
            <div className="min-w-0">
              <div className="truncate font-semibold text-[#111111]">{lead.fullName}</div>
              <div className="text-[13px] text-[#8A8A8A]">{lead.source}</div>
            </div>
          </div>

          <div className="flex gap-2 border-b border-[#ECECEC] py-4">
            <a
              href={buildWhatsappUrl(
                lead.phone,
                `Hi ${lead.firstName}, thanks for contacting Water Adventure Dubai! How can we help with your JBR Beach booking?`,
              )}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => logAction('whatsapp', 'Opened WhatsApp chat', `Messaged ${lead.phone || 'guest'}`)}
              className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-[10px] bg-[#F4F4F4] py-2 text-[13px] font-medium text-[#111111] hover:bg-[#E9E9E9]"
            >
              <MessageCircle size={14} />
              <span>WhatsApp</span>
            </a>
            <a
              href={lead.email ? `mailto:${lead.email}?subject=${encodeURIComponent('Water Adventure Dubai Enquiry')}` : '#'}
              onClick={() => lead.email && logAction('email', 'Sent email', `Emailed ${lead.email}`)}
              className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-[10px] bg-[#F4F4F4] py-2 text-[13px] font-medium text-[#111111] hover:bg-[#E9E9E9]"
            >
              <Mail size={14} />
              <span>Email</span>
            </a>
            <a
              href={lead.phone ? `tel:${lead.phone}` : '#'}
              onClick={() => lead.phone && logAction('call', 'Logged phone call', `Called ${lead.phone}`)}
              className="inline-flex items-center justify-center rounded-[10px] bg-[#F4F4F4] px-3 py-2 text-[#111111] hover:bg-[#E9E9E9]"
            >
              <Phone size={14} />
            </a>
          </div>

          <div className="space-y-3 pt-4 text-[13px]">
            <div className="flex items-center justify-between">
              <span className="font-semibold text-[#111111]">Details</span>
              {savingField && <span className="text-[12px] text-[#8A8A8A]">Saving...</span>}
            </div>
            <div>
              <label className="text-[12px] text-[#8A8A8A]">Email</label>
              <input
                defaultValue={lead.email}
                onBlur={(e) => e.target.value !== lead.email && patchLead({ email: e.target.value })}
                className="mt-1 w-full rounded-[10px] border border-[#ECECEC] px-3 py-2"
              />
            </div>
            <div>
              <label className="text-[12px] text-[#8A8A8A]">Phone</label>
              <input
                defaultValue={lead.phone}
                onBlur={(e) => e.target.value !== lead.phone && patchLead({ phone: e.target.value })}
                className="mt-1 w-full rounded-[10px] border border-[#ECECEC] px-3 py-2"
              />
            </div>
            <div>
              <label className="text-[12px] text-[#8A8A8A]">Interested Activity</label>
              <select
                value={lead.interestActivitySlug || ''}
                onChange={(e) => patchLead({ interestActivitySlug: e.target.value })}
                className="mt-1 w-full rounded-[10px] border border-[#ECECEC] bg-white px-2.5 py-2"
              >
                <option value="">— General —</option>
                {activitiesList.map((a) => (
                  <option key={a.slug} value={a.slug}>
                    {a.name}
                  </option>
                ))}
              </select>
            </div>
            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label className="text-[12px] text-[#8A8A8A]">Est. AED</label>
                <input
                  type="number"
                  defaultValue={lead.estimatedValueAED}
                  onBlur={(e) => patchLead({ estimatedValueAED: Number(e.target.value) || 0 })}
                  className="mt-1 w-full rounded-[10px] border border-[#ECECEC] px-3 py-2"
                />
              </div>
              <div>
                <label className="text-[12px] text-[#8A8A8A]">Guests</label>
                <input
                  type="number"
                  defaultValue={lead.guests || 1}
                  onBlur={(e) => patchLead({ guests: Number(e.target.value) || 1 })}
                  className="mt-1 w-full rounded-[10px] border border-[#ECECEC] px-3 py-2"
                />
              </div>
            </div>
            <div>
              <label className="text-[12px] text-[#8A8A8A]">Owner</label>
              <select
                value={lead.owner}
                onChange={(e) => patchLead({ owner: e.target.value })}
                className="mt-1 w-full rounded-[10px] border border-[#ECECEC] bg-white px-2.5 py-2"
              >
                {users.map((u) => (
                  <option key={u.id} value={u.name}>
                    {u.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="text-[12px] text-[#8A8A8A]">Hotel / Location</label>
              <input
                defaultValue={lead.hotelOrLocation || ''}
                onBlur={(e) => patchLead({ hotelOrLocation: e.target.value })}
                className="mt-1 w-full rounded-[10px] border border-[#ECECEC] px-3 py-2"
              />
            </div>
            <div>
              <label className="text-[12px] text-[#8A8A8A]">Enquiry Message</label>
              <textarea
                rows={3}
                defaultValue={lead.notes || ''}
                onBlur={(e) => patchLead({ notes: e.target.value })}
                className="mt-1 w-full rounded-[10px] border border-[#ECECEC] p-2.5"
              />
            </div>
          </div>
        </aside>
      </div>

      <CrmModal
        open={convertOpen}
        onClose={() => setConvertOpen(false)}
        title="Convert Lead to Booking Deal"
        subtitle={`Creates a Contact for ${lead.fullName} and adds a Deal to the pipeline`}
      >
        <form onSubmit={handleConvert} className="grid gap-3.5 text-[14px]">
          <div>
            <label className="text-[13px] text-[#8A8A8A]">Water Activity</label>
            <select
              value={convertForm.activitySlug}
              onChange={(e) => {
                const act = activitiesList.find((a) => a.slug === e.target.value);
                setConvertForm({
                  ...convertForm,
                  activitySlug: e.target.value,
                  optionId: act?.options[0]?.id ?? '',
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
          {selectedAct && (
            <div>
              <label className="text-[13px] text-[#8A8A8A]">Package</label>
              <select
                value={convertForm.optionId || selectedAct.options[0]?.id}
                onChange={(e) => setConvertForm({ ...convertForm, optionId: e.target.value })}
                className="mt-1 w-full rounded-[10px] border border-[#ECECEC] bg-white px-2.5 py-2"
              >
                {selectedAct.options.map((o) => (
                  <option key={o.id} value={o.id}>
                    {o.label} ({formatAED(o.price)})
                  </option>
                ))}
              </select>
            </div>
          )}
          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="text-[13px] text-[#8A8A8A]">Date</label>
              <input
                type="date"
                required
                value={convertForm.bookingDate}
                onChange={(e) => setConvertForm({ ...convertForm, bookingDate: e.target.value })}
                className="mt-1 w-full rounded-[10px] border border-[#ECECEC] px-2.5 py-2"
              />
            </div>
            <div>
              <label className="text-[13px] text-[#8A8A8A]">Time Pref</label>
              <select
                value={convertForm.timePref}
                onChange={(e) => setConvertForm({ ...convertForm, timePref: e.target.value })}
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
                value={convertForm.guests}
                onChange={(e) => setConvertForm({ ...convertForm, guests: Number(e.target.value) })}
                className="mt-1 w-full rounded-[10px] border border-[#ECECEC] px-2.5 py-2"
              />
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setConvertOpen(false)}
              className="rounded-[10px] bg-[#F4F4F4] px-4 py-2 font-medium text-[#1F1F1F]"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={convertBusy}
              className="rounded-[10px] bg-[#111111] px-4 py-2 font-medium text-white"
            >
              {convertBusy ? 'Converting...' : 'Create Deal'}
            </button>
          </div>
        </form>
      </CrmModal>
    </div>
  );
}
