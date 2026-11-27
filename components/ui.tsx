import Image from 'next/image';
import Link from 'next/link';
import {
  Banana, Car, Donut, Fish, Rocket, Sailboat, Ship, Waves, Wind, Zap, type LucideIcon,
} from 'lucide-react';
import type { Activity, Category } from '@/lib/activity-data';

const icons: Record<string, LucideIcon> = { banana: Banana, car: Car, donut: Donut, fish: Fish, rocket: Rocket, sailboat: Sailboat, ship: Ship, waves: Waves, wind: Wind, zap: Zap };
export const ActivityIcon = ({ name, className }: { name: string; className?: string }) => {
  const I = icons[name] ?? Waves;
  return <I className={className} aria-hidden />;
};

export function Logo({ light = false }: { light?: boolean }) {
  return (
    <Link href="/" className="inline-flex items-center gap-2.5 transition-opacity hover:opacity-95" aria-label="Water Adventure Dubai, home">
      <Image
        src={light ? '/images/logo-light.png' : '/images/logo.png'}
        alt="Water Adventure Dubai"
        width={190}
        height={55}
        className="h-9 sm:h-10 w-auto object-contain"
        priority
      />
    </Link>
  );
}

const gradient: Record<Category, string> = {
  adrenaline: 'from-navy-800 via-navy-900 to-aqua-500',
  relaxation: 'from-aqua-600 via-aqua-500 to-aqua-400',
  sea: 'from-navy-900 via-navy-800 to-aqua-500',
};

/** Real photo when /public/images/activities/<slug>.jpg exists, otherwise a branded illustration. */
export function ActivityArt({
  activity,
  sizes,
  priority,
  quality = 90,
}: {
  activity: Pick<Activity, 'name' | 'icon' | 'category' | 'image'>;
  sizes?: string;
  priority?: boolean;
  quality?: number;
}) {
  if (activity.image) {
    return (
      <Image
        src={activity.image}
        alt={`${activity.name} at JBR Beach, Dubai`}
        fill
        quality={quality}
        sizes={sizes ?? '(min-width:1720px) 1200px, (min-width:1024px) 70vw, 100vw'}
        className="object-cover"
        priority={priority}
      />
    );
  }
  return (
    <div className={`absolute inset-0 bg-gradient-to-br ${gradient[activity.category]}`} role="img" aria-label={`${activity.name}: illustration`}>
      <svg className="absolute inset-x-0 bottom-0 h-1/2 w-full" viewBox="0 0 400 120" preserveAspectRatio="none" aria-hidden>
        <path d="M0 50 C60 20 120 80 200 50 S340 20 400 50 V120 H0Z" fill="#fff" opacity=".10" />
        <path d="M0 74 C70 46 130 102 210 74 S340 46 400 74 V120 H0Z" fill="#fff" opacity=".14" />
        <path d="M0 98 C80 76 140 120 220 98 S350 76 400 98 V120 H0Z" fill="#fff" opacity=".2" />
      </svg>
      <ActivityIcon name={activity.icon} className="absolute left-1/2 top-[40%] h-1/4 w-1/4 -translate-x-1/2 -translate-y-1/2 text-white/90" />
    </div>
  );
}

export function SectionHeading({ eyebrow, title, intro, align = 'left', light = false }: { eyebrow?: string; title: string; intro?: string; align?: 'left' | 'center'; light?: boolean }) {
  return (
    <div className={align === 'center' ? 'mx-auto max-w-2xl text-center' : 'max-w-2xl'}>
      {eyebrow && <p className={`eyebrow ${light ? '!text-white/80' : ''}`}>{eyebrow}</p>}
      <h2 className={`mt-2 text-3xl font-extrabold sm:text-4xl ${light ? '!text-white' : '!text-navy-800'}`}>{title}</h2>
      {intro && <p className={`mt-3 text-base sm:text-lg ${light ? 'text-white/85' : 'text-ink-600'}`}>{intro}</p>}
    </div>
  );
}
