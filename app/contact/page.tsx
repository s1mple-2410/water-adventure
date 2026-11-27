import type { Metadata } from 'next';
import { Mail, MapPin, MessageCircle, Phone } from 'lucide-react';
import ContactForm from '@/components/ContactForm';
import { centres } from '@/lib/centres';
import { site, whatsappLink } from '@/lib/site';

export const metadata: Metadata = {
  title: 'Contact & Booking Support',
  description: 'Call, WhatsApp or email Water Adventure Dubai, or send us a message.',
  alternates: { canonical: '/contact' },
};

export default function ContactPage() {
  const rows = [
    { I: MessageCircle, t: 'WhatsApp', v: 'Chat with the team', h: whatsappLink('Hi Water Adventure Dubai, I have a question.'), ext: true },
    { I: Phone, t: 'Phone', v: site.phone, h: site.phoneHref },
    { I: Mail, t: 'Email', v: site.email, h: `mailto:${site.email}` },
    { I: Mail, t: 'Booking changes', v: site.bookingEmail, h: `mailto:${site.bookingEmail}` },
  ];
  return (
    <>
      <section className="bg-gradient-to-br from-aqua-500 to-navy-800 py-10 text-white sm:py-14">
        <div className="container-x"><p className="eyebrow !text-white/85">Contact</p><h1 className="mt-2 text-3xl font-extrabold !text-white sm:text-5xl">We&rsquo;re happy to help</h1></div>
      </section>
      <div className="container-x grid gap-10 py-10 lg:grid-cols-[1fr_1.1fr] lg:py-14">
        <div>
          <ul className="space-y-3">
            {rows.map(({ I, t, v, h, ext }) => (
              <li key={t}><a href={h} {...(ext ? { target: '_blank', rel: 'noopener noreferrer' } : {})} className="flex min-h-[64px] items-center gap-4 rounded-xl2 border border-navy-800/10 p-4 shadow-card hover:border-aqua-600">
                <span className="grid h-11 w-11 place-items-center rounded-full bg-ice-100 text-aqua-700"><I size={22} /></span>
                <span><span className="block text-xs font-bold uppercase tracking-wide text-ink-400">{t}</span><span className="font-semibold text-navy-900">{v}</span></span></a></li>
            ))}
          </ul>
          <h2 className="mt-8 text-xl font-extrabold">Find us</h2>
          <ul className="mt-3 space-y-3">
            {centres.map((c) => <li key={c.id} className="flex gap-3"><MapPin className="mt-1 shrink-0 text-aqua-600" size={18} /><span><a className="font-semibold underline" href={c.mapsLink} target="_blank" rel="noopener noreferrer">{c.name}</a><br /><span className="text-sm text-ink-600">{c.landmark}</span></span></li>)}
          </ul>
          <div className="mt-6 overflow-hidden rounded-xl2 border border-navy-800/10"><iframe title="Map of Water Adventure Dubai, JBR" src={centres[0].mapsEmbed} className="h-64 w-full" loading="lazy" /></div>
        </div>
        <div><h2 className="mb-4 text-2xl font-extrabold">Send us a message</h2><ContactForm /></div>
      </div>
    </>
  );
}
