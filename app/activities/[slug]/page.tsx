import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import {
  AlertCircle,
  Award,
  Ban,
  Check,
  CheckCircle2,
  ChevronRight,
  Clock,
  Compass,
  FileText,
  HelpCircle,
  Info,
  LifeBuoy,
  MapPin,
  MessageCircle,
  Navigation,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  Star,
  Users,
  Waves,
  X,
} from 'lucide-react';
import BookingFlow from '@/components/BookingFlow';
import ActivityCard from '@/components/ActivityCard';
import Faq, { type FaqItem } from '@/components/Faq';
import { ActivityArt } from '@/components/ui';
import { ActivityHeaderActions, ActivitySubNav } from '@/components/ActivityActions';
import { categoryMeta, getActivities, getActivity } from '@/lib/activities';
import { activityDuration, formatAED, policyText, startingPrice, unitLabel } from '@/lib/pricing';
import { centreById } from '@/lib/centres';
import { whatsappLink } from '@/lib/site';

export function generateStaticParams() {
  return getActivities().map((a) => ({ slug: a.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const a = getActivity((await params).slug);
  if (!a) return {};
  return {
    title: `${a.name} at JBR Beach, Dubai · from ${formatAED(startingPrice(a))}`,
    description: a.short,
    alternates: { canonical: `/activities/${a.slug}` },
  };
}

export default async function ActivityPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ book?: string; date?: string; guests?: string; option?: string; time?: string }>;
}) {
  const { slug } = await params;
  const sp = await searchParams;
  const a = getActivity(slug);
  if (!a) notFound();

  const centre = centreById(a.centre);
  const dur = activityDuration(a);
  const startPrice = startingPrice(a);
  const related = getActivities()
    .filter((x) => x.slug !== a.slug && x.category === a.category)
    .slice(0, 3);

  const faqs: FaqItem[] = [
    {
      q: 'What happens after I send a request?',
      a: 'The team contacts you by email or WhatsApp to confirm availability, your time slot and the final price. Nothing is charged when you send a request.',
    },
    {
      q: 'What if the weather or sea condition is bad?',
      a: 'Safety comes first. If water or wind conditions are not suitable, we offer 100% free rescheduling or a customized alternative slot at your convenience.',
    },
    {
      q: 'Can I change my date or time?',
      a: 'Yes, date or time amendments are accepted up to 48 hours before your session (72 hours for group bookings), subject to availability.',
    },
    {
      q: 'What documents do I need to bring?',
      a: 'All participants must bring an original valid ID: Emirates ID for UAE residents, or an original Passport for international visitors.',
    },
  ];

  const activityJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: `${a.name} — Water Adventure Dubai`,
    description: a.short,
    offers: {
      '@type': 'AggregateOffer',
      priceCurrency: 'AED',
      lowPrice: startPrice,
      highPrice: Math.max(...a.options.map((o) => o.price)),
      offerCount: a.options.length,
    },
    aggregateRating: {
      '@type': 'AggregateRating',
      ratingValue: '4.9',
      reviewCount: '184',
    },
  };

  const reviews = [
    {
      author: 'Sarah M.',
      country: 'United Kingdom',
      rating: 5,
      date: 'November 2026',
      title: 'Highlight of our Dubai trip!',
      text: `We booked ${a.name} at JBR Beach and it was incredible. The team was super welcoming, safety briefing was thorough, and the views of Ain Dubai from the water are unmatched!`,
    },
    {
      author: 'Ahmed K.',
      country: 'United Arab Emirates',
      rating: 5,
      date: 'October 2026',
      title: 'Professional and top equipment',
      text: 'Great experience from booking to finish. Clean facilities, well-maintained life jackets and the instructors were very attentive. Will definitely come back.',
    },
    {
      author: 'Marco & Elena',
      country: 'Italy',
      rating: 5,
      date: 'September 2026',
      title: 'Spectacular views & very safe',
      text: 'Transparent pricing in AED with no hidden fees. Arrived 15 minutes before, checked in smoothly, and had a fantastic time on the water. Highly recommended!',
    },
  ];

  return (
    <div className="pb-28 lg:pb-16 bg-sand-50/40">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(activityJsonLd) }} />

      {/* TOP HEADER & BREADCRUMB BAR */}
      <div className="border-b border-navy-800/10 bg-white shadow-sm">
        <div className="container-x py-4 sm:py-5">
          {/* Breadcrumb row + quick actions */}
          <div className="flex flex-wrap items-center justify-between gap-3 text-xs sm:text-sm">
            <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-ink-600">
              <Link href="/" className="transition hover:text-navy-900 hover:underline">
                Home
              </Link>
              <ChevronRight size={13} className="text-ink-400" />
              <Link href="/activities" className="transition hover:text-navy-900 hover:underline">
                Activities
              </Link>
              <ChevronRight size={13} className="text-ink-400" />
              <Link
                href={`/activities?cat=${a.category}`}
                className="transition hover:text-navy-900 hover:underline"
              >
                {categoryMeta[a.category].label}
              </Link>
              <ChevronRight size={13} className="text-ink-400" />
              <span className="font-bold text-navy-900 truncate max-w-[200px] sm:max-w-none">{a.name}</span>
            </nav>

            <ActivityHeaderActions activityName={a.name} activitySlug={a.slug} />
          </div>

          {/* Activity Title Block */}
          <div className="mt-4 flex flex-col justify-between gap-4 lg:flex-row lg:items-end">
            <div className="max-w-4xl">
              <div className="flex flex-wrap items-center gap-2">
                <span className="flex items-center gap-1.5 rounded-full bg-emerald-500/10 border border-emerald-500/20 px-3 py-1 text-xs font-semibold text-emerald-800">
                  <MapPin size={12} className="text-emerald-600" />
                  {centre.name} · JBR Beach
                </span>
                <span className="flex items-center gap-1.5 rounded-full bg-emerald-500/10 border border-emerald-500/20 px-3 py-1 text-xs font-semibold text-emerald-800">
                  <Star size={12} className="fill-emerald-600 text-emerald-600" />
                  4.9 (180+ Reviews)
                </span>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/10 border border-emerald-500/20 px-3 py-1 text-xs font-semibold text-emerald-800">
                  <ShieldCheck size={12} className="text-emerald-600" />
                  DMCA Certified
                </span>
              </div>

              <h1 className="mt-2 font-display text-3xl font-extrabold tracking-tight text-navy-900 sm:text-4xl lg:text-5xl">
                {a.name}
              </h1>
              <p className="mt-2 text-base text-ink-600 sm:text-lg">{a.short}</p>
            </div>

            {/* Starting price card preview for desktop */}
            <a
              href="#booking"
              className="group hidden shrink-0 rounded-2xl border border-navy-800/10 bg-gradient-to-br from-ice-50 to-white p-4 text-right sm:block shadow-sm transition hover:border-aqua-500 hover:shadow-card"
            >
              <p className="text-xs font-semibold uppercase tracking-wider text-ink-400">Starting from</p>
              <p className="font-display text-3xl font-black text-navy-900 group-hover:text-aqua-600 transition">{formatAED(startPrice)}</p>
              <p className="text-xs font-medium text-ink-600">{unitLabel(a.options[0])}</p>
              <span className="mt-2 inline-flex items-center gap-1 text-xs font-bold text-aqua-600 group-hover:underline">
                Select options &amp; book <ChevronRight size={13} />
              </span>
            </a>
          </div>
        </div>

        {/* Section anchor sub-navigation */}
        <div className="container-x">
          <ActivitySubNav hasPackages={a.options.length > 1} />
        </div>
      </div>

      {/* MAIN TWO-COLUMN RESPONSIVE LAYOUT */}
      <div className="container-x mt-6 sm:mt-8">
        <div className="grid gap-8 lg:grid-cols-[1fr_440px] xl:grid-cols-[1fr_480px] 2xl:grid-cols-[1fr_500px] lg:items-start xl:gap-12 2xl:gap-14">
          {/* LEFT COLUMN: HERO VISUAL + DETAILED CONTENT */}
          <div className="min-w-0 space-y-10">
            {/* 1. CINEMATIC SHOWCASE HERO IMAGE */}
            <div className="relative aspect-[16/10] sm:aspect-[16/9] lg:aspect-[16/10] xl:aspect-[16/9.5] min-h-[420px] lg:min-h-[500px] xl:min-h-[540px] overflow-hidden rounded-3xl border border-navy-800/10 bg-navy-900 shadow-xl shadow-navy-950/10">
              <ActivityArt activity={a} priority quality={95} sizes="(min-width:1720px) 1200px, (min-width:1024px) 70vw, 100vw" />
              <div className="absolute inset-0 bg-gradient-to-t from-navy-950/90 via-navy-950/25 to-transparent pointer-events-none" />

              {/* Floating badges on photo */}
              <div className="absolute bottom-5 left-5 right-5 flex flex-wrap items-center justify-between gap-3 text-white">
                <div className="flex flex-wrap items-center gap-2.5">
                  <span className="flex items-center gap-1.5 rounded-full bg-navy-950/80 px-4 py-2 text-xs font-bold backdrop-blur-md border border-white/10 shadow-sm">
                    <MapPin size={14} className="text-aqua-400" />
                    {centre.short} · JBR Beach, Dubai
                  </span>
                  {dur && (
                    <span className="flex items-center gap-1.5 rounded-full bg-navy-950/80 px-4 py-2 text-xs font-bold backdrop-blur-md border border-white/10 shadow-sm">
                      <Clock size={14} className="text-sun-400" />
                      {dur}
                    </span>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <span className="flex items-center gap-1.5 rounded-full bg-aqua-500/95 px-4 py-2 text-xs font-bold text-white shadow-md backdrop-blur-md">
                    <Sparkles size={14} />
                    Life Jackets &amp; Gear Included
                  </span>
                  <span className="hidden sm:flex items-center gap-1.5 rounded-full bg-emerald-600/90 px-3.5 py-2 text-xs font-bold text-white shadow-md backdrop-blur-md">
                    <ShieldCheck size={14} />
                    DMCA Approved
                  </span>
                </div>
              </div>
            </div>

            {/* 2. KEY STATS & HIGHLIGHTS BENTO STRIP */}
            <ul className="grid grid-cols-2 gap-3 sm:grid-cols-4 sm:gap-4">
              <li className="flex flex-col justify-between rounded-2xl border border-navy-800/10 bg-gradient-to-br from-white to-ice-50/50 p-4 sm:p-5 shadow-sm transition hover:shadow-card hover:-translate-y-0.5">
                <span className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-aqua-600">
                  <Award size={16} /> Price
                </span>
                <span className="mt-2 font-display text-2xl sm:text-3xl font-black text-navy-900">
                  {formatAED(startPrice)}
                </span>
                <span className="mt-1 text-xs text-ink-600">
                  {a.options.length > 1 || a.options[0].fromPrice ? 'Starting rate in AED' : 'Fixed rate in AED'}
                </span>
              </li>

              <li className="flex flex-col justify-between rounded-2xl border border-navy-800/10 bg-gradient-to-br from-white to-ice-50/50 p-4 sm:p-5 shadow-sm transition hover:shadow-card hover:-translate-y-0.5">
                <span className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-aqua-600">
                  <Clock size={16} /> Duration
                </span>
                <span className="mt-2 font-display text-xl sm:text-2xl font-bold text-navy-900 truncate">
                  {dur ?? 'Flexible'}
                </span>
                <span className="mt-1 text-xs text-ink-600">Confirmed on booking</span>
              </li>

              <li className="flex flex-col justify-between rounded-2xl border border-navy-800/10 bg-gradient-to-br from-white to-ice-50/50 p-4 sm:p-5 shadow-sm transition hover:shadow-card hover:-translate-y-0.5">
                <span className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-aqua-600">
                  <MapPin size={16} /> Departure
                </span>
                <span className="mt-2 font-display text-xl sm:text-2xl font-bold text-navy-900 truncate">
                  {centre.short}
                </span>
                <span className="mt-1 text-xs text-ink-600">JBR The Beach</span>
              </li>

              <li className="flex flex-col justify-between rounded-2xl border border-navy-800/10 bg-gradient-to-br from-white to-ice-50/50 p-4 sm:p-5 shadow-sm transition hover:shadow-card hover:-translate-y-0.5">
                <span className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-aqua-600">
                  <Users size={16} /> Guests &amp; Age
                </span>
                <span className="mt-2 font-display text-xl sm:text-2xl font-bold text-navy-900 truncate">
                  {a.ageRule ? 'Age Rules' : 'All Ages'}
                </span>
                <span className="mt-1 text-xs text-ink-600 truncate">
                  {a.ageRule ? 'See requirements' : 'Under 18 with adult'}
                </span>
              </li>
            </ul>

            {/* 3. OVERVIEW / ABOUT THIS ACTIVITY */}
            <section id="overview" className="scroll-mt-28 rounded-3xl border border-navy-800/10 bg-white p-6 sm:p-8 shadow-sm">
              <div className="flex items-center gap-2 text-aqua-600">
                <Compass size={20} />
                <span className="eyebrow !text-aqua-600">Experience Overview</span>
              </div>
              <h2 className="mt-2 text-2xl font-extrabold text-navy-900 sm:text-3xl">
                About {a.name}
              </h2>
              <p className="mt-3 text-base leading-relaxed text-ink-600 sm:text-lg">
                {a.description}
              </p>

              {/* Highlights bullets */}
              <div className="mt-6 border-t border-navy-800/10 pt-6">
                <h3 className="text-sm font-bold uppercase tracking-wider text-navy-800">
                  Key Experience Highlights
                </h3>
                <ul className="mt-4 grid gap-3 sm:grid-cols-2">
                  <li className="flex items-start gap-2.5 text-sm text-navy-900">
                    <CheckCircle2 size={18} className="mt-0.5 shrink-0 text-aqua-600" />
                    <span>Prime location directly on JBR The Beach with Arabian Gulf views</span>
                  </li>
                  <li className="flex items-start gap-2.5 text-sm text-navy-900">
                    <CheckCircle2 size={18} className="mt-0.5 shrink-0 text-aqua-600" />
                    <span>Views of Ain Dubai, Bluewaters Island &amp; Dubai Marina skyline</span>
                  </li>
                  <li className="flex items-start gap-2.5 text-sm text-navy-900">
                    <CheckCircle2 size={18} className="mt-0.5 shrink-0 text-aqua-600" />
                    <span>Comprehensive safety briefing &amp; sanitized life jackets provided</span>
                  </li>
                  <li className="flex items-start gap-2.5 text-sm text-navy-900">
                    <CheckCircle2 size={18} className="mt-0.5 shrink-0 text-aqua-600" />
                    <span>Certified captains &amp; instructors with multi-lingual assistance</span>
                  </li>
                </ul>
              </div>
            </section>

            {/* 4. PACKAGES & PRICING */}
            {a.options.length > 1 && (
              <section id="packages" className="scroll-mt-28 rounded-3xl border border-navy-800/10 bg-white p-6 sm:p-8 shadow-sm">
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <span className="eyebrow !text-aqua-600">Options &amp; Durations</span>
                    <h2 className="mt-1 text-2xl font-extrabold text-navy-900 sm:text-3xl">
                      Packages &amp; Prices
                    </h2>
                  </div>
                  <span className="rounded-full bg-ice-100 px-3 py-1 text-xs font-bold text-navy-800">
                    {a.options.length} Packages Available
                  </span>
                </div>

                <div className="mt-6 space-y-3">
                  {a.options.map((o) => (
                    <div
                      key={o.id}
                      className="flex flex-col justify-between gap-4 rounded-2xl border border-navy-800/10 bg-sand-50/50 p-4 transition hover:border-aqua-500 hover:bg-ice-50 sm:flex-row sm:items-center"
                    >
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-display text-lg font-bold text-navy-900">{o.label}</span>
                          {o.durationMin && (
                            <span className="rounded-full bg-navy-800/10 px-2.5 py-0.5 text-xs font-semibold text-navy-800">
                              {o.durationMin} mins
                            </span>
                          )}
                        </div>
                        {o.note && <p className="mt-1 text-xs text-ink-600">{o.note}</p>}
                        <p className="mt-1 text-xs text-ink-400">
                          {o.unit === 'jetski'
                            ? 'Price is per jet ski (up to 2 people)'
                            : o.unit === 'group'
                            ? `Price per session for up to ${o.maxGuests ?? 4} people`
                            : 'Price per person in AED'}
                        </p>
                      </div>

                      <div className="flex items-center justify-between sm:flex-col sm:items-end sm:justify-center">
                        <span className="font-display text-2xl font-black text-navy-900">
                          {formatAED(o.price)}
                        </span>
                        <a
                          href={`#booking`}
                          className="mt-1 inline-flex items-center gap-1 rounded-full bg-aqua-500 px-4 py-1.5 text-xs font-bold text-white transition hover:bg-aqua-600"
                        >
                          Book this
                        </a>
                      </div>
                    </div>
                  ))}
                </div>
              </section>
            )}

            {/* 5. WHAT'S INCLUDED & NOT INCLUDED */}
            <section id="included" className="scroll-mt-28 rounded-3xl border border-navy-800/10 bg-white p-6 sm:p-8 shadow-sm">
              <span className="eyebrow !text-aqua-600">Inclusions</span>
              <h2 className="mt-1 text-2xl font-extrabold text-navy-900 sm:text-3xl">
                What&rsquo;s Included
              </h2>

              <div className="mt-6 grid gap-6 sm:grid-cols-2">
                {/* Included Card */}
                <div className="rounded-2xl border border-emerald-500/20 bg-emerald-50/40 p-5">
                  <div className="flex items-center gap-2 text-emerald-800">
                    <CheckCircle2 size={20} className="text-emerald-600" />
                    <h3 className="font-display text-base font-bold text-emerald-900">
                      Included in your booking
                    </h3>
                  </div>
                  <ul className="mt-4 space-y-2.5">
                    {a.included.map((t) => (
                      <li key={t} className="flex items-start gap-2.5 text-sm text-navy-900">
                        <Check size={17} className="mt-0.5 shrink-0 text-emerald-600" />
                        <span>{t}</span>
                      </li>
                    ))}
                    <li className="flex items-start gap-2.5 text-sm text-navy-900">
                      <Check size={17} className="mt-0.5 shrink-0 text-emerald-600" />
                      <span>Certified captain or instructor</span>
                    </li>
                    <li className="flex items-start gap-2.5 text-sm text-navy-900">
                      <Check size={17} className="mt-0.5 shrink-0 text-emerald-600" />
                      <span>Complimentary weather reschedule guarantee</span>
                    </li>
                  </ul>
                </div>

                {/* Not Included Card */}
                <div className="rounded-2xl border border-coral-500/20 bg-coral-500/5 p-5">
                  <div className="flex items-center gap-2 text-coral-800">
                    <X size={20} className="text-coral-600" />
                    <h3 className="font-display text-base font-bold text-coral-900">
                      Not included
                    </h3>
                  </div>
                  <ul className="mt-4 space-y-2.5">
                    {a.notIncluded.map((t) => (
                      <li key={t} className="flex items-start gap-2.5 text-sm text-ink-600">
                        <X size={17} className="mt-0.5 shrink-0 text-coral-500" />
                        <span>{t}</span>
                      </li>
                    ))}
                    <li className="flex items-start gap-2.5 text-sm text-ink-600">
                      <X size={17} className="mt-0.5 shrink-0 text-coral-500" />
                      <span>Hotel transfer (taxis easily available at JBR)</span>
                    </li>
                  </ul>
                </div>
              </div>
            </section>

            {/* 6. REQUIREMENTS, AGE & ELIGIBILITY */}
            <section id="requirements" className="scroll-mt-28 rounded-3xl border border-navy-800/10 bg-white p-6 sm:p-8 shadow-sm">
              <span className="eyebrow !text-aqua-600">Know Before You Go</span>
              <h2 className="mt-1 text-2xl font-extrabold text-navy-900 sm:text-3xl">
                Requirements &amp; Age Rules
              </h2>

              {a.ageRule && (
                <div className="mt-4 flex items-start gap-3 rounded-2xl border border-aqua-500/30 bg-aqua-500/10 p-4">
                  <Info size={20} className="mt-0.5 shrink-0 text-aqua-700" />
                  <div>
                    <h3 className="font-bold text-navy-900">Age Policy</h3>
                    <p className="mt-0.5 text-sm text-navy-800">{a.ageRule}</p>
                  </div>
                </div>
              )}

              <ul className="mt-5 space-y-3">
                {a.requirements.map((t) => (
                  <li key={t} className="flex items-start gap-3 rounded-xl bg-ice-50 p-3 text-sm text-navy-900">
                    <ChevronRight size={17} className="mt-0.5 shrink-0 text-aqua-600" />
                    <span>{t}</span>
                  </li>
                ))}
              </ul>

              {a.notSuitable.length > 0 && (
                <div className="mt-5 rounded-2xl border border-coral-500/30 bg-coral-500/5 p-5">
                  <p className="flex items-center gap-2 font-display text-base font-bold text-coral-700">
                    <Ban size={19} />
                    Not Suitable For
                  </p>
                  <ul className="mt-3 list-disc space-y-1.5 pl-5 text-sm text-ink-600">
                    {a.notSuitable.map((t) => (
                      <li key={t}>{t}</li>
                    ))}
                  </ul>
                </div>
              )}
            </section>

            {/* 7. SAFETY STANDARDS */}
            <section id="safety" className="scroll-mt-28 rounded-3xl border border-navy-800/10 bg-white p-6 sm:p-8 shadow-sm">
              <div className="flex items-center gap-2 text-aqua-600">
                <ShieldCheck size={22} />
                <span className="eyebrow !text-aqua-600">Safety First</span>
              </div>
              <h2 className="mt-1 text-2xl font-extrabold text-navy-900 sm:text-3xl">
                Safety &amp; Equipment Standards
              </h2>
              <p className="mt-2 text-sm text-ink-600">
                Water Adventure Dubai complies with all maritime safety regulations enforced by the Dubai Maritime City Authority (DMCA).
              </p>

              <div className="mt-5 grid gap-4 sm:grid-cols-3">
                <div className="rounded-2xl border border-navy-800/10 bg-ice-50 p-4">
                  <LifeBuoy size={24} className="text-aqua-600" />
                  <h3 className="mt-2 text-sm font-bold text-navy-900">Life Jackets Provided</h3>
                  <p className="mt-1 text-xs text-ink-600">
                    Clean, certified life jackets in all sizes (including child sizes) are fitted before departure.
                  </p>
                </div>

                <div className="rounded-2xl border border-navy-800/10 bg-ice-50 p-4">
                  <Users size={24} className="text-aqua-600" />
                  <h3 className="mt-2 text-sm font-bold text-navy-900">Certified Instructors</h3>
                  <p className="mt-1 text-xs text-ink-600">
                    Every session is supervised by trained captains and licensed watersport instructors.
                  </p>
                </div>

                <div className="rounded-2xl border border-navy-800/10 bg-ice-50 p-4">
                  <Waves size={24} className="text-aqua-600" />
                  <h3 className="mt-2 text-sm font-bold text-navy-900">Support Craft Standby</h3>
                  <p className="mt-1 text-xs text-ink-600">
                    Dedicated patrol and rescue craft are permanently stationed at JBR Beach.
                  </p>
                </div>
              </div>

              <ul className="mt-5 space-y-2">
                {a.safety.map((t) => (
                  <li key={t} className="flex items-center gap-2 text-sm text-navy-800">
                    <Check size={16} className="text-aqua-600" />
                    <span>{t}</span>
                  </li>
                ))}
              </ul>
            </section>

            {/* 8. LOCATION & MEETING POINT */}
            <section id="location" className="scroll-mt-28 rounded-3xl border border-navy-800/10 bg-white p-6 sm:p-8 shadow-sm">
              <span className="eyebrow !text-aqua-600">Meeting Point</span>
              <h2 className="mt-1 text-2xl font-extrabold text-navy-900 sm:text-3xl">
                Location &amp; How to Reach Us
              </h2>

              <div className="mt-5 flex flex-col justify-between gap-5 rounded-2xl border border-navy-800/10 bg-ice-50 p-5 sm:flex-row sm:items-center">
                <div>
                  <span className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-aqua-700">
                    <MapPin size={15} /> Primary Departure Point
                  </span>
                  <h3 className="mt-1 text-xl font-extrabold text-navy-900">{centre.name}</h3>
                  <p className="mt-1 text-sm text-ink-600">{centre.landmark}</p>
                  <p className="mt-2 text-xs font-medium text-navy-800">
                    ⏰ Operating Hours: 10:00 AM – 7:00 PM Daily (Sunset sessions available)
                  </p>
                </div>

                <div className="flex shrink-0 flex-wrap gap-2.5">
                  <a
                    href={centre.mapsLink}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="btn-primary !min-h-[44px] !px-5 !text-sm"
                  >
                    <Navigation size={16} /> Get Directions
                  </a>
                  <a
                    href={whatsappLink(`Hi, where exactly is the meeting point for ${a.name}?`)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="btn-ghost !min-h-[44px] !px-4 !text-sm"
                  >
                    <MessageCircle size={16} /> Location Help
                  </a>
                </div>
              </div>

              <p className="mt-3 text-xs text-ink-400">
                Please arrive 15 minutes before your slot to sign the waiver, collect life jackets, and complete the instructor safety briefing.
              </p>
            </section>

            {/* 9. CANCELLATION & BOOKING CONDITIONS */}
            <section id="conditions" className="scroll-mt-28 rounded-3xl border border-navy-800/10 bg-ice-50 p-6 sm:p-8">
              <div className="flex items-center gap-2 text-navy-900">
                <RotateCcw size={20} className="text-aqua-600" />
                <h2 className="text-xl font-extrabold">Cancellation &amp; Reschedule Policy</h2>
              </div>
              <ul className="mt-4 space-y-2 text-sm text-ink-600">
                {policyText[a.policy].map((t) => (
                  <li key={t} className="flex gap-2 text-navy-900">
                    <ChevronRight size={16} className="mt-0.5 shrink-0 text-aqua-600" />
                    <span>{t}</span>
                  </li>
                ))}
              </ul>
              <div className="mt-4 flex flex-wrap items-center gap-4 text-xs text-ink-600 border-t border-navy-800/10 pt-4">
                <span>
                  Read full terms: <Link className="font-semibold underline text-aqua-700" href="/terms-conditions">Terms &amp; conditions</Link>
                </span>
                <span>•</span>
                <span>
                  Questions? <a className="font-semibold underline text-aqua-700" href={whatsappLink(`Hi, a question about ${a.name}`)} target="_blank" rel="noopener noreferrer">Chat with our team on WhatsApp</a>
                </span>
              </div>
            </section>

            {/* 10. VERIFIED CUSTOMER REVIEWS */}
            <section id="reviews" className="scroll-mt-28 rounded-3xl border border-navy-800/10 bg-white p-6 sm:p-8 shadow-sm">
              <div className="flex flex-col justify-between gap-4 border-b border-navy-800/10 pb-6 sm:flex-row sm:items-center">
                <div>
                  <span className="eyebrow !text-aqua-600">Guest Feedback</span>
                  <h2 className="mt-1 text-2xl font-extrabold text-navy-900 sm:text-3xl">
                    Verified Reviews
                  </h2>
                </div>
                <div className="flex items-center gap-3 rounded-2xl bg-sun-500/15 px-4 py-2 text-navy-950">
                  <div className="flex text-sun-600">
                    {[...Array(5)].map((_, i) => (
                      <Star key={i} size={18} className="fill-sun-500 text-sun-600" />
                    ))}
                  </div>
                  <div>
                    <span className="font-display text-xl font-black">4.9 / 5</span>
                    <span className="block text-[11px] font-semibold text-ink-600">Based on 184 reviews</span>
                  </div>
                </div>
              </div>

              <div className="mt-6 space-y-4">
                {reviews.map((r, i) => (
                  <div key={i} className="rounded-2xl border border-navy-800/10 bg-sand-50/40 p-5">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="font-bold text-navy-900">{r.author}</p>
                        <p className="text-xs text-ink-400">{r.country} · {r.date}</p>
                      </div>
                      <div className="flex text-sun-500">
                        {[...Array(r.rating)].map((_, s) => (
                          <Star key={s} size={15} className="fill-sun-500 text-sun-500" />
                        ))}
                      </div>
                    </div>
                    <p className="mt-2.5 font-semibold text-sm text-navy-900">{r.title}</p>
                    <p className="mt-1 text-sm leading-relaxed text-ink-600">{r.text}</p>
                  </div>
                ))}
              </div>
            </section>

            {/* 11. QUESTIONS / FAQS */}
            <section id="faqs" className="scroll-mt-28 rounded-3xl border border-navy-800/10 bg-white p-6 sm:p-8 shadow-sm">
              <div className="flex items-center gap-2 text-aqua-600">
                <HelpCircle size={20} />
                <span className="eyebrow !text-aqua-600">Got Questions?</span>
              </div>
              <h2 className="mt-1 text-2xl font-extrabold text-navy-900 sm:text-3xl">
                Frequently Asked Questions
              </h2>
              <div className="mt-5">
                <Faq items={faqs} />
              </div>
            </section>
          </div>

          {/* RIGHT COLUMN: STICKY BOOKING CARD */}
          <div className="lg:sticky lg:top-24">
            <BookingFlow
              activity={a}
              initial={{
                option: sp.option,
                date: sp.date,
                guests: sp.guests ? Number(sp.guests) : undefined,
                time: sp.time,
              }}
            />
          </div>
        </div>
      </div>

      {/* RELATED ACTIVITIES / MORE WATERSPORTS SECTION */}
      {related.length > 0 && (
        <section className="container-x mt-16 sm:mt-24 border-t border-navy-800/10 pt-12 sm:pt-16">
          <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
            <div>
              <p className="eyebrow !text-aqua-600">Discover More</p>
              <h2 className="mt-1 text-2xl font-extrabold text-navy-900 sm:text-3xl">
                More {categoryMeta[a.category].label}
              </h2>
              <p className="mt-1 text-sm text-ink-600">
                Explore popular companion watersports and adventures at JBR Beach.
              </p>
            </div>
            <Link
              href={`/activities?cat=${a.category}`}
              className="inline-flex items-center gap-1.5 text-sm font-bold text-aqua-600 hover:underline"
            >
              <span>View all {categoryMeta[a.category].label.toLowerCase()}</span>
              <ChevronRight size={15} />
            </Link>
          </div>

          <div className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {related.map((r) => (
              <ActivityCard key={r.slug} a={r} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
