'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';
import { Menu, ShoppingBag, X } from 'lucide-react';
import { Logo } from './ui';
import { useCart } from './CartProvider';

const links = [
  { href: '/activities', label: 'Activities' },
  { href: '/locations', label: 'Locations' },
  { href: '/about', label: 'About Us' },
  { href: '/contact', label: 'Contact' },
  { href: '/checkout', label: 'Checkout' },
];

export default function Header() {
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const pathname = usePathname();
  const { items, setOpen: setCartOpen } = useCart();
  const isHome = pathname === '/';

  useEffect(() => setOpen(false), [pathname]);
  useEffect(() => {
    const onScroll = () => {
      const next = window.scrollY > 20;
      setScrolled((prev) => (prev === next ? prev : next));
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);
  useEffect(() => {
    document.body.style.overflow = open ? 'hidden' : '';
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    window.addEventListener('keydown', onKey);
    return () => { window.removeEventListener('keydown', onKey); document.body.style.overflow = ''; };
  }, [open]);

  const transparent = isHome && !scrolled && !open;

  return (
    <header
      className={`${isHome ? 'fixed inset-x-0 top-0' : 'sticky top-0'} z-40 transition-colors duration-200 ${
        transparent
          ? 'bg-gradient-to-b from-navy-950/60 to-transparent text-white'
          : 'border-b border-white/10 bg-navy-800 text-white shadow-card'
      }`}
    >
      <div className="container-x flex h-[72px] items-center justify-between">
        <Logo light />
        <nav aria-label="Main" className="hidden items-center gap-1 md:flex">
          {links.map((l) => (
            <Link
              key={l.href}
              href={l.href}
              aria-current={pathname.startsWith(l.href) ? 'page' : undefined}
              className="rounded-full px-4 py-2 text-[15px] font-medium text-white/90 transition hover:bg-white/15 hover:text-white aria-[current=page]:bg-white/20 aria-[current=page]:font-semibold aria-[current=page]:text-white"
            >
              {l.label}
            </Link>
          ))}
          <button
            type="button"
            onClick={() => setCartOpen(true)}
            aria-label={`Open trip cart (${items.length} items)`}
            className="relative ml-1 grid h-10 w-10 place-items-center rounded-full border border-white/25 bg-white/10 text-white transition hover:bg-white/20"
          >
            <ShoppingBag size={18} />
            {items.length > 0 && (
              <span className="absolute -right-1 -top-1 grid h-5 min-w-[20px] place-items-center rounded-full bg-sun-500 px-1 text-[11px] font-extrabold text-navy-950">
                {items.length}
              </span>
            )}
          </button>
          <Link href="/activities" className="btn-cta ml-2 !min-h-[42px] !px-5 !text-sm">
            Book Now
          </Link>
        </nav>
        <div className="flex items-center gap-2 md:hidden">
          <button
            type="button"
            onClick={() => setCartOpen(true)}
            aria-label={`Open trip cart (${items.length} items)`}
            className="relative grid h-10 w-10 place-items-center rounded-full border border-white/25 bg-white/10 text-white"
          >
            <ShoppingBag size={18} />
            {items.length > 0 && (
              <span className="absolute -right-1 -top-1 grid h-5 min-w-[20px] place-items-center rounded-full bg-sun-500 px-1 text-[11px] font-extrabold text-navy-950">
                {items.length}
              </span>
            )}
          </button>
          <Link href="/activities" className="btn-cta !min-h-[40px] !px-4 !text-sm">
            Book Now
          </Link>
          <button
            onClick={() => setOpen(!open)}
            aria-expanded={open}
            aria-controls="mobile-menu"
            aria-label={open ? 'Close menu' : 'Open menu'}
            className="grid h-11 w-11 place-items-center rounded-full border border-white/25 bg-white/10 text-white"
          >
            {open ? <X size={22} /> : <Menu size={22} />}
          </button>
        </div>
      </div>
      {open && (
        <nav
          id="mobile-menu"
          aria-label="Mobile"
          className="fixed inset-x-0 top-[72px] z-40 h-[calc(100dvh-4.5rem)] overflow-y-auto bg-navy-800 px-4 pb-8 pt-4 text-white md:hidden"
        >
          <ul className="divide-y divide-white/10">
            {links.map((l) => (
              <li key={l.href}>
                <Link href={l.href} className="flex min-h-[56px] items-center font-display text-xl font-bold text-white">
                  {l.label}
                </Link>
              </li>
            ))}
          </ul>
          <Link href="/activities" className="btn-cta mt-6 w-full">
            Explore &amp; book activities
          </Link>
        </nav>
      )}
    </header>
  );
}
