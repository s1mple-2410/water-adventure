import type { Metadata } from 'next';
import Image from 'next/image';
import Link from 'next/link';
import {
  MapPin,
  Navigation,
  Ship,
} from 'lucide-react';
import OriginalHeroSlider from '@/components/OriginalHeroSlider';
import HeroSearch from '@/components/HeroSearch';
import ActivityBrowser from '@/components/ActivityBrowser';
import CompanyProfileSection from '@/components/CompanyProfileSection';
import { SectionHeading } from '@/components/ui';
import { getActivities } from '@/lib/activities';
import { centres } from '@/lib/centres';
import { startingPrice } from '@/lib/pricing';
import { site } from '@/lib/site';

export const metadata: Metadata = {
  title: 'Water Adventure Dubai — Premier Watersports on JBR Beach',
  description:
    'Experience the best watersports in Dubai. Jet Ski, Flyboard, Jet Car, Parasailing, Boat Tours, and Kayaking on JBR Beach with certified instructors and transparent AED prices.',
  alternates: { canonical: '/' },
};

export default function Home() {
  const activities = getActivities();
  const orgJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'SportsActivityLocation',
    name: site.name,
    url: site.url,
    telephone: site.phone,
    email: site.email,
    foundingDate: String(site.established),
    address: {
      '@type': 'PostalAddress',
      streetAddress: 'JBR The Beach',
      addressLocality: 'Dubai',
      addressCountry: 'AE',
    },
    sameAs: [site.social.instagram, site.social.facebook],
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(orgJsonLd) }}
      />

      {/* 1. FULL-VIEWPORT SLIDING DUBAI HERO */}
      <OriginalHeroSlider />

      {/* 2. CHOOSE YOUR PASSION + QUICK BOOKING BAR */}
      <section id="passion" className="scroll-mt-20 bg-sand-50 py-16 lg:py-24 border-b border-navy-800/10">
        <div className="container-x">
          <SectionHeading
            align="center"
            eyebrow="TAILORED EXPERIENCES"
            title="Choose your passion"
          />
          <div className="mt-8">
            <HeroSearch
              variant="solid"
              options={activities.map((a) => ({
                slug: a.slug,
                name: a.name,
                category: a.category,
                price: startingPrice(a),
              }))}
            />
          </div>
          <div className="mt-10 grid gap-6 md:grid-cols-2">
            {/* Adrenaline Hunters Banner */}
            <Link
              href="/activities?cat=adrenaline"
              className="group relative block aspect-[16/10] overflow-hidden rounded-bento shadow-card transition hover:shadow-lift md:row-span-2 md:aspect-auto"
            >
              <Image
                src="/images/passion-adrenaline.jpg"
                alt="Adrenaline Hunters - Jet Ski, Jet Car & Flyboard"
                fill
                className="object-cover transition duration-500 group-hover:scale-105"
                sizes="(min-width: 768px) 50vw, 100vw"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-navy-950/85 via-navy-950/20 to-transparent" />
              <div className="absolute inset-x-0 bottom-0 p-6 sm:p-8">
                <span className="rounded-full bg-aqua-500 px-3.5 py-1 text-xs font-bold uppercase tracking-wider text-navy-950">
                  High Thrills
                </span>
                <h3 className="mt-3 text-2xl font-black text-white sm:text-3xl">
                  Adrenaline Hunters
                </h3>
                <p className="mt-2 text-sm text-white/85">
                  Jet Ski, Flyboard, Jet Car, Flyfish &amp; Speed Thrills past Ain Dubai.
                </p>
              </div>
            </Link>

            {/* Relaxation Seekers Banner */}
            <Link
              href="/activities?cat=relaxation"
              className="group relative block aspect-[16/7] overflow-hidden rounded-bento shadow-card transition hover:shadow-lift"
            >
              <Image
                src="/images/passion-relaxation.jpg"
                alt="Relaxation Seekers - Kayaking & Paddleboarding"
                fill
                className="object-cover transition duration-500 group-hover:scale-105"
                sizes="(min-width: 768px) 50vw, 100vw"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-navy-950/85 via-navy-950/20 to-transparent" />
              <div className="absolute inset-x-0 bottom-0 p-6">
                <span className="rounded-full bg-white/20 px-3 py-1 text-xs font-bold uppercase tracking-wider text-white backdrop-blur-sm">
                  Calm Waters
                </span>
                <h3 className="mt-2 text-xl font-black text-white sm:text-2xl">
                  Relaxation Seekers
                </h3>
                <p className="mt-1 text-xs text-white/85">
                  Single &amp; Double Kayaks, Stand-Up Paddle, Pedal Boat &amp; Scenic Glides.
                </p>
              </div>
            </Link>

            {/* Sea Lovers Banner */}
            <Link
              href="/activities?cat=sea"
              className="group relative block aspect-[16/7] overflow-hidden rounded-bento shadow-card transition hover:shadow-lift"
            >
              <Image
                src="/images/passion-sea.jpg"
                alt="Sea Lovers - Boat Tours & Sightseeing"
                fill
                className="object-cover transition duration-500 group-hover:scale-105"
                sizes="(min-width: 768px) 50vw, 100vw"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-navy-950/85 via-navy-950/20 to-transparent" />
              <div className="absolute inset-x-0 bottom-0 p-6">
                <span className="rounded-full bg-white/20 px-3 py-1 text-xs font-bold uppercase tracking-wider text-white backdrop-blur-sm">
                  Ocean Cruise
                </span>
                <h3 className="mt-2 text-xl font-black text-white sm:text-2xl">
                  Sea Lovers
                </h3>
                <p className="mt-1 text-xs text-white/85">
                  Scenic Boat Tours, 360 Jet Boat Spins &amp; Arabian Gulf Vistas.
                </p>
              </div>
            </Link>
          </div>
        </div>
      </section>

      {/* 5. CHOOSE YOUR ACTIVITY (All real pictures attached to cards) */}
      <section id="activities" className="scroll-mt-20 bg-ice-50 py-16 sm:py-24">
        <div className="container-x">
          <SectionHeading
            align="center"
            eyebrow="BEST SELLER EXPERIENCES"
            title="Choose your ACTIVITY"
            intro="You don't know which activity to choose? Here are our top activities that you can enjoy alone or along with your friends and family! Clear AED rates with instant booking."
          />

          <div className="mt-10">
            <ActivityBrowser activities={activities} compact limit={8} />
          </div>

          <p className="mt-8 text-center">
            <Link
              href="/activities"
              className="inline-flex items-center gap-2 rounded-full border border-aqua-600/30 bg-white px-7 py-3.5 text-sm font-bold text-aqua-600 shadow-sm transition hover:bg-aqua-50 hover:text-navy-900"
            >
              <span>View All {activities.length} Watersports &amp; Tours</span>
              <span>→</span>
            </Link>
          </p>

          {/* Yacht Charter Callout */}
          <div className="mt-12 flex flex-col items-start justify-between gap-5 rounded-bento bg-navy-800 p-7 text-white shadow-card sm:flex-row sm:items-center sm:p-9">
            <div className="max-w-xl">
              <p className="inline-flex items-center gap-2 font-display text-xs font-bold uppercase tracking-[.16em] text-sun-500">
                <Ship size={15} /> Private Yacht Charters &amp; Boat Tours
              </p>
              <h3 className="mt-1.5 text-2xl font-extrabold !text-white">
                Planning a private yacht or group charter?
              </h3>
              <p className="mt-1.5 text-sm text-white/85">
                Start with our JBR Boat Tour from AED 110 or message our team for private yacht charters, sunset cruises, and custom group itineraries.
              </p>
            </div>
            <div className="flex shrink-0 flex-wrap gap-3">
              <Link href="/activities/boat-tour" className="btn-cta !min-h-[44px]">
                Book boat tour
              </Link>
              <Link href="/contact" className="btn-light !min-h-[44px]">
                Request yacht quote
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* 6. HOW BOOKING WORKS */}
      <section className="bg-navy-800 py-14 text-white sm:py-20">
        <div className="container-x">
          <SectionHeading light eyebrow="Booking" title="Three steps, no account needed" />
          <ol className="mt-8 grid gap-5 md:grid-cols-3">
            {[
              [
                'Choose',
                'Pick an activity, package, date, preferred time and guests. The total updates as you go in clear AED.',
              ],
              ['Your details', 'Name, email and phone number. Nothing else is required.'],
              [
                'Review & send',
                'Check conditions and send your request. Our team confirms your slot instantly.',
              ],
            ].map(([t, d], i) => (
              <li
                key={t}
                className="rounded-bento bg-white/10 p-6 ring-1 ring-white/15 backdrop-blur-sm"
              >
                <span className="font-display text-4xl font-extrabold text-sun-500">{i + 1}</span>
                <h3 className="mt-2 text-lg font-extrabold !text-white">{t}</h3>
                <p className="mt-1 text-sm text-white/85">{d}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* 7. LOCATIONS (Choose your location) */}
      <section className="bg-white py-14 sm:py-20" id="locations">
        <div className="container-x">
          <SectionHeading
            eyebrow="Our Locations"
            title="Two centres on JBR The Beach"
            intro="Enjoy the best watersports in Dubai right in our prime JBR Beach locations!"
          />
          <div className="mt-8 grid gap-5 md:grid-cols-2">
            {centres.map((c, idx) => (
              <div
                key={c.id}
                className={`rounded-bento p-7 shadow-card ${
                  idx === 0
                    ? 'bg-ice-100 border border-ice-200'
                    : 'border border-navy-800/10 bg-white'
                }`}
              >
                <h3 className="text-xl font-extrabold text-navy-800">{c.name}</h3>
                <p className="mt-1 flex items-center gap-2 text-sm font-semibold text-aqua-600">
                  <MapPin size={16} />
                  {c.landmark}
                </p>
                <p className="mt-3 text-sm text-ink-600">{c.description}</p>
                <p className="mt-2 text-sm text-navy-800">
                  <strong>Best for:</strong> {c.focus}
                </p>
                <div className="mt-5 flex flex-wrap gap-3">
                  <a
                    href={c.mapsLink}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="btn-primary !min-h-[44px]"
                  >
                    <Navigation size={16} />
                    Directions
                  </a>
                  <a href={site.phoneHref} className="btn-ghost !min-h-[44px]">
                    Call {site.phone}
                  </a>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 8. ABOUT US SECTION (Moved right below Locations) */}
      <CompanyProfileSection />
    </>
  );
}
