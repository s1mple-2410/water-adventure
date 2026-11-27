import Link from 'next/link';
import { Mail, MapPin, MessageCircle, Phone } from 'lucide-react';
import { Logo } from './ui';
import { site, whatsappLink } from '@/lib/site';
import { centres } from '@/lib/centres';

const Instagram = ({ size = 20 }: { size?: number }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden><rect x="3" y="3" width="18" height="18" rx="5" /><circle cx="12" cy="12" r="4" /><circle cx="17.5" cy="6.5" r=".6" fill="currentColor" /></svg>
);
const Facebook = ({ size = 20 }: { size?: number }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M14 8h3V4h-3a4 4 0 0 0-4 4v3H7v4h3v6h4v-6h3l1-4h-4V8Z" /></svg>
);

export default function Footer() {
  return (
    <footer className="bg-navy-800 text-white/85">
      <div className="container-x grid gap-10 py-14 md:grid-cols-2 lg:grid-cols-4">
        <div>
          <Logo light />
          <p className="mt-4 max-w-xs text-sm">Water sports on JBR Beach, Dubai. Operating since {site.established}.</p>
          <div className="mt-5 flex gap-3">
            <a href={site.social.instagram} target="_blank" rel="noopener noreferrer" aria-label="Instagram" className="grid h-11 w-11 place-items-center rounded-full bg-white/10 hover:bg-white/20"><Instagram size={20} /></a>
            <a href={site.social.facebook} target="_blank" rel="noopener noreferrer" aria-label="Facebook" className="grid h-11 w-11 place-items-center rounded-full bg-white/10 hover:bg-white/20"><Facebook size={20} /></a>
          </div>
        </div>
        <div>
          <h3 className="text-sm font-bold uppercase tracking-widest !text-white">Explore</h3>
          <ul className="mt-4 space-y-1 text-sm">
            {[['/activities', 'All activities'], ['/locations', 'Locations'], ['/about', 'About us'], ['/contact', 'Contact & booking support']].map(([h, l]) => (
              <li key={h}><Link href={h} className="inline-block py-1.5 hover:text-white">{l}</Link></li>
            ))}
          </ul>
        </div>
        <div>
          <h3 className="text-sm font-bold uppercase tracking-widest !text-white">Our centres</h3>
          <ul className="mt-4 space-y-3 text-sm">
            {centres.map((c) => (
              <li key={c.id} className="flex gap-2"><MapPin size={16} className="mt-0.5 shrink-0 text-aqua-400" />
                <span><a href={c.mapsLink} target="_blank" rel="noopener noreferrer" className="font-semibold text-white hover:underline">{c.name}</a><br />{c.landmark}</span></li>
            ))}
          </ul>
        </div>
        <div>
          <h3 className="text-sm font-bold uppercase tracking-widest !text-white">Booking support</h3>
          <ul className="mt-4 space-y-1 text-sm">
            <li><a href={site.phoneHref} className="flex items-center gap-2 py-1.5 hover:text-white"><Phone size={16} className="text-aqua-400" />{site.phone}</a></li>
            <li><a href={whatsappLink('Hi Water Adventure Dubai, I have a question.')} target="_blank" rel="noopener noreferrer" className="flex items-center gap-2 py-1.5 hover:text-white"><MessageCircle size={16} className="text-aqua-400" />WhatsApp us</a></li>
            <li><a href={`mailto:${site.email}`} className="flex items-center gap-2 py-1.5 hover:text-white"><Mail size={16} className="text-aqua-400" />{site.email}</a></li>
          </ul>
        </div>
      </div>
      <div className="border-t border-white/10">
        <div className="container-x flex flex-col gap-2 py-5 text-xs sm:flex-row sm:justify-between">
          <p>© {new Date().getFullYear()} Water Adventure Dubai. All rights reserved.</p>
          <p className="flex gap-4">
            <Link href="/privacy-policy" className="hover:text-white">Privacy policy</Link>
            <Link href="/terms-conditions" className="hover:text-white">Terms &amp; conditions</Link>
            <a href={process.env.NEXT_PUBLIC_CRM_URL || 'http://localhost:3001'} target="_blank" rel="noopener noreferrer" className="hover:text-white">Staff CRM</a>
          </p>
        </div>
      </div>
    </footer>
  );
}
