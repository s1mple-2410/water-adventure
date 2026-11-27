import Image from 'next/image';
import Link from 'next/link';
import { Award, Compass, HeartHandshake, ShieldCheck, Sparkles, Users, Waves } from 'lucide-react';
import { site } from '@/lib/site';

export default function CompanyProfileSection() {
  return (
    <section className="relative overflow-hidden bg-navy-900 py-20 lg:py-28 text-white" id="who-we-are">
      {/* Subtle background ambient waves */}
      <div className="pointer-events-none absolute inset-0 opacity-10">
        <svg className="h-full w-full" viewBox="0 0 100 100" preserveAspectRatio="none">
          <path d="M0 50 Q 25 30 50 50 T 100 50 V 100 H 0 Z" fill="currentColor" />
        </svg>
      </div>

      <div className="container-x relative">
        <div className="grid gap-12 lg:grid-cols-12 lg:items-center">
          
          {/* Left Column: Story & Narrative */}
          <div className="lg:col-span-7">
            <div className="inline-flex items-center gap-2 rounded-full border border-aqua-400/30 bg-aqua-400/10 px-3.5 py-1 text-xs font-bold uppercase tracking-widest text-aqua-400">
              <Sparkles size={14} className="text-aqua-400" />
              Who We Are · Over 10 Years in the Game
            </div>

            <h2 className="mt-4 font-display text-3xl sm:text-4xl lg:text-5xl font-black uppercase leading-tight tracking-tight text-white">
              The Passion for Sports <br className="hidden sm:inline" />
              <span className="text-aqua-400">is at the Core of Our Business</span>
            </h2>

            <p className="mt-5 text-base sm:text-lg text-white/90 leading-relaxed">
              Established in 2014, <strong className="text-white">Water Adventure Dubai</strong> is born from passion. A recognized leader in the local leisure industry, we provide a full spectrum of water sports activities to enthusiasts, families, and international tourists on the world-renowned shores of JBR Beach.
            </p>

            <p className="mt-4 text-sm sm:text-base text-white/80 leading-relaxed">
              With over a decade of successful operations behind us, our mission is to be the prime entity for all watersports in Dubai—creating enriching, high-adrenaline memories in a safe, friendly, and exhilarating marine environment.
            </p>

            {/* Core Pillars */}
            <div className="mt-8 grid gap-4 sm:grid-cols-2">
              <div className="flex items-start gap-3 rounded-2xl bg-white/5 border border-white/10 p-4 backdrop-blur-sm">
                <div className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-aqua-500/20 text-aqua-400">
                  <ShieldCheck size={20} />
                </div>
                <div>
                  <h4 className="font-bold text-white text-sm">Safety First Always</h4>
                  <p className="mt-0.5 text-xs text-white/70">Certified life jackets, pre-ride briefing, and safety boat supervision.</p>
                </div>
              </div>

              <div className="flex items-start gap-3 rounded-2xl bg-white/5 border border-white/10 p-4 backdrop-blur-sm">
                <div className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-aqua-500/20 text-aqua-400">
                  <Compass size={20} />
                </div>
                <div>
                  <h4 className="font-bold text-white text-sm">Prime JBR Location</h4>
                  <p className="mt-0.5 text-xs text-white/70">Steps away from major hotels, right opposite Ain Dubai &amp; Bluewaters.</p>
                </div>
              </div>

              <div className="flex items-start gap-3 rounded-2xl bg-white/5 border border-white/10 p-4 backdrop-blur-sm">
                <div className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-aqua-500/20 text-aqua-400">
                  <Waves size={20} />
                </div>
                <div>
                  <h4 className="font-bold text-white text-sm">Top-Tier Fleet</h4>
                  <p className="mt-0.5 text-xs text-white/70">Latest Yamaha WaveRunners, viral Jetcar supercars, and luxury boats.</p>
                </div>
              </div>

              <div className="flex items-start gap-3 rounded-2xl bg-white/5 border border-white/10 p-4 backdrop-blur-sm">
                <div className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-aqua-500/20 text-aqua-400">
                  <Users size={20} />
                </div>
                <div>
                  <h4 className="font-bold text-white text-sm">Multilingual Crew</h4>
                  <p className="mt-0.5 text-xs text-white/70">Certified instructors fluent in English, Arabic, Russian &amp; French.</p>
                </div>
              </div>
            </div>

            <div className="mt-8 flex flex-wrap gap-4">
              <Link href="/about" className="btn-cta !min-h-[48px] !px-7">
                Read Full Story
              </Link>
              <Link href="/contact" className="btn-secondary !min-h-[48px] !px-7 !border-white/20 !text-white hover:!bg-white/10">
                Contact Our Team
              </Link>
            </div>
          </div>

          {/* Right Column: Visual Showcase & Stats Bento */}
          <div className="lg:col-span-5">
            <div className="relative rounded-3xl overflow-hidden border border-white/15 bg-white/5 p-6 backdrop-blur-md shadow-2xl">
              
              {/* Highlight image */}
              <div className="relative aspect-[4/3] w-full overflow-hidden rounded-2xl shadow-lg">
                <Image
                  src="/images/activities/jet-ski.png"
                  alt="Water Adventure Dubai WaveRunner ride along JBR Beach"
                  fill
                  className="object-cover object-center transform hover:scale-105 transition-transform duration-700"
                  sizes="(min-width: 1024px) 40vw, 100vw"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-navy-950/80 via-transparent to-transparent" />
                <div className="absolute bottom-4 left-4 right-4">
                  <span className="text-[11px] font-mono uppercase tracking-widest text-aqua-300">JBR The Beach · Dubai</span>
                  <p className="text-sm font-bold text-white">Unrivaled watersports experiences since 2014</p>
                </div>
              </div>

              {/* Stats Bar */}
              <div className="mt-6 grid grid-cols-3 gap-3 text-center">
                <div className="rounded-xl bg-white/10 p-3.5 border border-white/10">
                  <div className="font-display text-2xl sm:text-3xl font-black text-aqua-400">10+</div>
                  <div className="mt-1 text-[11px] font-semibold uppercase tracking-wider text-white/75">Years Active</div>
                </div>
                <div className="rounded-xl bg-white/10 p-3.5 border border-white/10">
                  <div className="font-display text-2xl sm:text-3xl font-black text-aqua-400">50K+</div>
                  <div className="mt-1 text-[11px] font-semibold uppercase tracking-wider text-white/75">Adventurers</div>
                </div>
                <div className="rounded-xl bg-white/10 p-3.5 border border-white/10">
                  <div className="font-display text-2xl sm:text-3xl font-black text-aqua-400">19+</div>
                  <div className="mt-1 text-[11px] font-semibold uppercase tracking-wider text-white/75">Activities</div>
                </div>
              </div>

            </div>
          </div>

        </div>
      </div>
    </section>
  );
}
