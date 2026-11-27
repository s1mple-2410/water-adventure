'use client';

import { usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';
import { whatsappLink } from '@/lib/site';

/** Floating round WhatsApp button in bottom-right corner */
export default function QuickActionsBar() {
  const pathname = usePathname();
  const isHome = pathname === '/';
  const isActivityDetail = pathname.startsWith('/activities/') && pathname !== '/activities';
  const [pastHero, setPastHero] = useState(!isHome);

  useEffect(() => {
    if (!isHome) {
      setPastHero(true);
      return;
    }
    const checkScroll = () => {
      const y = window.scrollY || document.documentElement.scrollTop;
      const threshold = Math.max(480, window.innerHeight * 0.72);
      setPastHero(y >= threshold);
    };
    checkScroll();
    window.addEventListener('scroll', checkScroll, { passive: true });
    return () => window.removeEventListener('scroll', checkScroll);
  }, [isHome]);

  if (!pastHero) return null;

  return (
    <aside aria-label="WhatsApp quick contact">
      <a
        href={whatsappLink('Hi Water Adventure Dubai! I would like to book an activity or ask a question.')}
        target="_blank"
        rel="noopener noreferrer"
        aria-label="Chat with us on WhatsApp"
        className={`fixed z-40 flex items-center justify-center rounded-full bg-[#25D366] text-white shadow-xl shadow-emerald-700/25 transition-all duration-300 hover:scale-110 hover:bg-[#20ba59] hover:shadow-2xl hover:shadow-emerald-700/40 active:scale-95 group ${
          isActivityDetail
            ? 'bottom-20 right-4 sm:bottom-6 sm:right-6 h-14 w-14'
            : 'bottom-6 right-5 sm:bottom-6 sm:right-6 h-14 w-14'
        }`}
      >
        {/* Pulsing online indicator badge */}
        <span className="absolute -top-1 -right-1 flex h-3.5 w-3.5">
          <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-300 opacity-75"></span>
          <span className="relative inline-flex rounded-full h-3.5 w-3.5 bg-emerald-400 border-2 border-white"></span>
        </span>

        {/* Official WhatsApp SVG Logo */}
        <svg
          className="h-7 w-7 fill-white transition-transform duration-200 group-hover:scale-105"
          viewBox="0 0 24 24"
          aria-hidden="true"
        >
          <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z" />
        </svg>

        {/* Tooltip on desktop hover */}
        <span className="pointer-events-none absolute right-full mr-3 hidden whitespace-nowrap rounded-xl bg-navy-950/90 px-3 py-1.5 text-xs font-bold text-white shadow-lg backdrop-blur-sm group-hover:md:inline-block">
          Chat with us on WhatsApp
        </span>
      </a>
    </aside>
  );
}
