'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { ExternalLink, MapPin } from 'lucide-react';
import { useCrmMoney } from './CrmUi';

interface CatalogRow {
  slug: string;
  name: string;
  category: string;
  centre: 'jbr-1' | 'jbr-2';
  options: { id: string; label: string; price: number; unit: string }[];
  stats: { bookings: number; revenueAED: number; guests: number };
}

export default function CatalogClient({ rows }: { rows: CatalogRow[] }) {
  const { formatMoney: formatAED } = useCrmMoney();
  const [search, setSearch] = useState('');
  const [centre, setCentre] = useState<'all' | 'jbr-1' | 'jbr-2'>('all');

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return rows.filter((r) => {
      if (centre !== 'all' && r.centre !== centre) return false;
      if (q && !`${r.name} ${r.category} ${r.slug}`.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [rows, search, centre]);

  return (
    <div className="grid gap-5">
      <div className="hidden items-center justify-between lg:flex">
        <div className="flex items-center gap-3">
          <h1 className="font-sans text-[22px] font-semibold text-[#111111]">Activities</h1>
          <span className="rounded-lg bg-white px-2.5 py-0.5 text-[13px] font-medium text-[#8A8A8A] ring-1 ring-[#ECECEC]">
            {filtered.length}
          </span>
        </div>
        <Link
          href="/activities"
          target="_blank"
          className="inline-flex items-center gap-1.5 rounded-[10px] bg-[#111111] px-4 py-2 text-[13px] font-medium text-white hover:bg-[#333333]"
        >
          <span>Storefront Catalog</span>
          <ExternalLink size={14} />
        </Link>
      </div>

      <section className="rounded-[18px] border border-[#ECECEC] bg-white p-6">
        <div className="mb-5 flex flex-wrap items-center gap-2.5">
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search water activities..."
            className="w-full max-w-xs rounded-[10px] border border-[#ECECEC] bg-white px-3 py-2 text-[13px] focus:border-[#BDBDBD] focus:outline-none"
          />
          <select
            value={centre}
            onChange={(e) => setCentre(e.target.value as 'all' | 'jbr-1' | 'jbr-2')}
            className="rounded-[10px] border border-[#ECECEC] bg-white px-3 py-2 text-[13px]"
          >
            <option value="all">All JBR Centres</option>
            <option value="jbr-1">Centre 1 · Opposite Starbucks</option>
            <option value="jbr-2">Centre 2 · Left of Flying Cup</option>
          </select>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left">
            <thead>
              <tr className="border-b border-[#ECECEC] bg-[#FAFAFA] text-[#8A8A8A]">
                <th className="whitespace-nowrap px-3 py-2.5 font-medium">Activity</th>
                <th className="whitespace-nowrap px-3 py-2.5 font-medium">Category</th>
                <th className="whitespace-nowrap px-3 py-2.5 font-medium">Centre</th>
                <th className="whitespace-nowrap px-3 py-2.5 font-medium">Packages &amp; Pricing</th>
                <th className="whitespace-nowrap px-3 py-2.5 text-right font-medium">Bookings</th>
                <th className="whitespace-nowrap px-3 py-2.5 text-right font-medium">Revenue</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((r) => (
                <tr key={r.slug} className="border-b border-[#ECECEC] hover:bg-[#FAFAFA]">
                  <td className="whitespace-nowrap px-3 py-3.5">
                    <div className="font-semibold text-[#111111]">{r.name}</div>
                    <Link
                      href={`/activities/${r.slug}`}
                      target="_blank"
                      className="inline-flex items-center gap-1 text-[12px] text-[#8A8A8A] hover:text-[#111111]"
                    >
                      <span>/activities/{r.slug}</span>
                      <ExternalLink size={11} />
                    </Link>
                  </td>
                  <td className="whitespace-nowrap px-3 py-3.5 text-[#555555]">{r.category}</td>
                  <td className="whitespace-nowrap px-3 py-3.5 text-[#555555]">
                    <span className="inline-flex items-center gap-1.5">
                      <MapPin size={13} className="text-[#8A8A8A]" />
                      {r.centre === 'jbr-1' ? 'JBR Centre 1' : 'JBR Centre 2'}
                    </span>
                  </td>
                  <td className="px-3 py-3.5">
                    <div className="flex flex-wrap gap-1.5">
                      {r.options.map((o) => (
                        <span
                          key={o.id}
                          className="rounded-lg bg-[#F4F4F4] px-2.5 py-1 text-[12px] text-[#444444]"
                        >
                          {o.label}: <strong className="text-[#111111]">{formatAED(o.price)}</strong>
                        </span>
                      ))}
                    </div>
                  </td>
                  <td className="whitespace-nowrap px-3 py-3.5 text-right text-[#555555]">
                    {r.stats.bookings} ({r.stats.guests}p)
                  </td>
                  <td className="whitespace-nowrap px-3 py-3.5 text-right font-semibold text-[#111111]">
                    {formatAED(r.stats.revenueAED)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
