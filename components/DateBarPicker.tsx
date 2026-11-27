'use client';

import { useEffect, useId, useMemo, useRef, useState } from 'react';
import { Calendar, Check, ChevronLeft, ChevronRight, Clock, Sparkles, Sun, Sunset, X } from 'lucide-react';
import { todayISO } from '@/lib/validation';

type DateBarPickerProps = {
  date: string;
  onDateChange: (iso: string) => void;
  timePref: string;
  onTimePrefChange: (id: string) => void;
  liveSlots?: { time: string; remaining?: number }[];
  slot?: string;
  onSlotChange?: (time: string) => void;
  error?: string;
};

const TIME_OPTIONS = [
  { id: 'morning', label: 'Morning', hours: '10am – 1pm', icon: Sun },
  { id: 'afternoon', label: 'Afternoon', hours: '1pm – 4pm', icon: Sun },
  { id: 'sunset', label: 'Sunset', hours: '4pm – 7pm', icon: Sunset },
  { id: 'flexible', label: 'Flexible', hours: 'Anytime', icon: Sparkles },
] as const;

const MONTH_NAMES = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
] as const;

function pad(n: number) {
  return String(n).padStart(2, '0');
}

function buildMonthCells(year: number, month: number) {
  const first = new Date(year, month, 1, 12, 0, 0);
  const startOffset = (first.getDay() + 6) % 7; // Monday = 0
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const cells: { day: number; iso: string; inMonth: boolean }[] = [];

  for (let i = 0; i < startOffset; i++) {
    cells.push({ day: 0, iso: '', inMonth: false });
  }
  for (let day = 1; day <= daysInMonth; day++) {
    const iso = `${year}-${pad(month + 1)}-${pad(day)}`;
    cells.push({ day, iso, inMonth: true });
  }
  return cells;
}

