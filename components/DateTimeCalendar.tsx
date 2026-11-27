'use client';

import { useMemo, useState } from 'react';
import { Calendar, ChevronLeft, ChevronRight, Clock } from 'lucide-react';
import { timePrefs, timeSlots10to7, todayISO } from '@/lib/validation';

const WEEKDAYS = ['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su'];

function toISO(d: Date) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function parseISO(iso: string): Date | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(iso)) return null;
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(y, m - 1, d, 12, 0, 0);
}

function addDaysISO(iso: string, delta: number): string {
  const d = parseISO(iso);
  if (!d) return '';
  d.setDate(d.getDate() + delta);
  return toISO(d);
}

function buildMonthGrid(year: number, month: number) {
  const first = new Date(year, month, 1, 12, 0, 0);
  const startOffset = (first.getDay() + 6) % 7; // Monday = 0
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const prevMonthDays = new Date(year, month, 0).getDate();
  const cells: { day: number; iso: string; inMonth: boolean }[] = [];

  for (let i = startOffset - 1; i >= 0; i--) {
    const d = new Date(year, month - 1, prevMonthDays - i, 12, 0, 0);
    cells.push({ day: d.getDate(), iso: toISO(d), inMonth: false });
  }
  for (let day = 1; day <= daysInMonth; day++) {
    const d = new Date(year, month, day, 12, 0, 0);
    cells.push({ day, iso: toISO(d), inMonth: true });
  }
  const trailing = (7 - (cells.length % 7)) % 7;
  for (let day = 1; day <= trailing; day++) {
    const d = new Date(year, month + 1, day, 12, 0, 0);
    cells.push({ day, iso: toISO(d), inMonth: false });
  }
  return cells;
}

export const flexOptions = [
  { days: 0, label: 'Exact date' },
  { days: 1, label: '± 1 day' },
  { days: 3, label: '± 3 days' },
  { days: 7, label: '± 7 days' },
] as const;

type Props = {
  date: string;
  onDateChange: (iso: string) => void;
  timePref?: string;
  onTimePrefChange?: (id: string) => void;
  liveSlots?: { time: string; remaining?: number }[];
  slot?: string;
  onSlotChange?: (time: string) => void;
  flexDays?: number;
  onFlexChange?: (days: number) => void;
  dualMonth?: boolean;
  showQuickDays?: boolean;
  showFlex?: boolean;
  showTimeSection?: boolean;
  showHourlySelector?: boolean;
  compact?: boolean;
};

