import React, { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion, useReducedMotion } from 'framer-motion';
import { ArrowUpRight, Compass, LayoutDashboard } from 'lucide-react';
import { DarkPineEstimatorSection } from '../components/landing-sections/DarkPineEstimatorSection';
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

const HERO_BACKDROP =
  'https://images.unsplash.com/photo-1506905925346-21bda4d32df4?auto=format&fit=crop&w=2000&q=85';

const VALLEY_BACKDROP =
  'https://images.unsplash.com/photo-1469474968028-56623f02e42e?auto=format&fit=crop&w=2000&q=85';

const FEATURE_POLAROID =
  'https://images.unsplash.com/photo-1501785888041-af3ef285b470?auto=format&fit=crop&w=900&q=85';

const FOOTER_BACKDROP =
  'https://images.unsplash.com/photo-1454496522488-7a8e488e8606?auto=format&fit=crop&w=2000&q=85';

export const LandingPage: React.FC = () => {
  const prefersReduced = useReducedMotion();
  const [onboarded, setOnboarded] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [activeDestId, setActiveDestId] = useState<string | null>(null);
  const [email, setEmail] = useState('');
  const [subscribed, setSubscribed] = useState(false);

  // Interactive Wanderlust viewfinder lens state (desktop hero)
  const heroRef = useRef<HTMLElement>(null);
  const [lens, setLens] = useState<{ x: number; y: number; visible: boolean }>({
    x: 56,
    y: 54,
    visible: false,
  });

  useEffect(() => {
    setOnboarded(hasCompletedOnboarding());
  }, []);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 36);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const handleHeroMouseMove = (e: React.MouseEvent<HTMLElement>) => {
    if (prefersReduced || !heroRef.current) return;
    const rect = heroRef.current.getBoundingClientRect();
    const xPct = Math.max(12, Math.min(88, ((e.clientX - rect.left) / rect.width) * 100));
    const yPct = Math.max(16, Math.min(84, ((e.clientY - rect.top) / rect.height) * 100));
    setLens({ x: xPct, y: yPct, visible: true });
  };

  const handleHeroMouseLeave = () => {
    setLens((prev) => ({ ...prev, visible: false }));
  };

  const handleNewsletterSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim()) return;
    setSubscribed(true);
    setEmail('');
  };

  const leftList = DESTINATIONS.slice(0, 3);
  const rightList = DESTINATIONS.slice(3, 6);

  return (
    <div className="min-h-screen bg-[#0A0C0B] text-[#F5F2EB] overflow-x-clip selection:bg-[#2DD4BF]/25 selection:text-[#FAF7F2]">
      {/* ─────────────────────────────────────────────────────────────────────
          WANDERLUST TOP NAVIGATION
         ───────────────────────────────────────────────────────────────────── */}
      <header
        className={`fixed top-0 inset-x-0 z-50 transition-all duration-300 ${
          scrolled
            ? 'bg-[#0A0C0B]/80 backdrop-blur-md border-b border-white/10 py-3.5'
            : 'bg-gradient-to-b from-[#0A0C0B]/70 to-transparent py-5'
        }`}
      >
        <div className="max-w-7xl mx-auto px-5 sm:px-8 lg:px-10 flex items-center justify-between gap-4">
          <a
            href="#top"
            className="font-editorial italic text-2xl sm:text-[1.7rem] tracking-[-0.02em] text-[#FAF7F2] hover:opacity-85 transition-opacity"
          >
            Weekora
          </a>

          <nav
            aria-label="Primary navigation"
            className="hidden md:flex items-center gap-7 font-mono-telemetry text-[10px] text-[#F5F2EB]/75"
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
                className="hidden sm:inline-flex items-center gap-1.5 font-mono-telemetry text-[10px] text-[#F5F2EB]/80 hover:text-[#FAF7F2] px-3 py-1.5 rounded-full border border-white/15 bg-white/[0.04]"
              >
                <LayoutDashboard className="w-3 h-3" />
                DASHBOARD
              </Link>
            )}
            <Link
              to="/plan-mode"
              className="inline-flex items-center gap-1.5 font-mono-telemetry text-[10px] text-[#FAF7F2] hover:text-[#0A0C0B] hover:bg-[#FAF7F2] px-3.5 py-2 rounded-full border border-white/25 bg-white/[0.06] backdrop-blur-sm transition-colors"
            >
              <ArrowUpRight className="w-3.5 h-3.5" />
              EXPLORE DESTINATIONS
            </Link>
          </div>
        </div>
      </header>

      {/* ─────────────────────────────────────────────────────────────────────
          CHAPTER 1: WINDSWEPT HERO + INTERACTIVE VIEWFINDER LENS
         ───────────────────────────────────────────────────────────────────── */}
      <section
        id="top"
        ref={heroRef}
        onMouseMove={handleHeroMouseMove}
        onMouseLeave={handleHeroMouseLeave}
        className="relative min-h-[92vh] sm:min-h-screen flex flex-col justify-end pb-16 sm:pb-24 pt-28 px-5 sm:px-8 lg:px-10 overflow-hidden bg-[#0A0C0B]"
      >
        {/* Dark Windswept Highland Backdrop */}
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-cover bg-center scale-[1.03]"
          style={{
            backgroundImage: `url(${HERO_BACKDROP})`,
            filter: 'brightness(0.46) contrast(1.08) saturate(0.75)',
          }}
        />
        {/* Atmospheric Vignette */}
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-b from-[#0A0C0B]/60 via-transparent to-[#0A0C0B]"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-r from-[#0A0C0B]/70 via-transparent to-[#0A0C0B]/40"
        />

        {/* Wanderlust Interactive Viewfinder Lens (Desktop) */}
        {!prefersReduced && (
          <div
            aria-hidden="true"
            className="hidden lg:block pointer-events-none absolute z-10 w-[320px] h-[200px] rounded-[3px] border border-white/30 shadow-[0_24px_60px_rgba(0,0,0,0.65)] overflow-hidden transition-opacity duration-300"
            style={{
              left: `${lens.x}%`,
              top: `${lens.y}%`,
              transform: 'translate(-50%, -50%)',
              opacity: lens.visible ? 1 : 0.82,
            }}
          >
            <div
              className="absolute inset-0 bg-cover bg-center"
              style={{
                backgroundImage: `url(${HERO_BACKDROP})`,
                backgroundPosition: `${lens.x}% ${lens.y}%`,
                backgroundSize: '145%',
                filter: 'brightness(0.95) contrast(1.12) saturate(1.08)',
              }}
            />
            {/* Fine Center Crosshair */}
            <div className="absolute inset-0 flex items-center justify-center">
              <div className="relative w-6 h-6">
                <span className="absolute left-1/2 top-0 bottom-0 w-px bg-white/75 -translate-x-1/2" />
                <span className="absolute top-1/2 left-0 right-0 h-px bg-white/75 -translate-y-1/2" />
              </div>
            </div>
            <div className="absolute bottom-2 left-2.5 right-2.5 flex items-center justify-between font-mono-telemetry text-[9px] text-white/80">
              <span>VIEWFINDER · 27.04°N</span>
              <span>48H WINDOW</span>
            </div>
          </div>
        )}

        {/* Hero Foreground Copy */}
        <div className="relative z-20 max-w-7xl mx-auto w-full">
          <motion.div
            initial={prefersReduced ? false : { opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
            className="max-w-2xl"
          >
            <p className="font-mono-telemetry text-[10px] sm:text-[11px] text-[#F5F2EB]/70 mb-4">
              WEEKORA · WEEKEND TRAVEL &amp; BUDGET STUDIO
            </p>
            <h1 className="font-editorial text-5xl sm:text-7xl lg:text-[5.5rem] leading-[0.96] tracking-[-0.025em] text-[#FAF7F2]">
              Wide country and{' '}
              <span className="italic text-[#E5DFD3]">quiet mornings.</span>
            </h1>
            <p className="mt-5 text-sm sm:text-base text-[#F5F2EB]/75 max-w-lg leading-relaxed">
              The kind of weekend plan that makes leaving feel overdue. Pick a ridge, dial your
              crew&apos;s exact per-person budget, and go.
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-3.5">
              <Link
                to="/plan-mode"
                className="inline-flex items-center gap-2 rounded-full bg-[#FAF7F2] text-[#0A0C0B] px-6 py-3 text-xs font-mono-telemetry font-semibold hover:bg-[#EAE2D3] transition-colors"
              >
                PLAN A WEEKEND
                <ArrowUpRight className="w-3.5 h-3.5" />
              </Link>
              <a
                href="#estimator"
                className="inline-flex items-center gap-2 rounded-full border border-white/25 bg-white/[0.06] backdrop-blur-sm text-[#FAF7F2] px-6 py-3 text-xs font-mono-telemetry hover:bg-white/[0.12] transition-colors"
              >
                LIVE BUDGET SIMULATOR
              </a>
              <Link
                to="/unplanned-onboarding"
                className="inline-flex items-center gap-1.5 text-xs font-mono-telemetry text-[#F5F2EB]/70 hover:text-[#FAF7F2] px-2 py-2 transition-colors"
              >
                <Compass className="w-3.5 h-3.5" />
                SURPRISE ME
              </Link>
            </div>
          </motion.div>

          {/* Subtle Bottom Telemetry Strip */}
          <div className="mt-14 pt-5 border-t border-white/10 flex flex-wrap items-center justify-between gap-4 font-mono-telemetry text-[10px] text-[#F5F2EB]/50">
            <span>06 CURATED INDIAN WEEKEND ROUTES</span>
            <span>TRANSPARENT CREW POOL MATH · ZERO SPREADSHEETS</span>
            <a href="#destinations" className="text-[#F5F2EB]/75 hover:text-[#FAF7F2]">
              SCROLL TO EXPLORE ↓
            </a>
          </div>
        </div>
      </section>

      {/* ─────────────────────────────────────────────────────────────────────
          CHAPTER 2: DESTINATIONS WORTH WANDERING (POLAROID COLLAGE + INDEX)
         ───────────────────────────────────────────────────────────────────── */}
      <section
        id="destinations"
        className="relative py-24 sm:py-32 px-5 sm:px-8 lg:px-10 bg-[#0A0C0B] border-t border-white/[0.06]"
      >
        <div className="max-w-7xl mx-auto">
          <div className="text-center max-w-xl mx-auto">
            <p className="font-mono-telemetry text-[10px] text-[#F5F2EB]/55 mb-3">
              CURATED 48-HOUR ESCAPES
            </p>
            <h2 className="font-editorial text-4xl sm:text-6xl lg:text-[4.25rem] leading-[1.02] text-[#FAF7F2]">
              Destinations
              <br />
              <span className="italic text-[#E5DFD3]">Worth Wandering</span>
            </h2>
          </div>

          {/* Wanderlust 3-Column Index + Polaroid Collage Layout */}
          <div className="mt-16 grid lg:grid-cols-12 gap-10 lg:gap-6 items-center">
            {/* Left Numbered Index (01 - 03) */}
            <div className="lg:col-span-3 flex lg:flex-col flex-wrap justify-center gap-3 lg:gap-4">
              {leftList.map((dest) => {
                const isActive = activeDestId === dest.id;
                return (
                  <Link
                    key={dest.id}
                    to={dest.to}
                    onMouseEnter={() => setActiveDestId(dest.id)}
                    onMouseLeave={() => setActiveDestId(null)}
                    className={`group flex items-baseline gap-3 font-mono-telemetry text-[11px] transition-colors ${
                      isActive ? 'text-[#FAF7F2]' : 'text-[#F5F2EB]/55 hover:text-[#FAF7F2]'
                    }`}
                  >
                    <span className="text-[#E5B869]">{dest.index}</span>
                    <span className="tracking-[0.16em]">{dest.name.toUpperCase()}</span>
                    <span className="hidden xl:inline text-[9px] text-[#F5F2EB]/35 group-hover:text-[#F5F2EB]/65">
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
                      className={`block bg-[#FAF8F3] p-2 pb-4 rounded-[3px] shadow-[0_20px_50px_rgba(0,0,0,0.65)] ring-1 transition-all ${
                        isHighlighted ? 'ring-[#E5B869]' : 'ring-black/10'
                      }`}
                    >
                      <div className="aspect-[4/4.4] w-full overflow-hidden bg-[#1A1F1C]">
                        <img
                          src={dest.image}
                          alt={`${dest.name}, ${dest.region}`}
                          loading="lazy"
                          className="w-full h-full object-cover transition-transform duration-500 hover:scale-105"
                        />
                      </div>
                      <div className="mt-2.5 px-0.5 flex items-baseline justify-between gap-1 text-[#181512]">
                        <span className="font-editorial italic text-base leading-none">
                          {dest.name}
                        </span>
                        <span className="font-mono-telemetry text-[9px] text-[#181512]/60">
                          {dest.budget} · {dest.nights}
                        </span>
                      </div>
                    </Link>
                  </motion.div>
                );
              })}
            </div>

            {/* Right Numbered Index (04 - 06) */}
            <div className="lg:col-span-3 flex lg:flex-col flex-wrap justify-center lg:items-end gap-3 lg:gap-4">
              {rightList.map((dest) => {
                const isActive = activeDestId === dest.id;
                return (
                  <Link
                    key={dest.id}
                    to={dest.to}
                    onMouseEnter={() => setActiveDestId(dest.id)}
                    onMouseLeave={() => setActiveDestId(null)}
                    className={`group flex items-baseline gap-3 font-mono-telemetry text-[11px] transition-colors ${
                      isActive ? 'text-[#FAF7F2]' : 'text-[#F5F2EB]/55 hover:text-[#FAF7F2]'
                    }`}
                  >
                    <span className="hidden xl:inline text-[9px] text-[#F5F2EB]/35 group-hover:text-[#F5F2EB]/65">
                      {dest.budget}
                    </span>
                    <span className="tracking-[0.16em]">{dest.name.toUpperCase()}</span>
                    <span className="text-[#E5B869]">{dest.index}</span>
                  </Link>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* ─────────────────────────────────────────────────────────────────────
          CHAPTER 3: GO SOMEWHERE THAT STAYS WITH YOU (TAPED POLAROID)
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
            filter: 'brightness(0.38) contrast(1.06) saturate(0.75)',
          }}
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-b from-[#0A0C0B] via-transparent to-[#0A0C0B]"
        />

        <div className="relative z-10 max-w-6xl mx-auto">
          <h2 className="text-center font-editorial text-4xl sm:text-6xl lg:text-[4.25rem] leading-[1.03] text-[#FAF7F2]">
            Go Somewhere That
            <br />
            <span className="italic text-[#E5DFD3]">Stays With You</span>
          </h2>

          <div className="mt-14 grid md:grid-cols-12 gap-10 items-center">
            {/* Left Editorial Caption */}
            <div className="md:col-span-4 text-center md:text-left">
              <p className="font-mono-telemetry text-[10px] sm:text-[11px] leading-relaxed text-[#F5F2EB]/75 max-w-xs mx-auto md:mx-0">
                WE PLAN WEEKENDS FOR THE MOMENTS THAT DON&apos;T FIT ON A SPREADSHEET.
              </p>
            </div>

            {/* Center Taped Polaroid Stack */}
            <div className="md:col-span-4 flex justify-center">
              <div className="relative w-64 sm:w-72">
                {/* Back tilted photo */}
                <div
                  aria-hidden="true"
                  className="absolute inset-0 bg-[#EAE4D7] rounded-[3px] shadow-xl -rotate-6 translate-y-2"
                />
                {/* Olive Masking Tape Top-Left & Top-Right */}
                <div
                  aria-hidden="true"
                  className="absolute -top-3 left-5 z-20 w-16 h-5 bg-[#9CA67A]/70 -rotate-12 backdrop-blur-[1px] shadow-sm"
                />
                <div
                  aria-hidden="true"
                  className="absolute -top-3 right-5 z-20 w-16 h-5 bg-[#9CA67A]/70 rotate-12 backdrop-blur-[1px] shadow-sm"
                />

                {/* Foreground Polaroid */}
                <div className="relative z-10 bg-[#FAF8F3] p-3 pb-7 rounded-[3px] shadow-[0_28px_70px_rgba(0,0,0,0.7)] rotate-1">
                  <div className="aspect-[4/4.6] w-full overflow-hidden bg-[#1A1F1C]">
                    <img
                      src={FEATURE_POLAROID}
                      alt="Misty highland morning overlook"
                      loading="lazy"
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div className="mt-3 flex items-center justify-between text-[#181512]">
                    <span className="font-editorial italic text-lg leading-none">
                      Darjeeling · 06:15 AM
                    </span>
                    <span className="font-mono-telemetry text-[9px] text-[#181512]/60">
                      ₹6,800 / PERSON
                    </span>
                  </div>
                </div>
              </div>
            </div>

            {/* Right Editorial Caption */}
            <div className="md:col-span-4 text-center md:text-right">
              <p className="font-mono-telemetry text-[10px] sm:text-[11px] leading-relaxed text-[#F5F2EB]/75 max-w-xs mx-auto md:ml-auto md:mr-0">
                THE BEST MEMORIES ARE THE ONES WHERE EVERYONE KNOWS THE NUMBER BEFORE DEPARTURE.
              </p>
            </div>
          </div>

          <div className="mt-12 text-center">
            <p className="font-editorial italic text-xl sm:text-2xl text-[#E5DFD3]/90">
              Built for crews who&apos;d rather watch the mist clear than chase receipts.
            </p>
            <div className="mt-6 flex justify-center gap-4">
              <Link
                to="/trips/trip-darjeeling-1"
                className="inline-flex items-center gap-1.5 font-mono-telemetry text-[10px] text-[#FAF7F2] border-b border-white/40 pb-1 hover:border-[#FAF7F2] transition-colors"
              >
                OPEN SAMPLE DARJEELING TRIP
                <ArrowUpRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* ─────────────────────────────────────────────────────────────────────
          CHAPTER 4: PRESERVED LIVE WEEKEND POOL SIMULATOR (#estimator)
         ───────────────────────────────────────────────────────────────────── */}
      <DarkPineEstimatorSection />

      {/* ─────────────────────────────────────────────────────────────────────
          CHAPTER 5: PLAN A JOURNEY (RED PUSHPIN NOTE + MISTY FOOTER)
         ───────────────────────────────────────────────────────────────────── */}
      <section
        id="journey"
        className="relative pt-24 sm:pt-32 pb-12 px-5 sm:px-8 lg:px-10 overflow-hidden bg-[#121614]"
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
          className="absolute inset-0 bg-gradient-to-b from-[#D9DDD9]/85 via-[#252E28]/55 to-[#0A0D0B]/95"
        />

        <div className="relative z-10 max-w-7xl mx-auto">
          {/* Plan a Journey Pushpin Note */}
          <div className="text-center max-w-md mx-auto">
            <h2 className="font-editorial text-4xl sm:text-6xl text-[#181512] tracking-[-0.02em]">
              Plan a Journey
            </h2>

            {/* Sticky Note with Red Pushpin */}
            <div className="relative mt-10 mx-auto w-64 sm:w-72 bg-[#FAF8F3] text-[#181512] px-6 py-10 rounded-[2px] shadow-[0_24px_60px_rgba(0,0,0,0.45)]">
              {/* Red 3D Pushpin */}
              <div
                aria-hidden="true"
                className="absolute -top-3.5 left-1/2 -translate-x-1/2 flex flex-col items-center"
              >
                <span className="w-5 h-5 rounded-full bg-gradient-to-br from-[#EF4444] via-[#DC2626] to-[#7F1D1D] shadow-[0_4px_10px_rgba(0,0,0,0.45)] ring-1 ring-white/30" />
                <span className="w-1 h-2 bg-black/35 -mt-0.5 rounded-b-full blur-[0.5px]" />
              </div>

              <p className="font-mono-telemetry text-[10px] sm:text-[11px] leading-relaxed text-[#181512]/80">
                TELL US WHERE YOU&apos;RE DREAMING OF, AND WE&apos;LL SHAPE THE WEEKEND.
              </p>
            </div>

            <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
              <Link
                to="/plan-mode"
                className="inline-flex items-center gap-2 rounded-full bg-[#FAF7F2] text-[#0A0C0B] px-6 py-2.5 font-mono-telemetry text-[10px] font-semibold shadow-lg hover:bg-[#EAE2D3] transition-colors"
              >
                START PLANNING
                <ArrowUpRight className="w-3.5 h-3.5" />
              </Link>
              <Link
                to="/onboarding"
                className="inline-flex items-center gap-2 rounded-full border border-white/35 bg-black/25 backdrop-blur-sm text-[#FAF7F2] px-5 py-2.5 font-mono-telemetry text-[10px] hover:bg-black/40 transition-colors"
              >
                SET PREFERENCES
              </Link>
            </div>
          </div>

          {/* Integrated Wanderlust Footer */}
          <footer className="mt-28 pt-12 border-t border-white/15">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-10">
              <div className="lg:col-span-3">
                <span className="font-editorial italic text-2xl text-[#FAF7F2]">Weekora</span>
                <p className="mt-3 text-xs text-[#F5F2EB]/60 max-w-xs leading-relaxed">
                  Weekend travel planning &amp; transparent group pool budgeting for quiet escapes.
                </p>
              </div>

              <div className="lg:col-span-2">
                <p className="font-mono-telemetry text-[10px] text-[#F5F2EB]/50 mb-3">
                  DESTINATIONS
                </p>
                <ul className="space-y-2 font-mono-telemetry text-[10px] text-[#F5F2EB]/80">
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
                <p className="font-mono-telemetry text-[10px] text-[#F5F2EB]/50 mb-3">
                  EXPERIENCES
                </p>
                <ul className="space-y-2 font-mono-telemetry text-[10px] text-[#F5F2EB]/80">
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
                <p className="font-mono-telemetry text-[10px] text-[#F5F2EB]/80 leading-relaxed">
                  STORIES, ROUTES, AND QUIET WEEKENDS WORTH LEAVING FOR.
                </p>
                <form
                  onSubmit={handleNewsletterSubmit}
                  className="mt-4 flex items-center gap-2 border-b border-white/25 pb-2"
                >
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="EMAIL ADDRESS"
                    aria-label="Email address for weekend dispatches"
                    className="w-full bg-transparent text-xs font-mono-telemetry text-[#FAF7F2] placeholder:text-[#F5F2EB]/40 focus:outline-none"
                  />
                  <button
                    type="submit"
                    className="font-mono-telemetry text-[10px] text-[#FAF7F2] hover:text-[#E5B869] cursor-pointer shrink-0"
                  >
                    {subscribed ? 'JOINED ✓' : 'JOIN →'}
                  </button>
                </form>
              </div>
            </div>

            <div className="mt-12 pt-6 border-t border-white/10 flex flex-col sm:flex-row items-center justify-between gap-3 font-mono-telemetry text-[10px] text-[#F5F2EB]/45">
              <span>© {new Date().getFullYear()} WEEKORA. ALL RIGHTS RESERVED.</span>
              <span>DESIGNED FOR 48-HOUR ESCAPES</span>
            </div>
          </footer>
        </div>
      </section>
    </div>
  );
};
