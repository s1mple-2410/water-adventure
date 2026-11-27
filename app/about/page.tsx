import type { Metadata } from 'next';
import Link from 'next/link';
import { SectionHeading } from '@/components/ui';
import { site } from '@/lib/site';

export const metadata: Metadata = {
  title: 'About Us',
  description: 'Water Adventure Dubai is a Dubai-based water sports company on JBR Beach, established in 2014.',
  alternates: { canonical: '/about' },
};

export default function AboutPage() {
  return (
    <>
      <section className="bg-gradient-to-br from-aqua-500 to-navy-800 py-10 text-white sm:py-16">
        <div className="container-x"><p className="eyebrow !text-white/85">About us</p>
          <h1 className="mt-2 max-w-2xl text-3xl font-extrabold !text-white sm:text-5xl">Born from a passion for water sports</h1></div>
      </section>
      <div className="container-x grid gap-10 py-12 lg:grid-cols-[1.3fr_1fr] lg:py-16">
        <div className="space-y-5 text-lg text-ink-600">
          <p>Established in {site.established}, Water Adventure Dubai is a Dubai-based company in the local leisure industry, offering a wide range of water sports to enthusiasts and international tourists.</p>
          <p>Our goal is to be the main provider of water sports activities and share them with the world, creating enriching experiences for our community in a safe, friendly and fun environment.</p>
          <p>From our two centres on JBR The Beach you can try thrill rides like jet skis and flyboard, relaxed paddling on kayaks and paddle boards, or head out on a boat tour.</p>
          <div className="flex flex-wrap gap-3 pt-2"><Link href="/activities" className="btn-cta">Explore activities</Link><Link href="/locations" className="btn-ghost">Find our centres</Link></div>
        </div>
        <div className="rounded-xl2 bg-ice-100 p-6">
          <SectionHeading title="At a glance" />
          <dl className="mt-5 space-y-4">
            {[['Established', String(site.established)], ['Based in', 'JBR Beach, Dubai, UAE'], ['Centres', '2 on JBR The Beach'], ['Categories', 'Adrenaline, relaxation and sea adventures']].map(([k, v]) => (
              <div key={k} className="flex justify-between gap-4 border-b border-navy-800/10 pb-3"><dt className="text-ink-600">{k}</dt><dd className="text-right font-bold text-navy-900">{v}</dd></div>
            ))}
          </dl>
        </div>
      </div>
    </>
  );
}
