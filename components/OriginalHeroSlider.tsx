'use client';

import { useEffect, useState, useCallback } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { ArrowDown, ChevronLeft, ChevronRight } from 'lucide-react';
import { site } from '@/lib/site';

const slides = [
  {
    image: '/images/hero-luxury/slide-1-jetski-2k.jpg',
    alt: 'Jet Ski adventure across turquoise waters with Dubai Marina and Burj Al Arab skyline',
    label: 'Jet Ski · JBR & Burj Al Arab Views',
    href: '/activities/jet-ski',
  },
  {
    image: '/images/hero-luxury/slide-2-flyboard-2k.jpg',
    alt: 'Flyboarding above the Arabian Gulf with Dubai skyline backdrop',
    label: 'Flyboard · Arabian Gulf',
    href: '/activities/flyboard',
  },
  {
    image: '/images/hero-luxury/slide-3-parasailing-2k.jpg',
    alt: 'Parasailing high above JBR Beach overlooking the Dubai coastline',
    label: 'Parasailing · Dubai Coastline',
    href: '/activities/parasailing',
  },
  {
    image: '/images/hero-luxury/slide-4-speedboat-2k.jpg',
    alt: 'Luxury speedboat charter cruising off JBR Beach with Dubai skyline',
    label: 'Private Boat & Speedboat Tours · JBR',
    href: '/activities/boat-tour',
  },
];

/** Full-viewport luxury Dubai hero with crisp unoptimized 2K photography and smooth horizontal slide animation. */
export default function OriginalHeroSlider() {
  const [current, setCurrent] = useState(0);
  const [isPaused, setIsPaused] = useState(false);

  const nextSlide = useCallback(() => {
    setCurrent((prev) => (prev + 1) % slides.length);
  }, []);

  const prevSlide = useCallback(() => {
    setCurrent((prev) => (prev - 1 + slides.length) % slides.length);
  }, []);

  useEffect(() => {
    if (isPaused) return;
    const interval = setInterval(nextSlide, 5500);
    return () => clearInterval(interval);
  }, [nextSlide, isPaused]);

  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight') nextSlide();
      if (e.key === 'ArrowLeft') prevSlide();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [nextSlide, prevSlide]);

  return (
    <section
      className="relative h-[100dvh] min-h-[620px] w-full overflow-hidden bg-navy-900 text-white"
      aria-label="Water Adventure Dubai Hero"
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
    >
      {/* Smooth horizontal sliding track */}
      <div
        className="flex h-full w-full transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] will-change-transform"
        style={{ transform: `translate3d(-${current * 100}%, 0, 0)` }}
      >
        {slides.map((slide, idx) => (
          <div key={slide.image} className="relative h-full w-full shrink-0 overflow-hidden">
            <Image
              src={slide.image}
              alt={slide.alt}
              fill
              quality={82}
              priority={idx === 0}
              loading={idx <= 1 ? 'eager' : 'lazy'}
              sizes="100vw"
              className="object-cover object-center"
            />
          </div>
        ))}
      </div>

      {/* Light airy luxury gradient scrim keeping Dubai skyline & water crystal clear */}
      <div
        className="pointer-events-none absolute inset-0 bg-gradient-to-b from-navy-950/30 via-transparent to-navy-950/35"
        aria-hidden
      />

      {/* Centered upper-sky luxury headline */}
      <div className="pointer-events-none absolute inset-x-0 top-0 z-10 flex flex-col items-center px-4 pt-24 text-center sm:pt-28 lg:pt-32">
        <p className="font-display text-xs font-semibold uppercase tracking-[0.24em] text-white/95 drop-shadow-sm">
          JBR Beach · Dubai · Established {site.established}
        </p>
        <h1 className="mx-auto mt-3 max-w-3xl font-display text-4xl font-bold leading-[1.08] tracking-tight !text-white drop-shadow-sm sm:text-5xl lg:text-[56px]">
          Your next Dubai adventure starts here.
        </h1>
      </div>

      {/* Clean translucent prev / next arrows */}
      <button
        type="button"
        onClick={prevSlide}
        aria-label="Previous slide"
        className="absolute left-4 top-1/2 z-20 grid h-11 w-11 -translate-y-1/2 place-items-center rounded-full border border-white/30 bg-navy-950/35 text-white transition-colors duration-150 hover:bg-navy-950/60 sm:left-6"
      >
        <ChevronLeft size={20} />
      </button>

      <button
        type="button"
        onClick={nextSlide}
        aria-label="Next slide"
        className="absolute right-4 top-1/2 z-20 grid h-11 w-11 -translate-y-1/2 place-items-center rounded-full border border-white/30 bg-navy-950/35 text-white transition-colors duration-150 hover:bg-navy-950/60 sm:right-6"
      >
        <ChevronRight size={20} />
      </button>

      {/* Clean bottom luxury caption & scroll prompt */}
      <div className="pointer-events-none absolute inset-x-0 bottom-6 z-20 flex items-center justify-between px-5 sm:bottom-8 sm:px-10">
        <Link
          href={slides[current].href}
          className="pointer-events-auto inline-flex items-center gap-2 rounded-full border border-white/30 bg-navy-950/35 px-4 py-2 font-display text-xs font-semibold tracking-wide text-white transition-colors duration-150 hover:bg-navy-950/60"
        >
          <span className="h-1.5 w-1.5 rounded-full bg-sun-500" aria-hidden />
          {slides[current].label}
        </Link>

        <a
          href="#passion"
          aria-label="Scroll to explore activities"
          className="pointer-events-auto inline-flex items-center gap-1.5 rounded-full border border-white/30 bg-navy-950/35 px-4 py-2 font-display text-xs font-semibold uppercase tracking-[0.14em] text-white transition-colors duration-150 hover:bg-navy-950/60"
        >
          Explore
          <ArrowDown size={14} />
        </a>
      </div>
    </section>
  );
}