export default function DateBarPicker({
  date,
  onDateChange,
  timePref,
  onTimePrefChange,
  liveSlots,
  slot = '',
  onSlotChange,
  error,
}: DateBarPickerProps) {
  const dayScrollRef = useRef<HTMLDivElement>(null);
  const dateInputRef = useRef<HTMLInputElement>(null);
  const today = todayISO();

  // Parse current selected date or fallback to today
  const selectedDateObj = useMemo(() => {
    if (date && /^\d{4}-\d{2}-\d{2}$/.test(date)) {
      const [y, m, d] = date.split('-').map(Number);
      return new Date(y, m - 1, d, 12, 0, 0);
    }
    const [y, m, d] = today.split('-').map(Number);
    return new Date(y, m - 1, d, 12, 0, 0);
  }, [date, today]);

  // Active view month (year + month index 0-11)
  const [viewYear, setViewYear] = useState(selectedDateObj.getFullYear());
  const [viewMonth, setViewMonth] = useState(selectedDateObj.getMonth());

  // Interactive full calendar picker toggle state
  const [showFullPicker, setShowFullPicker] = useState(false);
  const [pickerYear, setPickerYear] = useState(selectedDateObj.getFullYear());
  const [pickerMonth, setPickerMonth] = useState(selectedDateObj.getMonth());

  // Keep view in sync when date is updated externally
  useEffect(() => {
    setViewYear(selectedDateObj.getFullYear());
    setViewMonth(selectedDateObj.getMonth());
    setPickerYear(selectedDateObj.getFullYear());
    setPickerMonth(selectedDateObj.getMonth());
  }, [selectedDateObj]);

  // Generate 12 consecutive months for instant 1-click month jump (covers 3, 7, 12 months out!)
  const monthList = useMemo(() => {
    const list = [];
    const [todayY, todayM] = today.split('-').map(Number);
    const base = new Date(todayY, todayM - 1, 1, 12, 0, 0);

    for (let i = 0; i < 12; i++) {
      const mDate = new Date(base.getFullYear(), base.getMonth() + i, 1, 12, 0, 0);
      const y = mDate.getFullYear();
      const m = mDate.getMonth();
      const label = mDate.toLocaleDateString('en-US', { month: 'short' });
      const yearShort = String(y).slice(-2);
      list.push({
        year: y,
        month: m,
        label: `${label} '${yearShort}`,
        fullLabel: mDate.toLocaleDateString('en-US', { month: 'long', year: 'numeric' }),
      });
    }
    return list;
  }, [today]);

  // Generate all days in the currently viewed month
  const daysInViewMonth = useMemo(() => {
    const days = [];
    const totalDays = new Date(viewYear, viewMonth + 1, 0).getDate();

    for (let dayNum = 1; dayNum <= totalDays; dayNum++) {
      const d = new Date(viewYear, viewMonth, dayNum, 12, 0, 0);
      const iso = `${viewYear}-${pad(viewMonth + 1)}-${pad(dayNum)}`;
      const isPast = iso < today;

      const isToday = iso === today;
      const tomorrowObj = new Date();
      tomorrowObj.setDate(tomorrowObj.getDate() + 1);
      const tomorrowISO = `${tomorrowObj.getFullYear()}-${pad(tomorrowObj.getMonth() + 1)}-${pad(tomorrowObj.getDate())}`;
      const isTomorrow = iso === tomorrowISO;

      const dayName = d.toLocaleDateString('en-US', { weekday: 'short' });
      const monthName = d.toLocaleDateString('en-US', { month: 'short' });

      days.push({
        iso,
        dayNum,
        dayName,
        monthName,
        isPast,
        isToday,
        isTomorrow,
      });
    }
    return days;
  }, [viewYear, viewMonth, today]);

  // Cells for the full calendar picker
  const pickerCells = useMemo(() => {
    return buildMonthCells(pickerYear, pickerMonth);
  }, [pickerYear, pickerMonth]);

  // Switch month view and optionally select first valid day
  const pickMonth = (y: number, m: number) => {
    setViewYear(y);
    setViewMonth(m);
    setPickerYear(y);
    setPickerMonth(m);
    // If current selected date is not in this month, auto-select a valid day in that month
    const isCurrentMonth = y === selectedDateObj.getFullYear() && m === selectedDateObj.getMonth();
    if (!isCurrentMonth) {
      const [tY, tM, tD] = today.split('-').map(Number);
      const firstValidDay = (y === tY && m === tM - 1) ? tD : 1;
      const newIso = `${y}-${pad(m + 1)}-${pad(firstValidDay)}`;
      onDateChange(newIso);
    }
    dayScrollRef.current?.scrollTo({ left: 0, behavior: 'smooth' });
  };

  const shiftMonth = (delta: number) => {
    const currIdx = monthList.findIndex((item) => item.year === viewYear && item.month === viewMonth);
    const nextIdx = Math.max(0, Math.min(monthList.length - 1, currIdx + delta));
    const target = monthList[nextIdx];
    if (target) pickMonth(target.year, target.month);
  };

  // Quick shortcuts: Today, Tomorrow, This Weekend
  const setQuickDate = (type: 'today' | 'tomorrow' | 'weekend') => {
    setShowFullPicker(false);
    const base = new Date();
    if (type === 'today') {
      onDateChange(today);
      return;
    }
    if (type === 'tomorrow') {
      base.setDate(base.getDate() + 1);
      const iso = `${base.getFullYear()}-${pad(base.getMonth() + 1)}-${pad(base.getDate())}`;
      onDateChange(iso);
      return;
    }
    if (type === 'weekend') {
      const day = base.getDay();
      const daysUntilSaturday = day === 6 ? 0 : (6 - day + 7) % 7;
      base.setDate(base.getDate() + (daysUntilSaturday === 0 ? 0 : daysUntilSaturday));
      const iso = `${base.getFullYear()}-${pad(base.getMonth() + 1)}-${pad(base.getDate())}`;
      onDateChange(iso);
      return;
    }
  };

  // Toggle or open the calendar picker
  const handleTogglePicker = () => {
    const nextState = !showFullPicker;
    setShowFullPicker(nextState);
    if (nextState) {
      setPickerYear(viewYear);
      setPickerMonth(viewMonth);
    }
    // Also try opening the native picker if supported
    if (dateInputRef.current && 'showPicker' in HTMLInputElement.prototype) {
      try {
        dateInputRef.current.showPicker();
      } catch {}
    }
  };

  const currentMonthObj = monthList.find((m) => m.year === viewYear && m.month === viewMonth) ?? monthList[0];

  const dateNice = date
    ? new Date(date + 'T12:00:00').toLocaleDateString('en-GB', {
        weekday: 'short',
        day: 'numeric',
        month: 'short',
        year: 'numeric',
      })
    : '';

  return (
    <div className="space-y-4">
      {/* 1. TOP HEADER & QUICK PRESET PILLS */}
      <div>
        <div className="mb-2 flex items-center justify-between">
          <label className="text-xs font-bold uppercase tracking-wider text-ink-600">
            Select Date
          </label>
          {dateNice && (
            <span className="rounded-full bg-ice-100 border border-aqua-500/20 px-2.5 py-0.5 text-xs font-bold text-aqua-700">
              📅 {dateNice}
            </span>
          )}
        </div>

        {/* Quick shortcut pills: Today, Tomorrow, Weekend, + Interactive "Pick any date" button */}
        <div className="flex flex-wrap items-center gap-1.5 pb-2">
          <button
            type="button"
            onClick={() => setQuickDate('today')}
            className={`rounded-full px-3 py-1 text-xs font-bold transition ${
              date === today
                ? 'bg-navy-900 text-white shadow-sm'
                : 'border border-navy-800/15 bg-white text-navy-800 hover:border-aqua-500 hover:bg-sand-50'
            }`}
          >
            Today
          </button>
          <button
            type="button"
            onClick={() => setQuickDate('tomorrow')}
            className={`rounded-full px-3 py-1 text-xs font-bold transition ${
              date === daysInViewMonth.find((d) => d.isTomorrow)?.iso
                ? 'bg-navy-900 text-white shadow-sm'
                : 'border border-navy-800/15 bg-white text-navy-800 hover:border-aqua-500 hover:bg-sand-50'
            }`}
          >
            Tomorrow
          </button>
          <button
            type="button"
            onClick={() => setQuickDate('weekend')}
            className="rounded-full border border-navy-800/15 bg-white px-3 py-1 text-xs font-bold text-navy-800 hover:border-aqua-500 hover:bg-sand-50 transition"
          >
            This Weekend
          </button>

          {/* Interactive "Pick any date" button with both inline popover and native picker support */}
          <div className="relative ml-auto">
            <button
              type="button"
              onClick={handleTogglePicker}
              className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold transition cursor-pointer ${
                showFullPicker
                  ? 'bg-aqua-600 text-white shadow-sm'
                  : 'border border-dashed border-aqua-600/50 bg-ice-50 text-aqua-700 hover:bg-ice-100'
              }`}
            >
              <Calendar size={13} />
              <span>{showFullPicker ? 'Close Calendar' : 'Pick any date'}</span>
            </button>

            {/* Hidden native date input for browsers that support showPicker */}
            <input
              ref={dateInputRef}
              type="date"
              min={today}
              value={date}
              onChange={(e) => {
                if (e.target.value) {
                  onDateChange(e.target.value);
                  const [y, m] = e.target.value.split('-').map(Number);
                  setViewYear(y);
                  setViewMonth(m - 1);
                  setShowFullPicker(false);
                }
              }}
              className="sr-only"
              tabIndex={-1}
              aria-hidden="true"
            />
          </div>
        </div>

        {/* 2. INLINE EXPANDABLE FULL CALENDAR PICKER (Opens when "Pick any date" is clicked) */}
        {showFullPicker && (
          <div className="mb-3 rounded-2xl border border-aqua-500/30 bg-white p-3.5 shadow-lg ring-2 ring-aqua-500/10 transition-all">
            <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-navy-800/10">
              <div className="flex items-center gap-1.5">
                <select
                  value={pickerMonth}
                  onChange={(e) => setPickerMonth(Number(e.target.value))}
                  className="rounded-lg border border-navy-800/20 bg-sand-50/70 px-2 py-1 text-xs font-bold text-navy-900 focus:outline-none focus:border-aqua-500"
                >
                  {MONTH_NAMES.map((name, idx) => (
                    <option key={name} value={idx}>
                      {name}
                    </option>
                  ))}
                </select>

                <select
                  value={pickerYear}
                  onChange={(e) => setPickerYear(Number(e.target.value))}
                  className="rounded-lg border border-navy-800/20 bg-sand-50/70 px-2 py-1 text-xs font-bold text-navy-900 focus:outline-none focus:border-aqua-500"
                >
                  {[2026, 2027, 2028].map((y) => (
                    <option key={y} value={y}>
                      {y}
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => {
                    if (pickerMonth === 0) {
                      setPickerYear((y) => y - 1);
                      setPickerMonth(11);
                    } else {
                      setPickerMonth((m) => m - 1);
                    }
                  }}
                  className="grid h-6 w-6 place-items-center rounded-full bg-sand-50 text-navy-800 border border-navy-800/10 hover:bg-ice-50"
                  aria-label="Previous month"
                >
                  <ChevronLeft size={13} />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (pickerMonth === 11) {
                      setPickerYear((y) => y + 1);
                      setPickerMonth(0);
                    } else {
                      setPickerMonth((m) => m + 1);
                    }
                  }}
                  className="grid h-6 w-6 place-items-center rounded-full bg-sand-50 text-navy-800 border border-navy-800/10 hover:bg-ice-50"
                  aria-label="Next month"
                >
                  <ChevronRight size={13} />
                </button>
                <button
                  type="button"
                  onClick={() => setShowFullPicker(false)}
                  className="ml-1 grid h-6 w-6 place-items-center rounded-full bg-sand-100 text-ink-500 hover:text-navy-900 hover:bg-sand-200 transition"
                  aria-label="Close calendar picker"
                >
                  <X size={13} />
                </button>
              </div>
            </div>

            {/* Weekday headers */}
            <div className="mt-2 grid grid-cols-7 text-center text-[10px] font-bold text-ink-400">
              {['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su'].map((d) => (
                <span key={d} className="py-1">
                  {d}
                </span>
              ))}
            </div>

            {/* Days grid */}
            <div className="grid grid-cols-7 gap-1 text-center text-xs">
              {pickerCells.map((cell, idx) => {
                if (!cell.inMonth) {
                  return <span key={idx} className="h-8 w-8" />;
                }
                const isPast = cell.iso < today;
                const isSelected = cell.iso === date;
                return (
                  <button
                    key={cell.iso}
                    type="button"
                    disabled={isPast}
                    onClick={() => {
                      onDateChange(cell.iso);
                      setViewYear(pickerYear);
                      setViewMonth(pickerMonth);
                      setShowFullPicker(false);
                    }}
                    className={`grid h-8 w-8 place-items-center rounded-xl text-xs font-bold transition mx-auto ${
                      isSelected
                        ? 'bg-navy-900 text-white shadow-sm ring-2 ring-aqua-500'
                        : isPast
                        ? 'text-ink-300 cursor-not-allowed opacity-30'
                        : 'text-navy-900 hover:bg-ice-100 hover:text-aqua-700'
                    }`}
                  >
                    {cell.day}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* 3. HORIZONTAL MONTH JUMP BAR (Instantly select 3, 7, 12 months in advance!) */}
        <div className="rounded-2xl border border-navy-800/10 bg-sand-50/60 p-2">
          <div className="mb-1.5 flex items-center justify-between px-1">
            <span className="text-[11px] font-bold uppercase tracking-wider text-navy-900">
              {currentMonthObj.fullLabel}
            </span>
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => shiftMonth(-1)}
                disabled={viewYear === monthList[0].year && viewMonth === monthList[0].month}
                aria-label="Previous month"
                className="grid h-6 w-6 place-items-center rounded-full bg-white text-navy-800 border border-navy-800/10 hover:bg-ice-50 disabled:opacity-30 disabled:cursor-not-allowed"
              >
                <ChevronLeft size={13} />
              </button>
              <button
                type="button"
                onClick={() => shiftMonth(1)}
                disabled={viewYear === monthList[monthList.length - 1].year && viewMonth === monthList[monthList.length - 1].month}
                aria-label="Next month"
                className="grid h-6 w-6 place-items-center rounded-full bg-white text-navy-800 border border-navy-800/10 hover:bg-ice-50 disabled:opacity-30 disabled:cursor-not-allowed"
              >
                <ChevronRight size={13} />
              </button>
            </div>
          </div>

          {/* Scrollable Month Pills */}
          <div className="flex gap-1.5 overflow-x-auto pb-1 scrollbar-none">
            {monthList.map((m) => {
              const isSelected = m.year === viewYear && m.month === viewMonth;
              return (
                <button
                  key={`${m.year}-${m.month}`}
                  type="button"
                  onClick={() => pickMonth(m.year, m.month)}
                  className={`shrink-0 rounded-xl px-2.5 py-1 text-[11px] font-bold transition ${
                    isSelected
                      ? 'bg-aqua-600 text-white shadow-sm'
                      : 'bg-white border border-navy-800/10 text-navy-800 hover:border-aqua-400 hover:bg-ice-50'
                  }`}
                >
                  {m.label}
                </button>
              );
            })}
          </div>

          {/* 4. HORIZONTAL DAY STRIP FOR THE SELECTED MONTH */}
          <div className="relative mt-2">
            <div
              ref={dayScrollRef}
              className="flex gap-1.5 overflow-x-auto pb-1 pt-0.5 scrollbar-thin scrollbar-thumb-navy-800/10 scroll-smooth"
              tabIndex={0}
              role="radiogroup"
              aria-label={`Days in ${currentMonthObj.fullLabel}`}
            >
              {daysInViewMonth.map((item) => {
                const selected = item.iso === date;
                return (
                  <button
                    key={item.iso}
                    type="button"
                    role="radio"
                    aria-checked={selected}
                    disabled={item.isPast}
                    onClick={() => onDateChange(item.iso)}
                    className={`flex h-[66px] w-[56px] shrink-0 flex-col items-center justify-between rounded-xl border p-1.5 text-center transition-all ${
                      item.isPast
                        ? 'opacity-30 cursor-not-allowed bg-sand-100 border-navy-800/5 text-ink-300'
                        : selected
                        ? 'border-navy-900 bg-navy-900 text-white shadow-md ring-2 ring-aqua-500/30 scale-[1.03]'
                        : 'border-navy-800/15 bg-white text-navy-900 hover:border-aqua-400 hover:bg-ice-50/50'
                    }`}
                  >
                    <span
                      className={`text-[9px] font-extrabold uppercase tracking-tight ${
                        selected
                          ? 'text-aqua-300'
                          : item.isToday
                          ? 'text-aqua-600'
                          : item.isTomorrow
                          ? 'text-sun-600'
                          : 'text-ink-400'
                      }`}
                    >
                      {item.isToday ? 'Today' : item.isTomorrow ? 'Tmrw' : item.dayName}
                    </span>
                    <span className={`text-base font-black leading-none ${selected ? 'text-white' : 'text-navy-900'}`}>
                      {item.dayNum}
                    </span>
                    <span className={`text-[10px] font-semibold ${selected ? 'text-ice-200' : 'text-ink-400'}`}>
                      {item.monthName}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {error && (
          <p role="alert" className="mt-1.5 text-xs font-bold text-coral-600">
            {error}
          </p>
        )}
      </div>

      {/* 5. TIME OF DAY CHIPS */}
      <div>
        <label className="mb-2 block text-xs font-bold uppercase tracking-wider text-ink-600">
          Time of Day
        </label>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          {TIME_OPTIONS.map((opt) => {
            const selected = timePref === opt.id;
            const Icon = opt.icon;
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => onTimePrefChange(opt.id)}
                className={`flex flex-col items-start justify-between rounded-2xl border p-2.5 text-left transition-all ${
                  selected
                    ? 'border-aqua-500 bg-ice-50 ring-2 ring-aqua-500/20 shadow-sm'
                    : 'border-navy-800/15 bg-white hover:border-aqua-400 hover:bg-sand-50/50'
                }`}
              >
                <div className="flex w-full items-center justify-between">
                  <span className={`text-xs font-bold ${selected ? 'text-navy-900' : 'text-navy-800'}`}>
                    {opt.label}
                  </span>
                  <Icon size={14} className={selected ? 'text-aqua-600' : 'text-ink-400'} />
                </div>
                <span className="mt-1 text-[10px] font-medium text-ink-600">{opt.hours}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* 6. EXACT LIVE SLOTS (IF CONFIGURED) */}
      {liveSlots && liveSlots.length > 0 && onSlotChange && (
        <div className="rounded-2xl border border-navy-800/10 bg-ice-50/50 p-3">
          <span className="mb-2 flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-navy-900">
            <Clock size={13} className="text-aqua-600" /> Exact Time Slot
          </span>
          <div className="flex flex-wrap gap-1.5">
            {liveSlots.map((s) => {
              const selected = slot === s.time;
              return (
                <button
                  key={s.time}
                  type="button"
                  onClick={() => onSlotChange(s.time)}
                  className={`flex items-center gap-1 rounded-xl px-2.5 py-1.5 text-xs font-semibold transition ${
                    selected
                      ? 'bg-navy-900 text-white shadow-sm'
                      : 'border border-navy-800/15 bg-white text-navy-800 hover:border-aqua-400'
                  }`}
                >
                  {selected && <Check size={12} className="text-aqua-400" />}
                  {s.time}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
