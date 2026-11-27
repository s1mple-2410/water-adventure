'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { Plus, Trash2 } from 'lucide-react';
import type { CrmNote } from '@/lib/crm-types';
import { CrmModal, formatTimeAgo } from './CrmUi';

export default function NotesClient({ initialNotes }: { initialNotes: CrmNote[] }) {
  const [notes, setNotes] = useState<CrmNote[]>(initialNotes);
  const [search, setSearch] = useState('');
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ title: '', content: '' });

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return notes.filter((n) =>
      q ? `${n.title} ${n.content} ${n.recordLabel ?? ''}`.toLowerCase().includes(q) : true,
    );
  }, [notes, search]);

  const createNote = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.title.trim()) return;
    const res = await fetch('/api/crm/notes', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(form),
    });
    if (res.ok) {
      const { note } = await res.json();
      setNotes((p) => [note, ...p]);
      setOpen(false);
      setForm({ title: '', content: '' });
    }
  };

  const removeNote = async (id: string) => {
    setNotes((p) => p.filter((n) => n.id !== id));
    await fetch('/api/crm/notes', {
      method: 'DELETE',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id }),
    });
  };

  return (
    <div className="grid gap-5">
      <div className="hidden items-center justify-between lg:flex">
        <div className="flex items-center gap-3">
          <h1 className="font-sans text-[22px] font-semibold text-[#111111]">Notes</h1>
          <span className="rounded-lg bg-white px-2.5 py-0.5 text-[13px] font-medium text-[#8A8A8A] ring-1 ring-[#ECECEC]">
            {filtered.length}
          </span>
        </div>
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="inline-flex items-center gap-1.5 rounded-[10px] bg-[#111111] px-4 py-2 text-[13px] font-medium text-white hover:bg-[#333333]"
        >
          <Plus size={15} />
          <span>New Note</span>
        </button>
      </div>

      <section className="rounded-[18px] border border-[#ECECEC] bg-white p-6">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search notes..."
            className="w-full max-w-xs rounded-[10px] border border-[#ECECEC] bg-white px-3 py-2 text-[13px] focus:border-[#BDBDBD] focus:outline-none"
          />
          <button
            type="button"
            onClick={() => setOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-[10px] bg-[#111111] px-3.5 py-2 text-[13px] font-medium text-white lg:hidden"
          >
            <Plus size={14} />
            <span>New</span>
          </button>
        </div>

        {filtered.length === 0 ? (
          <div className="py-10 text-center text-[#8A8A8A]">No notes yet.</div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {filtered.map((n) => (
              <div
                key={n.id}
                className="flex flex-col justify-between rounded-[16px] border border-[#ECECEC] bg-white p-5"
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="font-sans text-[16px] font-semibold text-[#111111]">{n.title}</h3>
                    <button
                      type="button"
                      onClick={() => removeNote(n.id)}
                      className="rounded-lg p-1.5 text-[#8A8A8A] hover:bg-[#F4F4F4] hover:text-[#111111]"
                      title="Delete note"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                  <p className="mt-2 whitespace-pre-wrap text-[13px] leading-relaxed text-[#555555]">{n.content}</p>
                </div>
                <div className="mt-4 flex items-center justify-between border-t border-[#ECECEC] pt-3 text-[12px] text-[#8A8A8A]">
                  <span>{n.author}</span>
                  <div className="flex items-center gap-2">
                    {n.recordId && n.recordKind && (
                      <Link
                        href={`/${n.recordKind === 'lead' ? 'leads' : n.recordKind === 'deal' ? 'deals' : 'contacts'}/${n.recordId}`}
                        className="font-medium text-[#111111] underline"
                      >
                        {n.recordId}
                      </Link>
                    )}
                    <span>{formatTimeAgo(n.updatedAt)}</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      <CrmModal open={open} onClose={() => setOpen(false)} title="Create Note">
        <form onSubmit={createNote} className="grid gap-3.5 text-[14px]">
          <div>
            <label className="text-[13px] text-[#8A8A8A]">Title *</label>
            <input
              required
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              className="mt-1 w-full rounded-[10px] border border-[#ECECEC] px-3 py-2"
            />
          </div>
          <div>
            <label className="text-[13px] text-[#8A8A8A]">Content</label>
            <textarea
              rows={5}
              value={form.content}
              onChange={(e) => setForm({ ...form, content: e.target.value })}
              className="mt-1 w-full rounded-[10px] border border-[#ECECEC] p-2.5"
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="rounded-[10px] bg-[#F4F4F4] px-4 py-2 font-medium text-[#1F1F1F]"
            >
              Cancel
            </button>
            <button type="submit" className="rounded-[10px] bg-[#111111] px-4 py-2 font-medium text-white">
              Save Note
            </button>
          </div>
        </form>
      </CrmModal>
    </div>
  );
}
