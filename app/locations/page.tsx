import type { Metadata } from 'next';
import Link from 'next/link';
import { MapPin, Navigation, Phone } from 'lucide-react';
import { centres } from '@/lib/centres';
import { getActivities } from '@/lib/activities';
import { site } from '@/lib/site';

export const metadata: Metadata = {
  title: 'Our Centres on JBR Beach',
  description: 'Two Water Adventure Dubai centres on JBR The Beach, with map, directions and the activities at each.',
  alternates: { canonical: '/locations' },
};

export default function LocationsPage() {
  const acts = getActivities();
  return (
    <>
      <section className="bg-gradient-to-br from-aqua-500 to-navy-800 py-10 text-white sm:py-14">
        <div className="container-x"><p className="eyebrow !text-white/85">Locations</p><h1 className="mt-2 text-3xl font-extrabold !text-white sm:text-5xl">Two centres, one beach</h1>
          <p className="mt-3 max-w-xl text-white/85">Both are on the public beach at JBR The Beach, a short walk apart.</p></div>
      </section>
      <div className="container-x space-y-12 py-10 sm:py-14">
        {centres.map((c, i) => {
          const here = acts.filter((a) => a.centre === c.id);
          return (
            <section key={c.id} aria-labelledby={c.id} className="grid gap-6 lg:grid-cols-2">
              <div className={i % 2 ? 'lg:order-2' : ''}>
                <h2 id={c.id} className="text-3xl font-extrabold">{c.name}</h2>
                <p className="mt-2 flex items-center gap-2 font-semibold text-aqua-700"><MapPin size={18} />{c.landmark}</p>
                <p className="mt-3 text-ink-600">{c.description}</p>
                <h3 className="mt-6 text-lg font-extrabold">Activities here</h3>
                <ul className="mt-2 flex flex-wrap gap-2">{here.map((a) => <li key={a.slug}><Link href={`/activities/${a.slug}`} className="chip !min-h-[40px] !text-[13px]">{a.name}</Link></li>)}</ul>
                <p className="mt-3 text-xs text-ink-400">Activity-to-centre assignment follows the original site (Centre 2 = non-motorised). Other assignments to be confirmed by the business.</p>
                <dl className="mt-6 space-y-1 text-sm"><dt className="inline font-bold">Opening hours: </dt><dd className="inline text-ink-600">to be confirmed. Please check with the team when you book.</dd></dl>
                <div className="mt-6 flex flex-wrap gap-3">
                  <a href={c.mapsLink} target="_blank" rel="noopener noreferrer" className="btn-cta"><Navigation size={18} />Get directions</a>
                  <a href={site.phoneHref} className="btn-ghost"><Phone size={18} />{site.phone}</a>
                </div>
              </div>
              <div className={`overflow-hidden rounded-xl2 border border-navy-800/10 shadow-card ${i % 2 ? 'lg:order-1' : ''}`}>
                <iframe title={`Map of ${c.name}`} src={c.mapsEmbed} className="h-[320px] w-full sm:h-[420px]" loading="lazy" referrerPolicy="no-referrer-when-downgrade" />
              </div>
            </section>
          );
        })}
      </div>
    </>
  );
}
