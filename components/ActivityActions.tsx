'use client';

import { useState } from 'react';
import { Check, Heart, MessageCircle, Share2 } from 'lucide-react';
import { whatsappLink } from '@/lib/site';

interface ActivityActionsProps {
  activityName: string;
  activitySlug: string;
}

export function ActivityHeaderActions({ activityName, activitySlug }: ActivityActionsProps) {
  const [copied, setCopied] = useState(false);
  const [saved, setSaved] = useState(false);

  const handleShare = async () => {
    const url = typeof window !== 'undefined' ? window.location.href : `https://wateradventure.ae/activities/${activitySlug}`;
    if (typeof navigator !== 'undefined' && navigator.share) {
      try {
        await navigator.share({
          title: `${activityName} · Water Adventure Dubai`,
          text: `Check out ${activityName} at JBR Beach, Dubai!`,
          url,
        });
        return;
      } catch {
        // Fallback to clipboard
      }
    }
    if (typeof navigator !== 'undefined' && navigator.clipboard) {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    }
  };

  const handleSave = () => {
    setSaved((prev) => !prev);
  };

  const waHref = whatsappLink(`Hi Water Adventure Dubai! I have a question about ${activityName}.`);

  return (
    <div className="flex items-center gap-2">
      <a
        href={waHref}
        target="_blank"
        rel="noopener noreferrer"
        aria-label="Ask about this activity on WhatsApp"
        className="inline-flex h-10 items-center gap-1.5 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3.5 text-xs font-bold text-emerald-700 transition hover:bg-emerald-500 hover:text-white"
      >
        <MessageCircle size={15} />
        <span className="hidden sm:inline">WhatsApp Help</span>
      </a>

      <button
        type="button"
        onClick={handleShare}
        aria-label="Share this activity"
        className="inline-flex h-10 items-center gap-1.5 rounded-full border border-navy-800/15 bg-white px-3.5 text-xs font-semibold text-navy-800 shadow-sm transition hover:border-aqua-500 hover:text-aqua-600"
      >
        {copied ? (
          <>
            <Check size={14} className="text-emerald-600" />
            <span className="text-emerald-700">Copied!</span>
          </>
        ) : (
          <>
            <Share2 size={14} />
            <span className="hidden sm:inline">Share</span>
          </>
        )}
      </button>

      <button
        type="button"
        onClick={handleSave}
        aria-label={saved ? 'Remove from wishlist' : 'Save to wishlist'}
        className={`grid h-10 w-10 place-items-center rounded-full border shadow-sm transition ${
          saved
            ? 'border-coral-500 bg-coral-500 text-white'
            : 'border-navy-800/15 bg-white text-navy-800 hover:border-coral-500 hover:text-coral-500'
        }`}
      >
        <Heart size={16} className={saved ? 'fill-current' : ''} />
      </button>
    </div>
  );
}

export function ActivitySubNav({ hasPackages }: { hasPackages: boolean }) {
  const sections = [
    { href: '#overview', label: 'Overview' },
    ...(hasPackages ? [{ href: '#packages', label: 'Packages' }] : []),
    { href: '#included', label: "What's Included" },
    { href: '#requirements', label: 'Requirements' },
    { href: '#safety', label: 'Safety' },
    { href: '#location', label: 'Location' },
    { href: '#reviews', label: 'Reviews' },
    { href: '#faqs', label: 'FAQs' },
  ];

  return (
    <nav
      aria-label="Section navigation"
      className="no-scrollbar flex items-center gap-1 overflow-x-auto border-b border-navy-800/10 bg-white py-2 text-sm"
    >
      {sections.map((s) => (
        <a
          key={s.href}
          href={s.href}
          className="whitespace-nowrap rounded-full px-3.5 py-1.5 text-xs font-semibold text-ink-600 transition hover:bg-ice-100 hover:text-navy-900"
        >
          {s.label}
        </a>
      ))}
    </nav>
  );
}
