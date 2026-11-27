import Link from 'next/link';
import { Clock, MapPin } from 'lucide-react';
import { ActivityArt } from './ui';
import { type Activity } from '@/lib/activity-data';
import { activityDuration, formatAED, startingPrice, unitLabel } from '@/lib/pricing';
import { centreById } from '@/lib/centres';

export default function ActivityCard({ a, priority }: { a: Activity; priority?: boolean }) {
  const dur = activityDuration(a);
  const price = startingPrice(a);
  const cheapest = a.options.find((o) => o.price === price)!;
  return (
    <article className="group flex flex-col overflow-hidden rounded-bento border border-navy-800/10 bg-white shadow-card transition hover:-translate-y-0.5 hover:shadow-lift">
      <Link href={`/activities/${a.slug}`} className="relative block aspect-[4/3] overflow-hidden" aria-label={`${a.name}: view details`}>
        <ActivityArt
          activity={a}
          priority={priority}
          quality={78}
          sizes="(min-width:1280px) 420px, (min-width:768px) 46vw, 96vw"
        />
      </Link>
      <div className="flex flex-1 flex-col p-4 sm:p-5">
        <h3 className="text-xl font-extrabold text-navy-800"><Link href={`/activities/${a.slug}`} className="hover:text-aqua-500">{a.name}</Link></h3>
        <p className="mt-1.5 text-sm text-ink-600">{a.short}</p>
        <ul className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-[13px] font-medium text-navy-800">
          <li className="flex items-center gap-1.5"><MapPin size={14} className="text-aqua-500" />{centreById(a.centre).short} · JBR</li>
          <li className="flex items-center gap-1.5"><Clock size={14} className="text-aqua-500" />{dur ?? 'Duration confirmed on booking'}</li>
        </ul>
        <div className="mt-auto flex items-end justify-between gap-3 pt-5">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-ink-400">{a.options.length > 1 || cheapest.fromPrice ? 'From' : 'Price'}</p>
            <p className="font-display text-2xl font-extrabold leading-none text-navy-800">{formatAED(price)}</p>
            <p className="mt-1 text-xs text-ink-400">{unitLabel(cheapest)}</p>
          </div>
          <Link href={`/activities/${a.slug}#booking`} className="btn-cta !min-h-[44px] !px-5">Book now</Link>
        </div>
      </div>
    </article>
  );
}
