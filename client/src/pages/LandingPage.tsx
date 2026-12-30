import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion, useReducedMotion } from 'framer-motion';
import { ArrowUpRight, Compass, LayoutDashboard } from 'lucide-react';
import { DarkPineEstimatorSection } from '../components/landing-sections/DarkPineEstimatorSection';
import { InteractiveSelector } from '../components/ui/InteractiveSelector';
import {
  GlyphMoundVoiceInput,
  type GlyphMoundVariant,
} from '../components/ui/GlyphMoundVoiceInput';
import { FlockBirdsCanvas } from '../components/ui/FlockBirdsCanvas';
import {
  WaterRippleCarousel,
  WEEKORA_RIPPLE_SLIDES,
} from '../components/ui/WaterRippleCarousel';
import { hasCompletedOnboarding } from '../services/onboardingData';

interface DestinationCard {
  id: string;
  index: string;
  name: string;
  region: string;
  budget: string;
  nights: string;
  rotation: number;
  image: string;
  to: string;
  coords: string;
}

const DESTINATIONS: DestinationCard[] = [
  {
    id: 'darjeeling',
    index: '01',
    name: 'Darjeeling',
    region: 'Eastern Himalayas',
    budget: '₹6,800',
    nights: '2N',
    rotation: -6,
    image:
      'https://images.unsplash.com/photo-1544735716-392fe2489ffa?auto=format&fit=crop&w=800&q=80',
    to: '/trips/trip-darjeeling-1',
    coords: '27.04° N, 88.26° E',
  },
  {
    id: 'gangtok',
    index: '02',
    name: 'Gangtok',
    region: 'Sikkim Ridge',
    budget: '₹8,400',
    nights: '2N',
    rotation: 4,
    image:
      'https://images.unsplash.com/photo-1626621341517-bbf3d9990a23?auto=format&fit=crop&w=800&q=80',
    to: '/plan-mode',
    coords: '27.33° N, 88.61° E',
  },
  {
    id: 'shillong',
    index: '03',
    name: 'Shillong',
    region: 'Khasi Hills',
    budget: '₹7,200',
    nights: '2N',
    rotation: -3,
    image:
      'https://images.unsplash.com/photo-1506744038136-46273834b3fb?auto=format&fit=crop&w=800&q=80',
    to: '/plan-mode',
    coords: '25.57° N, 91.89° E',
  },
  {
    id: 'coorg',
    index: '04',
    name: 'Coorg',
    region: 'Western Ghats',
    budget: '₹6,400',
    nights: '2N',
    rotation: 5,
    image:
      'https://images.unsplash.com/photo-1470071459604-3b5ec3a7fe05?auto=format&fit=crop&w=800&q=80',
    to: '/plan-mode',
    coords: '12.33° N, 75.80° E',
  },
  {
    id: 'manali',
    index: '05',
    name: 'Manali',
    region: 'Kullu Valley',
    budget: '₹7,900',
    nights: '2N',
    rotation: -5,
    image:
      'https://images.unsplash.com/photo-1464822759023-fed622ff2c3b?auto=format&fit=crop&w=800&q=80',
    to: '/plan-mode',
    coords: '32.24° N, 77.18° E',
  },
  {
    id: 'gokarna',
    index: '06',
    name: 'Gokarna',
    region: 'Konkan Coast',
    budget: '₹5,600',
    nights: '2N',
    rotation: 3,
    image:
      'https://images.unsplash.com/photo-1507525428034-b723cf961d3e?auto=format&fit=crop&w=800&q=80',
    to: '/plan-mode',
    coords: '14.54° N, 74.31° E',
  },
];

const VALLEY_BACKDROP =
  'https://images.unsplash.com/photo-1469474968028-56623f02e42e?auto=format&fit=crop&w=2000&q=85';

const FOOTER_BACKDROP =
  'https://images.unsplash.com/photo-1454496522488-7a8e488e8606?auto=format&fit=crop&w=2000&q=85';

