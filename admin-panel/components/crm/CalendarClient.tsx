'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { ChevronLeft, ChevronRight, MapPin, Users } from 'lucide-react';
import type { CrmDeal } from '@/lib/crm-types';
import { formatShortDate, StatusBadge, StatusDot, useCrmMoney } from './CrmUi';

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export default function CalendarClient({ deals }: { deals: CrmDeal[] }) {
  const { formatMoney: formatAED } = useCrmMoney();
  const todayStr = new Date().toISOString().slice(0, 10);
  const initialDate = deals[0]?.bookingDate || todayStr;
  const [cursor, setCursor] = useState(() => {
    const d = new Date(`${initialDate}T00:00:00`);
    return Number.isNaN(d.getTime()) ? new Date() : new Date(d.getFullYear(), d.getMonth(), 1);
  });
  const [selectedDay, setSelectedDay] = useState<string>(initialDate);
  const [centre, setCentre] = useState<'all' | 'jbr-1' | 'jbr-2'>('all');

  const filteredDeals = useMemo(
    () => deals.filter((d) => (centre === 'all' ? true : d.centre === centre)),
    [deals, centre],
  );

  const byDate = useMemo(() => {
    const map = new Map<string, CrmDeal[]>();
    for (const d of filteredDeals) {
      const list = map.get(d.bookingDate) ?? [];
      list.push(d);
      map.set(d.bookingDate, list);
    }
    return map;
  }, [filteredDeals]);

  const calendarCells = useMemo(() => {
    const year = cursor.getFullYear();
    const month = cursor.getMonth();
    const firstWeekday = new Date(year, month, 1).getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const cells: { iso: string | null; day: number | null }[] = [];
    for (let i = 0; i < firstWeekday; i++) cells.push({ iso: null, day: null });
    for (let day = 1; day <= daysInMonth; day++) {
      const m = String(month + 1).padStart(2, '0');
      const dd = String(day).padStart(2, '0');
      cells.push({ iso: `${year}-${m}-${dd}`, day });
    }
    while (cells.length % 7 !== 0) cells.push({ iso: null, day: null });
    return cells;
  }, [cursor]);

  const monthLabel = cursor.toLocaleDateString('en-AE', { month: 'long', year: 'numeric' });
  const dayDeals = byDate.get(selectedDay) ?? [];

  return (
    <div className="grid gap-5">
      <div className="hidden items-center justify-between lg:flex">
        <div className="flex items-center gap-4">
          <h1 className="font-sans text-[22px] font-semibold text-[#111111]">Calendar</h1>
          <div className="flex items-center gap-1.5 rounded-[10px] border border-[#ECECEC] bg-white px-2 py-1">
            <button
              type="button"
              onClick={() => setCursor(new Date(cursor.getFullYear(), cursor.getMonth() - 1, 1))}
              className="rounded-lg p-1 text-[#555555] hover:bg-[#F4F4F4] hover:text-[#111111]"
            >
              <ChevronLeft size={16} />
            </button>
            <span className="min-w-[130px] text-center text-[13px] font-semibold text-[#111111]">{monthLabel}</span>
            <button
              type="button"
              onClick={() => setCursor(new Date(cursor.getFullYear(), cursor.getMonth() + 1, 1))}
              className="rounded-lg p-1 text-[#555555] hover:bg-[#F4F4F4] hover:text-[#111111]"
            >
              <ChevronRight size={16} />
            </button>
          </div>
        </div>

        <select
          value={centre}
          onChange={(e) => setCentre(e.target.value as 'all' | 'jbr-1' | 'jbr-2')}
          className="rounded-[10px] border border-[#ECECEC] bg-white px-3 py-2 text-[13px]"
        >
          <option value="all">All JBR Centres</option>
          <option value="jbr-1">Centre 1 · Opposite Starbucks</option>
          <option value="jbr-2">Centre 2 · Left of Flying Cup</option>
        </select>
      </div>

      <div className="grid gap-5 lg:grid-cols-[2fr_1fr]">
        <section className="overflow-hidden rounded-[18px] border border-[#ECECEC] bg-white p-5">
          <div className="mb-4 flex items-center justify-between lg:hidden">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setCursor(new Date(cursor.getFullYear(), cursor.getMonth() - 1, 1))}
                className="rounded-lg border border-[#ECECEC] p-1.5"
              >
                <ChevronLeft size={15} />
              </button>
              <span className="text-[14px] font-semibold text-[#111111]">{monthLabel}</span>
              <button
                type="button"
                onClick={() => setCursor(new Date(cursor.getFullYear(), cursor.getMonth() + 1, 1))}
                className="rounded-lg border border-[#ECECEC] p-1.5"
              >
                <ChevronRight size={15} />
              </button>
            </div>
            <select
              value={centre}
              onChange={(e) => setCentre(e.target.value as 'all' | 'jbr-1' | 'jbr-2')}
              className="rounded-[10px] border border-[#ECECEC] bg-white px-2.5 py-1.5 text-[12px]"
            >
              <option value="all">All Centres</option>
              <option value="jbr-1">Centre 1</option>
              <option value="jbr-2">Centre 2</option>
            </select>
          </div>

          <div className="grid grid-cols-7 overflow-hidden rounded-[12px] border border-[#ECECEC]">
            {WEEKDAYS.map((w) => (
              <div
                key={w}
                className="border-b border-r border-[#ECECEC] bg-[#FAFAFA] py-2.5 text-center text-[12px] font-medium text-[#8A8A8A] last:border-r-0"
              >
                {w}
              </div>
            ))}
            {calendarCells.map((cell, idx) => {
              if (!cell.iso) {
                return <div key={idx} className="min-h-[92px] border-b border-r border-[#ECECEC] bg-[#FAFAFA]" />;
              }
              const items = byDate.get(cell.iso) ?? [];
              const isSelected = cell.iso === selectedDay;
              const isToday = cell.iso === todayStr;
              return (
                <button
                  key={cell.iso}
                  type="button"
                  onClick={() => setSelectedDay(cell.iso!)}
                  className={`flex min-h-[92px] flex-col border-b border-r border-[#ECECEC] p-2 text-left transition ${
                    isSelected ? 'bg-[#F4F4F4] ring-1 ring-inset ring-[#111111]' : 'bg-white hover:bg-[#FAFAFA]'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span
                      className={`inline-flex h-6 w-6 items-center justify-center rounded-full text-[12px] font-semibold ${
                        isToday ? 'bg-[#111111] text-white' : 'text-[#1F1F1F]'
                      }`}
                    >
                      {cell.day}
                    </span>
                    {items.length > 0 && (
                      <span className="text-[11px] font-medium text-[#8A8A8A]">{items.length}</span>
                    )}
                  </div>
                  <div className="mt-1.5 space-y-1">
                    {items.slice(0, 3).map((d) => (
                      <div
                        key={d.id}
                        className="flex items-center gap-1.5 truncate rounded-md bg-[#F4F4F4] px-1.5 py-0.5 text-[11px] font-medium text-[#111111]"
                      >
                        <StatusDot kind="deal" status={d.status} />
                        <span className="truncate">{d.items[0]?.activityName ?? d.title}</span>
                      </div>
                    ))}
                    {items.length > 3 && (
                      <div className="px-1 text-[11px] text-[#8A8A8A]">+{items.length - 3} more</div>
                    )}
                  </div>
                </button>
              );
            })}
          </div>
        </section>

        <section className="rounded-[18px] border border-[#ECECEC] bg-white p-6">
          <div className="mb-4 flex items-center justify-between border-b border-[#ECECEC] pb-3">
            <div>
              <h3 className="font-sans text-[17px] font-semibold text-[#111111]">{formatShortDate(selectedDay)}</h3>
              <p className="text-[13px] text-[#8A8A8A]">{dayDeals.length} scheduled booking(s)</p>
            </div>
            <Link href="/deals" className="text-[13px] text-[#8A8A8A] hover:text-[#111111]">
              All Deals
            </Link>
          </div>

          {dayDeals.length === 0 ? (
            <div className="py-10 text-center text-[#8A8A8A]">No bookings on this date.</div>
          ) : (
            <div className="space-y-3">
              {dayDeals.map((d) => (
                <Link
                  key={d.id}
                  href={`/deals/${d.id}`}
                  className="block rounded-[14px] border border-[#ECECEC] p-4 transition hover:border-[#BDBDBD]"
                >
                  <div className="flex items-start justify-between gap-2">
                    <span className="font-semibold text-[#111111]">{d.title}</span>
                    <span className="font-semibold text-[#111111]">{formatAED(d.dealValueAED)}</span>
                  </div>
                  <div className="mt-1.5 flex flex-wrap items-center gap-2 text-[12px] text-[#8A8A8A]">
                    <span className="capitalize">{d.slot || d.timePref}</span>
                    <span>·</span>
                    <span className="inline-flex items-center gap-1">
                      <Users size={12} />
                      {d.guests}
                    </span>
                    <span>·</span>
                    <span className="inline-flex items-center gap-1">
                      <MapPin size={12} />
                      {d.centre === 'jbr-1' ? 'Centre 1' : 'Centre 2'}
                    </span>
                  </div>
                  <div className="mt-3 flex items-center justify-between">
                    <StatusBadge kind="deal" status={d.status} />
                    <span className="font-mono text-[11px] text-[#8A8A8A]">{d.reference || d.id}</span>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
