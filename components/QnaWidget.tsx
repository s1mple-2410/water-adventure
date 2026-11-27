'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';
import { HelpCircle, MessageCircle, X } from 'lucide-react';
import Faq, { generalFaqs } from './Faq';
import { whatsappLink } from '@/lib/site';

/** Floating side Q&A tab + slide-over popup drawer, visible from section 3 (#activities) through the end of the homepage (and on inner pages). */
export default function QnaWidget() {
  const pathname = usePathname();
  const isHome = pathname === '/';
  const [visible, setVisible] = useState(!isHome);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!isHome) {
      setVisible(true);
      return;
    }
    const checkPosition = () => {
      const sec3 = document.getElementById('activities');
      if (sec3) {
        const rect = sec3.getBoundingClientRect();
        setVisible(rect.top <= window.innerHeight * 0.85);
      } else {
        const y = window.scrollY || document.documentElement.scrollTop;
        setVisible(y >= window.innerHeight * 1.45);
      }
    };
    checkPosition();
    window.addEventListener('scroll', checkPosition, { passive: true });
    document.addEventListener('scroll', checkPosition, { passive: true });
    window.addEventListener('resize', checkPosition, { passive: true });
    return () => {
      window.removeEventListener('scroll', checkPosition);
      document.removeEventListener('scroll', checkPosition);
      window.removeEventListener('resize', checkPosition);
    };
  }, [isHome]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  if (!visible) return null;

  return (
    <>
      {/* Sleek side-edge Q&A pop-up trigger */}
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label="Open Q&A"
        aria-expanded={open}
        aria-controls="qna-side-drawer"
        className="no-print fixed right-0 top-1/2 z-30 flex -translate-y-1/2 flex-col items-center gap-1.5 rounded-l-2xl border border-r-0 border-white/20 bg-navy-800/95 px-2.5 py-3.5 text-white shadow-popover backdrop-blur-md transition hover:bg-aqua-500 sm:px-3 sm:py-4"
      >
        <HelpCircle size={18} className="text-sun-500" />
        <span className="font-display text-[11px] font-extrabold uppercase tracking-[0.18em] [writing-mode:vertical-rl] rotate-180">
          Q&amp;A
        </span>
      </button>

      {/* Slide-over Q&A Side Pop-up Drawer */}
      {open && (
        <div
          className="fixed inset-0 z-50 flex justify-end bg-navy-950/55 backdrop-blur-xs"
          onClick={() => setOpen(false)}
        >
          <aside
            id="qna-side-drawer"
            aria-label="Q&A"
            onClick={(e) => e.stopPropagation()}
            className="flex h-full w-full max-w-md flex-col bg-white shadow-lift"
          >
            <div className="flex items-center justify-between border-b border-navy-800/10 bg-navy-800 px-5 py-4 text-white">
              <div className="flex items-center gap-2.5">
                <HelpCircle size={20} className="text-sun-500" />
                <div>
                  <p className="font-display text-lg font-extrabold leading-tight !text-white">Q&amp;A</p>
                  <p className="text-xs text-white/80">Good to know before you go</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Close Q&A"
                className="grid h-10 w-10 place-items-center rounded-full bg-white/10 text-white hover:bg-white/20"
              >
                <X size={20} />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto bg-ice-50 p-5">
              <Faq items={generalFaqs} />
            </div>

            <div className="space-y-2 border-t border-navy-800/10 bg-white p-4">
              <a
                href={whatsappLink('Hi Water Adventure Dubai, I have a question.')}
                target="_blank"
                rel="noopener noreferrer"
                className="btn-teal w-full !min-h-[44px]"
              >
                <MessageCircle size={17} />
                Ask on WhatsApp
              </a>
              <Link
                href="/contact"
                onClick={() => setOpen(false)}
                className="btn-ghost w-full !min-h-[44px] !text-sm"
              >
                Contact JBR team
              </Link>
            </div>
          </aside>
        </div>
      )}
    </>
  );
}
