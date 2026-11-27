import type { Metadata } from 'next';
import ActivityBrowser from '@/components/ActivityBrowser';
import { getActivities } from '@/lib/activities';

export const metadata: Metadata = {
  title: 'Water Sports Activities & Prices',
  description: 'Compare every Water Adventure Dubai activity at JBR Beach: jet ski, flyboard, jet boat, parasailing, kayak and more, with prices in AED.',
  alternates: { canonical: '/activities' },
};

const cats = ['adrenaline', 'relaxation', 'sea', 'group'] as const;

export default async function ActivitiesPage({ searchParams }: { searchParams: Promise<{ cat?: string; category?: string; q?: string }> }) {
  const sp = await searchParams;
  const rawCat = sp.cat ?? sp.category ?? '';
  const cat = (cats as readonly string[]).includes(rawCat) ? (rawCat as (typeof cats)[number]) : 'all';
  return (
    <>
      <section className="bg-gradient-to-br from-aqua-500 to-navy-800 py-10 text-white sm:py-14">
        <div className="container-x">
          <p className="eyebrow !text-white/85">Activities</p>
          <h1 className="mt-2 text-3xl font-extrabold !text-white sm:text-5xl">All water activities at JBR</h1>
          <p className="mt-3 max-w-xl text-white/85">Search, filter and compare in one place. Prices are starting prices in AED.</p>
        </div>
      </section>
      <section className="py-8 sm:py-12">
        <div className="container-x">
          <ActivityBrowser activities={getActivities()} initialCat={cat} initialQuery={sp.q ?? ''} />
          <div className="mt-10 flex flex-col items-start justify-between gap-4 rounded-bento bg-ice-100 p-6 sm:flex-row sm:items-center">
            <div>
              <p className="eyebrow">Charters &amp; Groups</p>
              <p className="mt-1 font-display text-xl font-extrabold text-navy-800">Looking for a private yacht charter or group boat?</p>
              <p className="mt-1 text-sm text-ink-600">We also arrange boat tours and custom multi-activity packages from JBR Beach.</p>
            </div>
            <a href="/contact" className="btn-primary shrink-0 !min-h-[44px]">Inquire about yacht charters</a>
          </div>
        </div>
      </section>
    </>
  );
}
