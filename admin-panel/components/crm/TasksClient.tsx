'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { CheckCircle2, Circle, Clock, Plus, Trash2 } from 'lucide-react';
import type { CrmTask, CrmUser, TaskPriority, TaskStatus } from '@/lib/crm-types';
import { CrmModal, formatShortDate } from './CrmUi';

const STATUSES: TaskStatus[] = ['Todo', 'In Progress', 'Done'];

export default function TasksClient({
  initialTasks,
  users,
}: {
  initialTasks: CrmTask[];
  users: CrmUser[];
}) {
  const [tasks, setTasks] = useState<CrmTask[]>(initialTasks);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({
    title: '',
    description: '',
    status: 'Todo' as TaskStatus,
    priority: 'Medium' as TaskPriority,
    dueDate: new Date().toISOString().slice(0, 10),
    assignedTo: users[0]?.name || 'Booking Desk Admin',
  });

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return tasks.filter((t) => {
      if (statusFilter !== 'all' && t.status !== statusFilter) return false;
      if (q && !`${t.title} ${t.description ?? ''} ${t.recordLabel ?? ''}`.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [tasks, search, statusFilter]);

  const updateStatus = async (id: string, status: TaskStatus) => {
    setTasks((p) => p.map((t) => (t.id === id ? { ...t, status } : t)));
    await fetch('/api/crm/tasks', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id, status }),
    });
  };

  const removeTask = async (id: string) => {
    setTasks((p) => p.filter((t) => t.id !== id));
    await fetch('/api/crm/tasks', {
      method: 'DELETE',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id }),
    });
  };

  const createTask = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.title.trim()) return;
    const res = await fetch('/api/crm/tasks', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(form),
    });
    if (res.ok) {
      const { task } = await res.json();
      setTasks((p) => [task, ...p]);
      setOpen(false);
      setForm((f) => ({ ...f, title: '', description: '' }));
    }
  };

  return (
    <div className="grid gap-5">
      <div className="hidden items-center justify-between lg:flex">
        <div className="flex items-center gap-3">
          <h1 className="font-sans text-[22px] font-semibold text-[#111111]">Tasks</h1>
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
          <span>Add Task</span>
        </button>
      </div>

      <section className="rounded-[18px] border border-[#ECECEC] bg-white p-6">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2.5">
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search tasks..."
              className="rounded-[10px] border border-[#ECECEC] bg-white px-3 py-2 text-[13px] focus:border-[#BDBDBD] focus:outline-none"
            />
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="rounded-[10px] border border-[#ECECEC] bg-white px-3 py-2 text-[13px]"
            >
              <option value="all">All Statuses</option>
              {STATUSES.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </div>
          <button
            type="button"
            onClick={() => setOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-[10px] bg-[#111111] px-3.5 py-2 text-[13px] font-medium text-white lg:hidden"
          >
            <Plus size={14} />
            <span>Add</span>
          </button>
        </div>

        {filtered.length === 0 ? (
          <div className="py-10 text-center text-[#8A8A8A]">No tasks found.</div>
        ) : (
          <div className="divide-y divide-[#ECECEC]">
            {filtered.map((t) => (
              <div key={t.id} className="flex flex-wrap items-center justify-between gap-4 py-3.5">
                <div className="flex min-w-0 items-start gap-3">
                  <button
                    type="button"
                    onClick={() => updateStatus(t.id, t.status === 'Done' ? 'Todo' : 'Done')}
                    className="mt-0.5 text-[#8A8A8A] hover:text-[#111111]"
                    title="Toggle complete"
                  >
                    {t.status === 'Done' ? (
                      <CheckCircle2 size={18} className="text-[#111111]" />
                    ) : t.status === 'In Progress' ? (
                      <Clock size={18} className="text-[#555555]" />
                    ) : (
                      <Circle size={18} />
                    )}
                  </button>
                  <div className="min-w-0">
                    <div
                      className={`font-semibold ${
                        t.status === 'Done' ? 'text-[#8A8A8A] line-through' : 'text-[#111111]'
                      }`}
                    >
                      {t.title}
                    </div>
                    {t.description && <p className="mt-0.5 text-[13px] text-[#555555]">{t.description}</p>}
                    <div className="mt-1 flex flex-wrap items-center gap-2 text-[12px] text-[#8A8A8A]">
                      <span>{t.assignedTo}</span>
                      {t.dueDate && <span>· Due {formatShortDate(t.dueDate)}</span>}
                      {t.recordId && t.recordKind && (
                        <Link
                          href={`/${t.recordKind === 'lead' ? 'leads' : t.recordKind === 'deal' ? 'deals' : 'contacts'}/${t.recordId}`}
                          className="font-medium text-[#111111] underline"
                        >
                          {t.recordLabel || t.recordId}
                        </Link>
                      )}
                    </div>
                  </div>
                </div>

                <div className="flex shrink-0 items-center gap-2.5">
                  <span
                    className={`rounded-lg px-2.5 py-1 text-[12px] font-medium ${
                      t.priority === 'High' ? 'bg-[#111111] text-white' : 'bg-[#F4F4F4] text-[#444444]'
                    }`}
                  >
                    {t.priority}
                  </span>
                  <select
                    value={t.status}
                    onChange={(e) => updateStatus(t.id, e.target.value as TaskStatus)}
                    className="rounded-[10px] border border-[#ECECEC] bg-white px-2.5 py-1.5 text-[12px]"
                  >
                    {STATUSES.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                  <button
                    type="button"
                    onClick={() => removeTask(t.id)}
                    className="rounded-lg p-1.5 text-[#8A8A8A] hover:bg-[#F4F4F4] hover:text-[#111111]"
                    title="Delete task"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      <CrmModal open={open} onClose={() => setOpen(false)} title="Add Task">
        <form onSubmit={createTask} className="grid gap-3.5 text-[14px]">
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
            <label className="text-[13px] text-[#8A8A8A]">Description</label>
            <textarea
              rows={2}
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              className="mt-1 w-full rounded-[10px] border border-[#ECECEC] p-2.5"
            />
          </div>
          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="text-[13px] text-[#8A8A8A]">Priority</label>
              <select
                value={form.priority}
                onChange={(e) => setForm({ ...form, priority: e.target.value as TaskPriority })}
                className="mt-1 w-full rounded-[10px] border border-[#ECECEC] bg-white px-2 py-2"
              >
                <option value="Low">Low</option>
                <option value="Medium">Medium</option>
                <option value="High">High</option>
              </select>
            </div>
            <div>
              <label className="text-[13px] text-[#8A8A8A]">Due Date</label>
              <input
                type="date"
                value={form.dueDate}
                onChange={(e) => setForm({ ...form, dueDate: e.target.value })}
                className="mt-1 w-full rounded-[10px] border border-[#ECECEC] px-2 py-2"
              />
            </div>
            <div>
              <label className="text-[13px] text-[#8A8A8A]">Assigned To</label>
              <select
                value={form.assignedTo}
                onChange={(e) => setForm({ ...form, assignedTo: e.target.value })}
                className="mt-1 w-full rounded-[10px] border border-[#ECECEC] bg-white px-2 py-2"
              >
                {users.map((u) => (
                  <option key={u.id} value={u.name}>
                    {u.name}
                  </option>
                ))}
              </select>
            </div>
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
              Create Task
            </button>
          </div>
        </form>
      </CrmModal>
    </div>
  );
}
