'use client';

import Link from 'next/link';
import { useEffect, useMemo, useState } from 'react';
import { Search, SearchX, X } from 'lucide-react';
import ActivityCard from './ActivityCard';
import { categoryMeta, type Activity, type Category } from '@/lib/activity-data';
import { startingPrice } from '@/lib/pricing';

type Cat = 'all' | 'adrenaline' | 'relaxation' | 'sea' | 'group';
type Sort = 'recommended' | 'price-asc' | 'price-desc' | 'name';

const catChips: { id: Cat; label: string }[] = [
  { id: 'all', label: 'All activities' },
  { id: 'adrenaline', label: categoryMeta.adrenaline.label },
  { id: 'relaxation', label: categoryMeta.relaxation.label },
  { id: 'sea', label: categoryMeta.sea.label },
  { id: 'group', label: 'Family & Group' },
];

const priceBands = [
  { id: 'any', label: 'Any price', test: () => true },
  { id: 'lt150', label: 'Under AED 150', test: (p: number) => p < 150 },
  { id: '150-300', label: 'AED 150 – 300', test: (p: number) => p >= 150 && p <= 300 },
  { id: 'gt300', label: 'Over AED 300', test: (p: number) => p > 300 },
];

export default function ActivityBrowser({ activities, compact = false, initialCat = 'all', initialQuery = '', limit }: {
  activities: Activity[]; compact?: boolean; initialCat?: Cat; initialQuery?: string; limit?: number;
}) {
  const [cat, setCat] = useState<Cat>(initialCat);
  const [q, setQ] = useState(initialQuery);
  const [centre, setCentre] = useState<'all' | 'jbr-1' | 'jbr-2'>('all');
  const [band, setBand] = useState('any');
  const [sort, setSort] = useState<Sort>('recommended');

  // keep the URL shareable on the full listing page, no reload
  useEffect(() => {
    if (compact) return;
    const p = new URLSearchParams();
    if (cat !== 'all') p.set('cat', cat);
    if (q.trim()) p.set('q', q.trim());
    const s = p.toString();
    window.history.replaceState(null, '', s ? `?${s}` : window.location.pathname);
  }, [cat, q, compact]);

  const results = useMemo(() => {
    const term = q.trim().toLowerCase();
    const bandTest = priceBands.find((b) => b.id === band)!.test;
    let list = activities.filter((a) =>
      (cat === 'all' || (cat === 'group' ? a.tags.includes('group') : a.category === cat)) &&
      (centre === 'all' || a.centre === centre) &&
      bandTest(startingPrice(a)) &&
      (!term || `${a.name} ${a.short} ${categoryMeta[a.category].label}`.toLowerCase().includes(term)),
    );
    list = [...list].sort((x, y) => {
      if (sort === 'price-asc') return startingPrice(x) - startingPrice(y);
      if (sort === 'price-desc') return startingPrice(y) - startingPrice(x);
      if (sort === 'name') return x.name.localeCompare(y.name);
      return Number(!!y.popular) - Number(!!x.popular);
    });
    return list;
  }, [activities, cat, q, centre, band, sort]);

  const shown = limit ? results.slice(0, limit) : results;
  const filtered = cat !== 'all' || q || centre !== 'all' || band !== 'any';
  const reset = () => { setCat('all'); setQ(''); setCentre('all'); setBand('any'); setSort('recommended'); };

  return (
    <div>
      {compact ? (
        <div role="group" aria-label="Filter by category" className="grid grid-cols-2 gap-3 md:grid-cols-5">
          {catChips.map((c) => {
            const n = activities.filter((a) => c.id === 'all' || (c.id === 'group' ? a.tags.includes('group') : a.category === c.id)).length;
            const blurb = c.id === 'all' ? 'Everything we offer' : c.id === 'group' ? 'Fun for friends & family' : categoryMeta[c.id as Category].blurb;
            return (
              <button key={c.id} type="button" aria-pressed={cat === c.id} onClick={() => setCat(c.id)}
                className={`rounded-bento border p-4 text-left transition ${c.id === 'all' ? 'col-span-2 md:col-span-1' : ''} ${cat === c.id ? 'border-aqua-500 bg-aqua-500 text-white shadow-lift' : 'border-navy-800/10 bg-white shadow-card hover:border-aqua-500'}`}>
                <span className="block font-display text-[15px] font-extrabold leading-tight">{c.label}</span>
                <span className={`mt-1 block text-xs ${cat === c.id ? 'text-white/90' : 'text-ink-600'}`}>{blurb}</span>
                <span className={`mt-2 block text-xs font-bold ${cat === c.id ? 'text-sun-500' : 'text-aqua-600'}`}>{n} activities</span>
              </button>
            );
          })}
        </div>
      ) : (
        <div role="group" aria-label="Filter by category" className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:flex-wrap sm:px-0">
          {catChips.map((c) => (
            <button key={c.id} type="button" className="chip" aria-pressed={cat === c.id} onClick={() => setCat(c.id)}>{c.label}</button>
          ))}
        </div>
      )}

      {!compact && (
        <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-[1fr_200px_200px_200px]">
          <label className="relative block sm:col-span-2 lg:col-span-1">
            <span className="sr-only">Search activities</span>
            <Search size={18} className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-ink-400" />
            <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search e.g. jet ski, kayak…" className="field pl-11" />
          </label>
          <label><span className="sr-only">Location</span>
            <select value={centre} onChange={(e) => setCentre(e.target.value as typeof centre)} className="field">
              <option value="all">Both JBR centres</option><option value="jbr-1">Centre 1</option><option value="jbr-2">Centre 2</option>
            </select></label>
          <label><span className="sr-only">Price</span>
            <select value={band} onChange={(e) => setBand(e.target.value)} className="field">
              {priceBands.map((b) => <option key={b.id} value={b.id}>{b.label}</option>)}
            </select></label>
          <label><span className="sr-only">Sort by</span>
            <select value={sort} onChange={(e) => setSort(e.target.value as Sort)} className="field">
              <option value="recommended">Sort: Popular first</option><option value="price-asc">Price: low to high</option>
              <option value="price-desc">Price: high to low</option><option value="name">Name A–Z</option>
            </select></label>
        </div>
      )}

      <div className="mt-4 flex min-h-[28px] items-center justify-between text-sm text-ink-600" aria-live="polite">
        <p><strong className="text-navy-900">{results.length}</strong> {results.length === 1 ? 'activity' : 'activities'}{filtered ? ' match your filters' : ' available'}</p>
        {filtered && <button type="button" onClick={reset} className="inline-flex items-center gap-1 font-semibold text-aqua-700 hover:underline"><X size={14} />Clear filters</button>}
      </div>

      {shown.length ? (
        <div className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-3 2xl:grid-cols-4">
          {shown.map((a, i) => <ActivityCard key={a.slug} a={a} priority={i < 3} />)}
        </div>
      ) : (
        <div className="mt-6 rounded-xl2 border border-dashed border-navy-800/25 bg-ice-50 p-10 text-center">
          <SearchX className="mx-auto text-aqua-600" size={36} />
          <h3 className="mt-3 text-xl font-bold">No activities match</h3>
          <p className="mx-auto mt-1 max-w-sm text-sm text-ink-600">Try a different search, widen the price range or switch location. Or tell us what you have in mind and we will suggest something.</p>
          <div className="mt-5 flex flex-wrap justify-center gap-3">
            <button type="button" onClick={reset} className="btn-primary">Clear all filters</button>
            <Link href="/contact" className="btn-ghost">Ask the team</Link>
          </div>
        </div>
      )}

      {limit && results.length > limit && (
        <div className="mt-8 text-center">
          <Link href={cat === 'all' ? '/activities' : `/activities?cat=${cat}`} className="btn-primary">See all {results.length} activities</Link>
        </div>
      )}
    </div>
  );
}