export default function DateTimeCalendar({
  date,
  onDateChange,
  timePref = 'flexible',
  onTimePrefChange,
  liveSlots,
  slot = '',
  onSlotChange,
  flexDays = 0,
  onFlexChange,
  dualMonth = true,
  showQuickDays = false,
  showFlex = false,
  showTimeSection = true,
  showHourlySelector = false,
  compact = false,
}: Props) {
  const today = todayISO();
  const baseDate = useMemo(() => parseISO(date) ?? parseISO(today)!, [date, today]);
  const [viewYear, setViewYear] = useState(baseDate.getFullYear());
  const [viewMonth, setViewMonth] = useState(baseDate.getMonth());

  const todayDate = parseISO(today)!;
  const canPrev = viewYear > todayDate.getFullYear() || (viewYear === todayDate.getFullYear() && viewMonth > todayDate.getMonth());

  // Next 18 months for instant month/year jump (makes picking 5-6+ months out 1 click)
  const monthOptions = useMemo(() => {
    const list: { key: string; year: number; month: number; shortLabel: string; fullLabel: string }[] = [];
    for (let i = 0; i < 18; i++) {
      const d = new Date(todayDate.getFullYear(), todayDate.getMonth() + i, 1, 12, 0, 0);
      const yr = d.getFullYear();
      const mo = d.getMonth();
      const shortMonth = d.toLocaleDateString('en-US', { month: 'short' });
      const shortLabel = yr !== todayDate.getFullYear() && mo === 0 ? `${shortMonth} '${String(yr).slice(2)}` : shortMonth;
      const fullLabel = d.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
      list.push({ key: `${yr}-${mo}`, year: yr, month: mo, shortLabel, fullLabel });
    }
    return list;
  }, [todayDate]);

  const quickMonths = monthOptions.slice(0, 8);

  const jumpToMonth = (year: number, month: number) => {
    setViewYear(year);
    setViewMonth(month);
  };

  const shiftMonth = (delta: number) => {
    const d = new Date(viewYear, viewMonth + delta, 1, 12, 0, 0);
    setViewYear(d.getFullYear());
    setViewMonth(d.getMonth());
  };

  const monthSpecs = useMemo(() => {
    const list = [{ year: viewYear, month: viewMonth }];
    if (dualMonth) {
      const next = new Date(viewYear, viewMonth + 1, 1, 12, 0, 0);
      list.push({ year: next.getFullYear(), month: next.getMonth() });
    }
    return list;
  }, [viewYear, viewMonth, dualMonth]);

  const rangeStart = date && flexDays > 0 ? addDaysISO(date, -flexDays) : date;
  const rangeEnd = date && flexDays > 0 ? addDaysISO(date, flexDays) : date;
  const clampedStart = rangeStart && rangeStart < today ? today : rangeStart;

  return (
    <div className={`rounded-[24px] bg-white text-ink-900 ${compact ? 'border border-[#DCE8F2] p-4 shadow-card' : 'p-5 shadow-popover sm:p-6'}`}>
      {/* Quick Day + Fast Month Jump Bar (1-click jump 1-7+ months ahead) */}
      <div className="mb-4 space-y-2.5 border-b border-[#E6EFF6] pb-3.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          {showQuickDays ? (
            <div className="flex flex-wrap gap-1.5">
              {[
                ['Today', 0],
                ['Tomorrow', 1],
              ].map(([label, offset]) => {
                const iso = addDaysISO(today, Number(offset));
                return (
                  <button
                    key={label}
                    type="button"
                    className="date-pill"
                    aria-pressed={date === iso}
                    onClick={() => {
                      onDateChange(iso);
                      const d = parseISO(iso);
                      if (d) jumpToMonth(d.getFullYear(), d.getMonth());
                    }}
                  >
                    {label}
                  </button>
                );
              })}
            </div>
          ) : (
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-ink-600">
              <Calendar size={14} className="text-aqua-500" />
              Jump to month
            </span>
          )}

          {/* Direct 18-month dropdown selector */}
          <label className="inline-flex items-center gap-1.5">
            <span className="sr-only">Jump to month and year</span>
            <select
              aria-label="Jump to month and year"
              value={`${viewYear}-${viewMonth}`}
              onChange={(e) => {
                const [y, m] = e.target.value.split('-').map(Number);
                jumpToMonth(y, m);
              }}
              className="rounded-full border border-[#D4E2EE] bg-ice-50 px-3 py-1 text-xs font-semibold text-navy-800 transition hover:border-aqua-500 focus:border-aqua-500 focus:outline-none"
            >
              {monthOptions.map((m) => (
                <option key={m.key} value={m.key}>
                  {m.fullLabel}
                </option>
              ))}
            </select>
          </label>
        </div>

        {/* 1-click quick month chips covering next 8 months */}
        <div className="no-scrollbar flex gap-1.5 overflow-x-auto pb-0.5">
          {quickMonths.map((m) => {
            const active = m.year === viewYear && m.month === viewMonth;
            return (
              <button
                key={m.key}
                type="button"
                aria-pressed={active}
                onClick={() => jumpToMonth(m.year, m.month)}
                className={`shrink-0 rounded-full border px-2.5 py-1 text-[11px] font-semibold transition ${
                  active
                    ? 'border-navy-800 bg-navy-800 text-white'
                    : 'border-[#DCE7F1] bg-white text-ink-600 hover:border-aqua-500 hover:text-navy-800'
                }`}
              >
                {m.shortLabel}
              </button>
            );
          })}
        </div>
      </div>

      {/* Dual or Single Month Calendar Grid */}
      <div className={`grid gap-6 ${dualMonth ? 'md:grid-cols-2 md:gap-8' : 'grid-cols-1'}`}>
        {monthSpecs.map(({ year, month }, idx) => {
          const cells = buildMonthGrid(year, month);
          const monthTitle = new Date(year, month, 1).toLocaleDateString('en-US', {
            month: 'long',
            year: 'numeric',
          });
          const isFirst = idx === 0;
          const isLast = idx === monthSpecs.length - 1;

          return (
            <div key={`${year}-${month}`}>
              <div className="mb-3 flex items-center justify-between">
                {isFirst ? (
                  <button
                    type="button"
                    onClick={() => shiftMonth(-1)}
                    disabled={!canPrev}
                    aria-label="Previous month"
                    className="grid h-8 w-8 place-items-center rounded-full text-navy-800 transition hover:bg-ice-100 disabled:cursor-not-allowed disabled:opacity-25"
                  >
                    <ChevronLeft size={18} />
                  </button>
                ) : (
                  <span className="w-8" aria-hidden />
                )}

                <h3 className="font-display text-[15px] font-bold tracking-tight text-ink-900">
                  {monthTitle}
                </h3>

                {isLast ? (
                  <button
                    type="button"
                    onClick={() => shiftMonth(1)}
                    aria-label="Next month"
                    className="grid h-8 w-8 place-items-center rounded-full text-navy-800 transition hover:bg-ice-100"
                  >
                    <ChevronRight size={18} />
                  </button>
                ) : (
                  <span className="w-8" aria-hidden />
                )}
              </div>

              <div className="grid grid-cols-7 text-center text-[11px] font-medium text-ink-400">
                {WEEKDAYS.map((w) => (
                  <span key={w} className="py-1.5">
                    {w}
                  </span>
                ))}
              </div>

              <div className="mt-0.5 grid grid-cols-7 gap-y-1 text-center text-[13px]">
                {cells.map((cell) => {
                  const isPast = cell.iso < today;
                  const isToday = cell.iso === today;
                  const isSelected = cell.inMonth && cell.iso === date;
                  const isRangeCap =
                    cell.inMonth &&
                    flexDays > 0 &&
                    !!date &&
                    (cell.iso === clampedStart || cell.iso === rangeEnd);
                  const isInRange =
                    cell.inMonth &&
                    flexDays > 0 &&
                    !!date &&
                    cell.iso > clampedStart &&
                    cell.iso < rangeEnd;

                  const baseDisabled = !cell.inMonth || isPast;
                  const label = String(cell.day).padStart(2, '0');

                  return (
                    <div
                      key={cell.iso}
                      className={`flex items-center justify-center py-0.5 ${
                        isInRange ? 'bg-ice-100' : ''
                      } ${isRangeCap && cell.iso === clampedStart ? 'rounded-l-xl bg-ice-100' : ''} ${
                        isRangeCap && cell.iso === rangeEnd ? 'rounded-r-xl bg-ice-100' : ''
                      }`}
                    >
                      <button
                        type="button"
                        disabled={baseDisabled}
                        onClick={() => onDateChange(cell.iso)}
                        aria-label={cell.iso}
                        aria-pressed={isSelected}
                        className={`grid h-9 w-9 place-items-center text-[13px] transition ${
                          !cell.inMonth
                            ? 'cursor-default text-ink-400/35'
                            : isPast
                              ? 'cursor-not-allowed text-ink-400/40'
                              : isSelected
                                ? 'rounded-xl bg-navy-800 font-semibold text-white shadow-sm'
                                : isRangeCap
                                  ? 'rounded-xl bg-navy-800/85 font-semibold text-white'
                                  : isToday
                                    ? 'rounded-full font-semibold text-navy-800 ring-1 ring-navy-800 hover:bg-ice-100'
                                    : isInRange
                                      ? 'rounded-lg font-medium text-navy-800 hover:bg-ice-200'
                                      : 'rounded-xl font-medium text-ink-900 hover:bg-ice-100'
                        }`}
                      >
                        {label}
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>

      {/* Bottom Time & Flexibility Pill Controls (matching reference bottom bar) */}
      {(showTimeSection || showFlex) && (
        <div className="mt-4 space-y-3 border-t border-[#E6EFF6] pt-4">
          {showTimeSection && (
            <div className="space-y-3">
              {showHourlySelector && !(liveSlots && liveSlots.length > 0) && (
                <div>
                  <div className="mb-2 flex items-center justify-between gap-2">
                    <label htmlFor="booking-time-select" className="inline-flex items-center gap-1.5 text-xs font-semibold text-navy-800">
                      <Clock size={14} className="text-aqua-500" />
                      Select time (10:00 AM – 7:00 PM)
                    </label>
                    {slot && (
                      <button
                        type="button"
                        onClick={() => onSlotChange?.('')}
                        className="text-[11px] font-semibold text-aqua-600 hover:underline"
                      >
                        Clear
                      </button>
                    )}
                  </div>
                  <select
                    id="booking-time-select"
                    aria-label="Select time (10:00 AM – 7:00 PM)"
                    value={slot}
                    onChange={(e) => {
                      const val = e.target.value;
                      onSlotChange?.(val);
                      const matched = timeSlots10to7.find((t) => t.value === val);
                      if (matched) onTimePrefChange?.(matched.pref);
                    }}
                    className="field !min-h-[42px] !text-sm mb-2"
                  >
                    <option value="">Choose an exact time (10:00 AM – 7:00 PM)</option>
                    {timeSlots10to7.map((t) => (
                      <option key={t.value} value={t.value}>
                        {t.value}
                      </option>
                    ))}
                  </select>
                  <div className="grid grid-cols-5 gap-1.5">
                    {timeSlots10to7.map((t) => (
                      <button
                        key={t.value}
                        type="button"
                        className="date-pill !min-h-[32px] !px-1.5 !text-[11px]"
                        aria-pressed={slot === t.value}
                        onClick={() => {
                          onSlotChange?.(t.value);
                          onTimePrefChange?.(t.pref);
                        }}
                      >
                        {t.value.replace(':00 ', '')}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              <div className="flex flex-wrap items-center gap-2">
                <span className="mr-1 inline-flex items-center gap-1.5 text-xs font-semibold text-ink-600">
                  <Clock size={14} className="text-aqua-500" />
                  {liveSlots && liveSlots.length > 0 ? 'Available times' : 'Or time window'}
                </span>
                {liveSlots && liveSlots.length > 0
                  ? liveSlots.map((s) => (
                      <button
                        key={s.time}
                        type="button"
                        className="date-pill"
                        aria-pressed={slot === s.time}
                        onClick={() => onSlotChange?.(s.time)}
                      >
                        {s.time}
                        {s.remaining != null && <span className="opacity-70">· {s.remaining} left</span>}
                      </button>
                    ))
                  : timePrefs.map((t) => (
                      <button
                        key={t.id}
                        type="button"
                        className="date-pill"
                        aria-pressed={timePref === t.id}
                        onClick={() => onTimePrefChange?.(t.id)}
                      >
                        {t.label}
                      </button>
                    ))}
              </div>
            </div>
          )}

          {showFlex && onFlexChange && (
            <div className="flex flex-wrap items-center gap-2">
              {flexOptions.map((f) => (
                <button
                  key={f.days}
                  type="button"
                  className="date-pill"
                  aria-pressed={flexDays === f.days}
                  onClick={() => onFlexChange(f.days)}
                >
                  {f.label}
                </button>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
