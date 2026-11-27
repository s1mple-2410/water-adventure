'use client';

import { useRouter } from 'next/navigation';
import { useEffect, useMemo, useRef, useState } from 'react';
import { CalendarDays, Check, ChevronDown, Minus, Plus, Search, Users, Waves } from 'lucide-react';
import DateTimeCalendar from './DateTimeCalendar';
import { categoryMeta, type Category } from '@/lib/activity-data';
import { formatAED } from '@/lib/pricing';
import { timePrefs, todayISO } from '@/lib/validation';

export type HeroSearchOption = {
  slug: string;
  name: string;
  category?: Category;
  price?: number;
};

function addDays(iso: string, n: number) {
  const [y, m, d] = iso.split('-').map(Number);
  const dt = new Date(y, m - 1, d, 12, 0, 0);
  dt.setDate(dt.getDate() + n);
  return `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}-${String(dt.getDate()).padStart(2, '0')}`;
}

function formatDateChip(iso: string) {
  if (!iso) return '';
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(y, m - 1, d, 12, 0, 0).toLocaleDateString('en-US', {
    weekday: 'short',
    month: 'short',
    day: '2-digit',
  });
}

/** Reference-matched search pill with custom Activity Type menu & Date/Time picker. */
export default function HeroSearch({
  options,
  variant = 'glass',
}: {
  options: HeroSearchOption[];
  variant?: 'glass' | 'solid';
}) {
  const router = useRouter();
  const rootRef = useRef<HTMLDivElement>(null);
  const [slug, setSlug] = useState('');
  const [actFilter, setActFilter] = useState('');
  const [date, setDate] = useState(() => addDays(todayISO(), 1));
  const [timePref, setTimePref] = useState<string>('morning');
  const [flexDays, setFlexDays] = useState<number>(3);
  const [guests, setGuests] = useState(2);
  const [openAct, setOpenAct] = useState(false);
  const [openCal, setOpenCal] = useState(false);

  useEffect(() => {
    const onDown = (e: MouseEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) {
        setOpenCal(false);
        setOpenAct(false);
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpenCal(false);
        setOpenAct(false);
      }
    };
    document.addEventListener('mousedown', onDown);
    window.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDown);
      window.removeEventListener('keydown', onKey);
    };
  }, []);

  const selectedActivity = options.find((o) => o.slug === slug);

  const groupedOptions = useMemo(() => {
    const q = actFilter.trim().toLowerCase();
    const filtered = options.filter((o) => !q || o.name.toLowerCase().includes(q));
    const groups: { key: string; label: string; items: HeroSearchOption[] }[] = [];
    (['adrenaline', 'relaxation', 'sea'] as Category[]).forEach((cat) => {
      const items = filtered.filter((o) => o.category === cat);
      if (items.length) groups.push({ key: cat, label: categoryMeta[cat].label, items });
    });
    const uncategorized = filtered.filter((o) => !o.category);
    if (uncategorized.length) groups.push({ key: 'other', label: 'Activities', items: uncategorized });
    return groups;
  }, [options, actFilter]);

  const go = (e: React.FormEvent) => {
    e.preventDefault();
    setOpenCal(false);
    setOpenAct(false);
    if (!slug) return router.push('/activities');
    const p = new URLSearchParams({ book: '1', guests: String(guests) });
    if (date) p.set('date', date);
    if (timePref) p.set('time', timePref);
    router.push(`/activities/${slug}?${p}`);
  };

  const timeLabel = timePrefs.find((t) => t.id === timePref)?.label ?? 'Morning';
  const dateDisplay = date
    ? `${formatDateChip(date)} · ${timeLabel}${flexDays > 0 ? ` (± ${flexDays} ${flexDays === 1 ? 'day' : 'days'})` : ''}`
    : 'Choose date & time';

  return (
    <div ref={rootRef} className="relative mx-auto w-full max-w-4xl">
      <form
        onSubmit={go}
        aria-label="Quick activity search"
        className={`rounded-[24px] p-2 text-white shadow-lift backdrop-blur-md md:rounded-full ${
          variant === 'solid'
            ? 'border border-navy-700/40 bg-navy-800/95'
            : 'border border-white/35 bg-white/15'
        }`}
      >
        <div className="grid items-center gap-2 md:grid-cols-[1.2fr_auto_1.35fr_auto_0.95fr_auto]">
          {/* Synced native select kept sr-only for keyboard/form/test accessibility */}
          <select
            aria-label="Activity"
            value={slug}
            onChange={(e) => setSlug(e.target.value)}
            className="sr-only"
          >
            <option value="">Activity Type</option>
            {options.map((o) => (
              <option key={o.slug} value={o.slug}>
                {o.name}
              </option>
            ))}
          </select>

          {/* Custom modern Activity Type dropdown trigger */}
          <button
            type="button"
            onClick={() => {
              setOpenAct((v) => !v);
              setOpenCal(false);
            }}
            aria-expanded={openAct}
            aria-controls="hero-activity-dropdown"
            className={`flex min-h-[48px] w-full items-center justify-between gap-2 rounded-full px-4 text-left text-sm font-medium transition ${
              openAct ? 'bg-white/20 text-white' : 'text-white hover:bg-white/10'
            }`}
          >
            <span className="flex min-w-0 items-center gap-3">
              <Waves size={18} className="shrink-0 text-white/90" aria-hidden />
              <span className="truncate font-display font-medium">
                {selectedActivity ? selectedActivity.name : 'Activity Type'}
              </span>
            </span>
            <ChevronDown
              size={15}
              className={`shrink-0 text-white/80 transition-transform ${openAct ? 'rotate-180' : ''}`}
              aria-hidden
            />
          </button>

          <span className="hidden h-7 w-px bg-white/35 md:block" aria-hidden />

          {/* Date & Time popover trigger */}
          <button
            type="button"
            onClick={() => {
              setOpenCal((v) => !v);
              setOpenAct(false);
            }}
            aria-expanded={openCal}
            aria-controls="hero-datetime-popover"
            className={`flex min-h-[48px] items-center gap-3 rounded-full px-4 text-left text-sm font-medium transition ${
              openCal ? 'bg-white/20 text-white' : 'text-white hover:bg-white/10'
            }`}
          >
            <CalendarDays size={18} className="shrink-0 text-white/90" aria-hidden />
            <span className="truncate">{dateDisplay}</span>
          </button>

          <span className="hidden h-7 w-px bg-white/35 md:block" aria-hidden />

          {/* Guests stepper */}
          <div
            className="flex min-h-[48px] items-center justify-between rounded-full px-3 text-white"
            role="group"
            aria-label="Participants"
          >
            <Users size={18} className="ml-1 shrink-0 text-white/90" aria-hidden />
            <button
              type="button"
              onClick={() => setGuests(Math.max(1, guests - 1))}
              aria-label="Fewer participants"
              className="grid h-9 w-9 place-items-center rounded-full text-white/90 transition hover:bg-white/20"
            >
              <Minus size={15} />
            </button>
            <span className="min-w-[4.75rem] text-center text-sm font-medium" aria-live="polite">
              {guests} {guests === 1 ? 'guest' : 'guests'}
            </span>
            <button
              type="button"
              onClick={() => setGuests(Math.min(10, guests + 1))}
              aria-label="More participants"
              className="grid h-9 w-9 place-items-center rounded-full text-white/90 transition hover:bg-white/20"
            >
              <Plus size={15} />
            </button>
          </div>

          {/* Bright yellow CTA pill */}
          <button type="submit" className="btn-cta !min-h-[48px] w-full !px-7 md:w-auto">
            <Search size={17} />
            {slug ? 'Check & book' : 'Search'}
          </button>
        </div>
      </form>

      {/* Custom Activity Type Dropdown Menu */}
      {openAct && (
        <div
          id="hero-activity-dropdown"
          role="listbox"
          aria-label="Choose water activity"
          className="relative z-40 mt-3 w-full max-w-md rounded-[24px] bg-white p-4 text-left text-ink-900 shadow-popover md:absolute md:left-0"
        >
          <div className="relative mb-3">
            <Search size={15} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-ink-400" />
            <input
              type="search"
              value={actFilter}
              onChange={(e) => setActFilter(e.target.value)}
              placeholder="Filter activities (jet ski, flyboard, kayak…)"
              className="w-full rounded-full border border-[#DCE7F1] bg-ice-50 py-2 pl-9 pr-3 text-sm text-ink-900 placeholder:text-ink-400 focus:border-aqua-500 focus:outline-none"
            />
          </div>

          <div className="max-h-72 space-y-3 overflow-y-auto pr-1">
            <button
              type="button"
              onClick={() => {
                setSlug('');
                setOpenAct(false);
              }}
              className={`flex w-full items-center justify-between rounded-xl px-3 py-2 text-sm transition ${
                slug === '' ? 'bg-navy-800 font-semibold text-white' : 'hover:bg-ice-100 text-navy-800 font-medium'
              }`}
            >
              <span>Browse all activities</span>
              {slug === '' && <Check size={15} />}
            </button>

            {groupedOptions.map((grp) => (
              <div key={grp.key}>
                <p className="px-3 pb-1 font-display text-[11px] font-bold uppercase tracking-wider text-aqua-600">
                  {grp.label}
                </p>
                <ul className="space-y-0.5">
                  {grp.items.map((o) => {
                    const active = o.slug === slug;
                    return (
                      <li key={o.slug}>
                        <button
                          type="button"
                          onClick={() => {
                            setSlug(o.slug);
                            setOpenAct(false);
                          }}
                          className={`flex w-full items-center justify-between rounded-xl px-3 py-2 text-left text-sm transition ${
                            active
                              ? 'bg-navy-800 font-semibold text-white'
                              : 'text-ink-900 hover:bg-ice-100'
                          }`}
                        >
                          <span className="truncate font-medium">{o.name}</span>
                          <span className="ml-2 flex shrink-0 items-center gap-2">
                            {o.price != null && (
                              <span
                                className={`rounded-full px-2 py-0.5 text-[11px] font-bold ${
                                  active ? 'bg-white/20 text-white' : 'bg-ice-100 text-navy-800'
                                }`}
                              >
                                {formatAED(o.price)}
                              </span>
                            )}
                            {active && <Check size={14} />}
                          </span>
                        </button>
                      </li>
                    );
                  })}
                </ul>
              </div>
            ))}

            {groupedOptions.length === 0 && (
              <p className="py-4 text-center text-xs text-ink-400">No activities match &ldquo;{actFilter}&rdquo;.</p>
            )}
          </div>
        </div>
      )}

      {/* Floating Dual-Month White Calendar & Time Card */}
      {openCal && (
        <div
          id="hero-datetime-popover"
          className="relative z-40 mx-auto mt-3 w-full max-w-[660px] text-left md:absolute md:left-1/2 md:-translate-x-1/2"
        >
          <DateTimeCalendar
            date={date}
            onDateChange={setDate}
            timePref={timePref}
            onTimePrefChange={setTimePref}
            flexDays={flexDays}
            onFlexChange={setFlexDays}
            dualMonth
            showFlex
            showTimeSection
          />
        </div>
      )}
    </div>
  );
}