const PRIMARY_BTN_CLASS =
  'group inline-flex items-center gap-2 rounded-full bg-[#FAF7F2] text-[#0A0C0B] px-6 py-3 font-mono-telemetry text-[11px] font-semibold tracking-[0.14em] uppercase border border-white/80 shadow-[inset_0_1px_0_rgba(255,255,255,0.85),0_12px_32px_rgba(0,0,0,0.36)] hover:bg-[#EFE8DB] active:translate-y-px transition-all';

const SECONDARY_BTN_CLASS =
  'group inline-flex items-center gap-2 rounded-full bg-[#0A0C0B]/55 backdrop-blur-md text-[#FAF7F2] px-6 py-3 font-mono-telemetry text-[11px] font-medium tracking-[0.14em] uppercase border border-[#FAF7F2]/24 shadow-[inset_0_1px_0_rgba(255,255,255,0.16)] hover:bg-[#FAF7F2]/12 hover:border-[#FAF7F2]/45 active:translate-y-px transition-all';

export const LandingPage: React.FC = () => {
  const prefersReduced = useReducedMotion();
  const [onboarded, setOnboarded] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [activeDestId, setActiveDestId] = useState<string | null>(null);
  const [email, setEmail] = useState('');
  const [subscribed, setSubscribed] = useState(false);
  const [voiceVariant, setVoiceVariant] = useState<GlyphMoundVariant>('glyph');
  const [spokenTrip, setSpokenTrip] = useState<string | null>(null);

  useEffect(() => {
    setOnboarded(hasCompletedOnboarding());
  }, []);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 36);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const handleNewsletterSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim()) return;
    setSubscribed(true);
    setEmail('');
  };

  const leftList = DESTINATIONS.slice(0, 3);
  const rightList = DESTINATIONS.slice(3, 6);

  return (
    <div className="min-h-screen bg-[#0A0C0B] text-[#FAF7F2] overflow-x-clip selection:bg-[#D9B36C]/25 selection:text-[#FAF7F2]">
      {/* Full-page Flockwise-inspired 3D flying birds ambient overlay */}
      <FlockBirdsCanvas count={160} className="z-[15]" />

      {/* ─────────────────────────────────────────────────────────────────────
          EDITORIAL TOP NAVIGATION
         ───────────────────────────────────────────────────────────────────── */}
      <header
        className={`fixed top-0 inset-x-0 z-50 transition-all duration-300 ${
          scrolled
            ? 'bg-[#0A0C0B]/84 backdrop-blur-md border-b border-white/[0.09] py-3.5 shadow-[0_8px_30px_rgba(0,0,0,0.35)]'
            : 'bg-gradient-to-b from-[#0A0C0B]/75 via-[#0A0C0B]/30 to-transparent py-5'
        }`}
      >
        <div className="max-w-7xl mx-auto px-5 sm:px-8 lg:px-10 flex items-center justify-between gap-4">
          <a
            href="#top"
            className="font-editorial italic text-[1.65rem] sm:text-[1.85rem] tracking-[-0.02em] text-[#FAF7F2] hover:opacity-85 transition-opacity"
          >
            Weekora
          </a>

          <nav
            aria-label="Primary navigation"
            className="hidden md:flex items-center gap-8 font-mono-telemetry text-[11px] tracking-[0.16em] text-[#E8E3D9]/80"
          >
            <a href="#destinations" className="hover:text-[#FAF7F2] transition-colors">
              DESTINATIONS
            </a>
            <a href="#story" className="hover:text-[#FAF7F2] transition-colors">
              EXPERIENCES
            </a>
            <a href="#estimator" className="hover:text-[#FAF7F2] transition-colors">
              ESTIMATOR
            </a>
            <a href="#journey" className="hover:text-[#FAF7F2] transition-colors">
              PLAN
            </a>
          </nav>

          <div className="flex items-center gap-3">
            {onboarded && (
              <Link
                to="/dashboard"
                className="hidden sm:inline-flex items-center gap-1.5 font-mono-telemetry text-[11px] tracking-[0.14em] text-[#E8E3D9]/85 hover:text-[#FAF7F2] px-4 py-2 rounded-full border border-white/15 bg-white/[0.04] shadow-[inset_0_1px_0_rgba(255,255,255,0.12)] hover:border-white/30 transition-all"
              >
                <LayoutDashboard className="w-3.5 h-3.5" />
                DASHBOARD
              </Link>
            )}
            <Link
              to="/plan-mode"
              className="group inline-flex items-center gap-1.5 font-mono-telemetry text-[11px] tracking-[0.14em] text-[#FAF7F2] hover:text-[#0A0C0B] hover:bg-[#FAF7F2] px-4 py-2 rounded-full border border-white/25 bg-[#0A0C0B]/45 backdrop-blur-md shadow-[inset_0_1px_0_rgba(255,255,255,0.18)] transition-all"
            >
              EXPLORE
              <ArrowUpRight className="w-3.5 h-3.5 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
            </Link>
          </div>
        </div>
      </header>

      {/* ─────────────────────────────────────────────────────────────────────
          CHAPTER 1: WATER RIPPLE CAROUSEL HERO
         ───────────────────────────────────────────────────────────────────── */}
      <section id="top" className="relative">
        <WaterRippleCarousel
          slides={WEEKORA_RIPPLE_SLIDES}
          height="100svh"
          duration={1850}
          autoplay={6500}
          ink="#FAF7F2"
          overlay={
            <div className="flex flex-wrap items-center gap-3.5">
              <Link to="/plan-mode" className={PRIMARY_BTN_CLASS}>
                PLAN A WEEKEND
                <ArrowUpRight className="w-3.5 h-3.5 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
              </Link>
              <a href="#estimator" className={SECONDARY_BTN_CLASS}>
                BUDGET SIMULATOR
              </a>
              <Link
                to="/unplanned-onboarding"
                className="group inline-flex items-center gap-2 font-mono-telemetry text-[11px] tracking-[0.14em] uppercase text-[#E8E3D9]/80 hover:text-[#FAF7F2] px-3 py-2.5 transition-colors"
              >
                <Compass className="w-3.5 h-3.5 text-[#D9B36C] transition-transform duration-200 group-hover:rotate-12" />
                SURPRISE ME
              </Link>
            </div>
          }
        />
      </section>

      {/* ─────────────────────────────────────────────────────────────────────
          CHAPTER 2: DESTINATIONS WORTH WANDERING (POLAROID COLLAGE + INDEX)
         ───────────────────────────────────────────────────────────────────── */}
      <section
        id="destinations"
        className="relative py-28 sm:py-36 px-5 sm:px-8 lg:px-10 bg-[#0A0C0B] border-t border-white/[0.08]"
      >
        <div className="max-w-7xl mx-auto">
          <div className="text-center max-w-2xl mx-auto">
            <p className="font-mono-telemetry text-[11px] tracking-[0.2em] text-[#D9B36C] mb-3.5">
              CURATED 48-HOUR ESCAPES
            </p>
            <h2 className="font-editorial text-4xl sm:text-6xl lg:text-[4.5rem] leading-[1.01] tracking-[-0.02em] text-[#FAF7F2]">
              Destinations
              <br />
              <span className="italic text-[#E8E3D9]">Worth Wandering</span>
            </h2>
            <p className="mt-5 text-[15px] sm:text-base text-[#E8E3D9]/80 leading-relaxed max-w-lg mx-auto">
              Six quiet ridges, valleys, and coastlines paced for Friday-night departures and
              clear-headed Monday returns.
            </p>
          </div>

          {/* Wanderlust 3-Column Index + Polaroid Collage Layout */}
          <div className="mt-16 grid lg:grid-cols-12 gap-10 lg:gap-6 items-center">
            {/* Left Numbered Index (01 - 03) */}
            <div className="lg:col-span-3 flex lg:flex-col flex-wrap justify-center gap-4 lg:gap-5">
              {leftList.map((dest) => {
                const isActive = activeDestId === dest.id;
                return (
                  <Link
                    key={dest.id}
                    to={dest.to}
                    onMouseEnter={() => setActiveDestId(dest.id)}
                    onMouseLeave={() => setActiveDestId(null)}
                    className={`group flex items-baseline gap-3.5 font-mono-telemetry text-xs transition-colors ${
                      isActive ? 'text-[#FAF7F2]' : 'text-[#E8E3D9]/65 hover:text-[#FAF7F2]'
                    }`}
                  >
                    <span className="text-[#D9B36C]">{dest.index}</span>
                    <span className="tracking-[0.16em]">{dest.name.toUpperCase()}</span>
                    <span className="hidden xl:inline text-[11px] text-[#E8E3D9]/45 group-hover:text-[#E8E3D9]/80">
                      {dest.budget}
                    </span>
                  </Link>
                );
              })}
            </div>

            {/* Center Scattered Polaroid Grid */}
            <div className="lg:col-span-6 grid grid-cols-2 sm:grid-cols-3 gap-5 sm:gap-6 py-4">
              {DESTINATIONS.map((dest) => {
                const isHighlighted = activeDestId === dest.id;
                const isDimmed = activeDestId !== null && !isHighlighted;
                return (
                  <motion.div
                    key={dest.id}
                    whileHover={prefersReduced ? undefined : { y: -8, rotate: 0, scale: 1.04 }}
                    transition={{ type: 'spring', stiffness: 320, damping: 24 }}
                    style={{
                      rotate: prefersReduced ? 0 : dest.rotation,
                    }}
                    className={`transition-opacity duration-200 ${
                      isDimmed ? 'opacity-45' : 'opacity-100'
                    }`}
                  >
                    <Link
                      to={dest.to}
                      onMouseEnter={() => setActiveDestId(dest.id)}
                      onMouseLeave={() => setActiveDestId(null)}
                      className={`block bg-[#FAF7F2] p-2.5 pb-4 rounded-[3px] shadow-[0_24px_55px_rgba(0,0,0,0.68)] ring-1 transition-all ${
                        isHighlighted ? 'ring-[#D9B36C]' : 'ring-black/15'
                      }`}
                    >
                      <div className="aspect-[4/4.4] w-full overflow-hidden bg-[#161B18]">
                        <img
                          src={dest.image}
                          alt={`${dest.name}, ${dest.region}`}
                          loading="lazy"
                          className="w-full h-full object-cover transition-transform duration-500 hover:scale-105"
                        />
                      </div>
                      <div className="mt-3 px-0.5 flex items-baseline justify-between gap-1 text-[#181512]">
                        <span className="font-editorial italic text-[17px] leading-none">
                          {dest.name}
                        </span>
                        <span className="font-mono-telemetry text-[10px] text-[#181512]/70">
                          {dest.budget} · {dest.nights}
                        </span>
                      </div>
                    </Link>
                  </motion.div>
                );
              })}
            </div>

            {/* Right Numbered Index (04 - 06) */}
            <div className="lg:col-span-3 flex lg:flex-col flex-wrap justify-center lg:items-end gap-4 lg:gap-5">
              {rightList.map((dest) => {
                const isActive = activeDestId === dest.id;
                return (
                  <Link
                    key={dest.id}
                    to={dest.to}
                    onMouseEnter={() => setActiveDestId(dest.id)}
                    onMouseLeave={() => setActiveDestId(null)}
                    className={`group flex items-baseline gap-3.5 font-mono-telemetry text-xs transition-colors ${
                      isActive ? 'text-[#FAF7F2]' : 'text-[#E8E3D9]/65 hover:text-[#FAF7F2]'
                    }`}
                  >
                    <span className="hidden xl:inline text-[11px] text-[#E8E3D9]/45 group-hover:text-[#E8E3D9]/80">
                      {dest.budget}
                    </span>
                    <span className="tracking-[0.16em]">{dest.name.toUpperCase()}</span>
                    <span className="text-[#D9B36C]">{dest.index}</span>
                  </Link>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* ─────────────────────────────────────────────────────────────────────
          CHAPTER 3: GO SOMEWHERE THAT STAYS WITH YOU (INTERACTIVE SELECTOR)
         ───────────────────────────────────────────────────────────────────── */}
      <section
        id="story"
        className="relative py-28 sm:py-36 px-5 sm:px-8 lg:px-10 overflow-hidden bg-[#0E1210]"
      >
        {/* Windswept Valley Backdrop */}
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-cover bg-center"
          style={{
            backgroundImage: `url(${VALLEY_BACKDROP})`,
            filter: 'brightness(0.32) contrast(1.06) saturate(0.75)',
          }}
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-b from-[#0A0C0B] via-transparent to-[#0A0C0B]"
        />

        <div className="relative z-10 max-w-6xl mx-auto">
          <div className="text-center max-w-2xl mx-auto">
            <p className="font-mono-telemetry text-[11px] tracking-[0.2em] text-[#D9B36C] mb-3.5">
              ESCAPE IN STYLE · SELECT YOUR WEEKEND VIBE
            </p>
            <h2 className="font-editorial text-4xl sm:text-6xl lg:text-[4.5rem] leading-[1.02] tracking-[-0.02em] text-[#FAF7F2]">
              Go Somewhere That
              <br />
              <span className="italic text-[#E8E3D9]">Stays With You</span>
            </h2>
            <p className="mt-5 text-[15px] sm:text-base text-[#E8E3D9]/80 leading-relaxed max-w-xl mx-auto">
              Tap any experience to preview stays, campfires, lakeside docks, and guided ridge treks
              tailored to your crew&apos;s weekend budget.
            </p>
          </div>

          <div className="mt-14">
            <InteractiveSelector />
          </div>

          <div className="mt-12 flex flex-wrap items-center justify-between gap-4 border-t border-white/12 pt-6">
            <p className="font-mono-telemetry text-[11px] tracking-[0.14em] text-[#E8E3D9]/70">
              WE PLAN WEEKENDS FOR THE MOMENTS THAT DON&apos;T FIT ON A SPREADSHEET.
            </p>
            <Link
              to="/trips/trip-darjeeling-1"
              className="group inline-flex items-center gap-1.5 font-mono-telemetry text-[11px] tracking-[0.14em] text-[#FAF7F2] border-b border-[#D9B36C]/60 pb-1 hover:border-[#FAF7F2] transition-colors"
            >
              OPEN SAMPLE DARJEELING TRIP
              <ArrowUpRight className="w-3.5 h-3.5 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
            </Link>
          </div>
        </div>
      </section>

      {/* ─────────────────────────────────────────────────────────────────────
          CHAPTER 4: PRESERVED LIVE WEEKEND POOL SIMULATOR (#estimator)
         ───────────────────────────────────────────────────────────────────── */}
      <DarkPineEstimatorSection />

      {/* ─────────────────────────────────────────────────────────────────────
          CHAPTER 5: PLAN A JOURNEY (VOICE PROMPT + MISTY FOOTER)
         ───────────────────────────────────────────────────────────────────── */}
      <section
        id="journey"
        className="relative pt-28 sm:pt-36 pb-14 px-5 sm:px-8 lg:px-10 overflow-hidden bg-[#121614]"
      >
        {/* Misty Mountain Backdrop */}
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-cover bg-center"
          style={{
            backgroundImage: `url(${FOOTER_BACKDROP})`,
            filter: 'brightness(0.55) contrast(0.95) saturate(0.75)',
          }}
        />
        {/* Soft Overcast Top Mist fading into Dark Forest Base */}
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-b from-[#D9DDD9]/88 via-[#252E28]/58 to-[#0A0D0B]/96"
        />

        <div className="relative z-10 max-w-7xl mx-auto">
          {/* Plan a Journey Voice Prompt */}
          <div className="text-center max-w-2xl mx-auto">
            <p className="font-mono-telemetry text-[11px] tracking-[0.2em] text-[#181512]/70 mb-3">
              VOICE-FIRST TRIP BRIEFING
            </p>
            <h2 className="font-editorial text-4xl sm:text-6xl lg:text-[4.25rem] text-[#181512] tracking-[-0.02em] leading-[1.02]">
              Plan a Journey
            </h2>

            <div className="mt-5 inline-flex items-center rounded-full bg-[#0A0C0B]/40 backdrop-blur-md p-1 ring-1 ring-white/20 shadow-[inset_0_1px_0_rgba(255,255,255,0.14)]">
              {(['glyph', 'dots'] as const).map((mode) => (
                <button
                  key={mode}
                  type="button"
                  onClick={() => setVoiceVariant(mode)}
                  className={`px-3.5 py-1.5 rounded-full font-mono-telemetry text-[11px] tracking-[0.14em] uppercase transition-all cursor-pointer ${
                    voiceVariant === mode
                      ? 'bg-[#FAF7F2] text-[#0A0C0B] font-semibold shadow-sm'
                      : 'text-[#FAF7F2]/80 hover:text-[#FAF7F2]'
                  }`}
                >
                  {mode}
                </button>
              ))}
            </div>

            <div className="mt-7">
              <GlyphMoundVoiceInput
                variant={voiceVariant}
                phrase={
                  'Plan a 2-night Darjeeling weekend for 5\u00a0friends under ₹35,000, with Tiger\u00a0Hill sunrise and auto-split expenses.'
                }
                placeholder="Tap Speak and describe your weekend…"
                listeningLabel="Listening to your trip…"
                confirmationSpeech="Got it! Ready to plan your weekend getaway."
                autoPlay={true}
                height="auto"
                onTranscript={(text) => setSpokenTrip(text)}
              />

              {spokenTrip && (
                <div className="mt-4 mx-auto max-w-xl rounded-full bg-[#0A0C0B]/85 backdrop-blur-md ring-1 ring-[#D9B36C]/40 px-4 py-2.5 flex flex-wrap items-center justify-between gap-3 text-left shadow-[0_14px_36px_rgba(0,0,0,0.45)]">
                  <p className="text-xs text-[#FAF7F2]/90 truncate max-w-[340px] sm:max-w-[380px]">
                    <span className="font-mono-telemetry text-[10px] tracking-[0.14em] uppercase text-[#D9B36C] mr-2">
                      Heard:
                    </span>
                    {spokenTrip}
                  </p>
                  <Link
                    to="/plan-mode"
                    state={{ voicePrompt: spokenTrip }}
                    className="inline-flex items-center gap-1 rounded-full bg-[#D9B36C] text-[#0A0C0B] px-3.5 py-1 font-mono-telemetry text-[10px] font-semibold tracking-[0.14em] uppercase hover:bg-[#e4c382] transition-colors shrink-0"
                  >
                    Plan This Trip →
                  </Link>
                </div>
              )}
            </div>

            <div className="mt-9 flex flex-wrap items-center justify-center gap-3.5">
              <Link to="/plan-mode" className={PRIMARY_BTN_CLASS}>
                START PLANNING
                <ArrowUpRight className="w-3.5 h-3.5 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
              </Link>
              <Link to="/onboarding" className={SECONDARY_BTN_CLASS}>
                SET PREFERENCES
              </Link>
            </div>
          </div>

          {/* Integrated Editorial Footer */}
          <footer className="mt-28 pt-12 border-t border-white/15">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-10">
              <div className="lg:col-span-3">
                <span className="font-editorial italic text-[1.75rem] text-[#FAF7F2]">
                  Weekora
                </span>
                <p className="mt-3 text-[14px] text-[#E8E3D9]/75 max-w-xs leading-relaxed">
                  Weekend travel planning &amp; transparent group pool budgeting for quiet escapes.
                </p>
              </div>

              <div className="lg:col-span-2">
                <p className="font-mono-telemetry text-[11px] tracking-[0.16em] text-[#D9B36C] mb-3.5">
                  DESTINATIONS
                </p>
                <ul className="space-y-2.5 font-mono-telemetry text-[11px] tracking-[0.12em] text-[#E8E3D9]/80">
                  <li>
                    <Link to="/trips/trip-darjeeling-1" className="hover:text-[#FAF7F2]">
                      DARJEELING
                    </Link>
                  </li>
                  <li>
                    <Link to="/plan-mode" className="hover:text-[#FAF7F2]">
                      GANGTOK
                    </Link>
                  </li>
                  <li>
                    <Link to="/plan-mode" className="hover:text-[#FAF7F2]">
                      SHILLONG
                    </Link>
                  </li>
                  <li>
                    <Link to="/plan-mode" className="hover:text-[#FAF7F2]">
                      COORG
                    </Link>
                  </li>
                </ul>
              </div>

              <div className="lg:col-span-2">
                <p className="font-mono-telemetry text-[11px] tracking-[0.16em] text-[#D9B36C] mb-3.5">
                  EXPERIENCES
                </p>
                <ul className="space-y-2.5 font-mono-telemetry text-[11px] tracking-[0.12em] text-[#E8E3D9]/80">
                  <li>
                    <a href="#estimator" className="hover:text-[#FAF7F2]">
                      BUDGET SIMULATOR
                    </a>
                  </li>
                  <li>
                    <Link to="/plan-mode" className="hover:text-[#FAF7F2]">
                      PLAN MODE
                    </Link>
                  </li>
                  <li>
                    <Link to="/unplanned-onboarding" className="hover:text-[#FAF7F2]">
                      SURPRISE WEEKEND
                    </Link>
                  </li>
                  <li>
                    <Link to="/dashboard" className="hover:text-[#FAF7F2]">
                      DASHBOARD
                    </Link>
                  </li>
                </ul>
              </div>

              <div className="lg:col-span-5">
                <p className="font-mono-telemetry text-[11px] tracking-[0.14em] text-[#E8E3D9]/85 leading-relaxed">
                  STORIES, ROUTES, AND QUIET WEEKENDS WORTH LEAVING FOR.
                </p>
                <form
                  onSubmit={handleNewsletterSubmit}
                  className="mt-4 flex items-center gap-2 border-b border-white/25 focus-within:border-[#D9B36C] pb-2.5 transition-colors"
                >
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="EMAIL ADDRESS"
                    aria-label="Email address for weekend dispatches"
                    className="w-full bg-transparent text-xs font-mono-telemetry tracking-[0.1em] text-[#FAF7F2] placeholder:text-[#E8E3D9]/45 focus:outline-none"
                  />
                  <button
                    type="submit"
                    className="font-mono-telemetry text-[11px] tracking-[0.14em] text-[#FAF7F2] hover:text-[#D9B36C] cursor-pointer shrink-0"
                  >
                    {subscribed ? 'JOINED ✓' : 'JOIN →'}
                  </button>
                </form>
              </div>
            </div>

            <div className="mt-12 pt-6 border-t border-white/10 flex flex-col sm:flex-row items-center justify-between gap-3 font-mono-telemetry text-[11px] tracking-[0.14em] text-[#E8E3D9]/55">
              <span>© {new Date().getFullYear()} WEEKORA. ALL RIGHTS RESERVED.</span>
              <span>DESIGNED FOR 48-HOUR ESCAPES</span>
            </div>
          </footer>
        </div>
      </section>
    </div>
  );
};
