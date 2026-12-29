import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion, useReducedMotion } from 'framer-motion';
import { ArrowRight, Compass, Sparkles } from 'lucide-react';
import { AnimatedCounter } from '../ui/motion';

type TripStyle = 'budget' | 'balanced' | 'luxury';

const STYLE_RATES: Record<
  TripStyle,
  {
    label: string;
    subtitle: string;
    stayPerPersonNight: number;
    foodPerPersonDay: number;
    activitiesPerPerson: number;
    transportPerPerson: number;
  }
> = {
  budget: {
    label: 'Backpacker',
    subtitle: 'Hostels, shared jeeps & local cafes',
    stayPerPersonNight: 1200,
    foodPerPersonDay: 700,
    activitiesPerPerson: 600,
    transportPerPerson: 950,
  },
  balanced: {
    label: 'Boutique',
    subtitle: 'Viewpoint villas, private cab & bistros',
    stayPerPersonNight: 2400,
    foodPerPersonDay: 1250,
    activitiesPerPerson: 1300,
    transportPerPerson: 1450,
  },
  luxury: {
    label: 'Signature',
    subtitle: 'Heritage estates, lounge transfers & tasting menus',
    stayPerPersonNight: 5200,
    foodPerPersonDay: 2400,
    activitiesPerPerson: 2600,
    transportPerPerson: 2200,
  },
};

function formatRupee(val: number): string {
  return `₹${Math.round(val).toLocaleString('en-IN')}`;
}

export const DarkPineEstimatorSection: React.FC = () => {
  const prefersReduced = useReducedMotion();
  const [travelers, setTravelers] = useState(5);
  const [nights, setNights] = useState(1);
  const [style, setStyle] = useState<TripStyle>('balanced');

  const estimate = useMemo(() => {
    const rate = STYLE_RATES[style];
    const days = nights + 1;
    const stay = rate.stayPerPersonNight * nights * travelers;
    const food = rate.foodPerPersonDay * days * travelers;
    const transport = rate.transportPerPerson * travelers;
    const activities = rate.activitiesPerPerson * travelers;
    const total = stay + food + transport + activities;
    const perPerson = Math.round(total / travelers);
    const maxCat = Math.max(stay, food, transport, activities, 1);

    return {
      total,
      perPerson,
      days,
      bars: [
        {
          key: 'stay',
          label: 'Stay',
          amount: stay,
          pct: Math.round((stay / total) * 100),
          barHeightPct: Math.max(22, Math.round((stay / maxCat) * 100)),
          gradient: 'linear-gradient(180deg, #2DD4BF 0%, #0F766E 65%, #102622 100%)',
        },
        {
          key: 'food',
          label: 'Food & Cafes',
          amount: food,
          pct: Math.round((food / total) * 100),
          barHeightPct: Math.max(22, Math.round((food / maxCat) * 100)),
          gradient: 'linear-gradient(180deg, #E5B869 0%, #B45309 68%, #271E12 100%)',
        },
        {
          key: 'transit',
          label: 'Transit',
          amount: transport,
          pct: Math.round((transport / total) * 100),
          barHeightPct: Math.max(22, Math.round((transport / maxCat) * 100)),
          gradient: 'linear-gradient(180deg, #38BDF8 0%, #0369A1 68%, #0F202D 100%)',
        },
        {
          key: 'activities',
          label: 'Activities',
          amount: activities,
          pct: Math.round((activities / total) * 100),
          barHeightPct: Math.max(22, Math.round((activities / maxCat) * 100)),
          gradient: 'linear-gradient(180deg, #34D399 0%, #15803D 68%, #112419 100%)',
        },
      ],
    };
  }, [travelers, nights, style]);

  return (
    <section
      id="estimator"
      data-chapter="Estimator"
      className="tone-parchment py-20 sm:py-28 px-4 sm:px-8 lg:px-10"
    >
      <div className="max-w-7xl mx-auto">
        {/* Plasma EarnGrowth-Inspired Contained Dark Aurora-Pine Card (#0B1715) */}
        <div className="relative overflow-hidden rounded-[2rem] bg-[#0B1715] text-[#FAF7F2] border border-white/10 shadow-[0_32px_90px_-24px_rgba(5,7,11,0.55)] p-6 sm:p-10 lg:p-14">
          {/* Subtle Ambient Radial Light inside Dark Pine Theater */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-36 -right-24 h-96 w-96 rounded-full opacity-25 blur-3xl"
            style={{
              background:
                'radial-gradient(circle, rgba(45,212,191,0.45) 0%, rgba(229,184,105,0.18) 55%, transparent 80%)',
            }}
          />

          <div className="relative z-10 grid lg:grid-cols-12 gap-10 lg:gap-12 items-center">
            {/* Left Controls Column */}
            <div className="lg:col-span-6 space-y-8">
              <div>
                <p className="font-mono-telemetry text-[11px] text-[#2DD4BF]">
                  LIVE WEEKEND POOL SIMULATOR
                </p>
                <h2 className="mt-3 text-3xl sm:text-4xl lg:text-[2.85rem] font-semibold tracking-[-0.035em] leading-[1.06] text-[#FAF7F2]">
                  Know your exact per-person share before anyone packs a{' '}
                  <span className="font-editorial italic font-normal text-[#E5B869] text-[1.14em]">
                    rucksack.
                  </span>
                </h2>
                <p className="mt-3 text-sm sm:text-base text-[#FAF7F2]/70 max-w-lg leading-relaxed">
                  Dial your crew count, nights away, and comfort tier. Weekora projects stay, dining,
                  road/rail transit, and local experiences instantly.
                </p>
              </div>

              {/* Comfort Tier Pill Selector */}
              <div className="space-y-2.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-mono-telemetry text-[10px] text-[#FAF7F2]/60">
                    COMFORT TIER
                  </span>
                  <span className="text-[#E5B869] font-medium">{STYLE_RATES[style].subtitle}</span>
                </div>
                <div
                  role="radiogroup"
                  aria-label="Weekend comfort tier"
                  className="grid grid-cols-3 gap-2 rounded-full bg-white/[0.06] p-1.5 border border-white/10"
                >
                  {(['budget', 'balanced', 'luxury'] as const).map((tierKey) => {
                    const active = style === tierKey;
                    return (
                      <button
                        key={tierKey}
                        type="button"
                        role="radio"
                        aria-checked={active}
                        onClick={() => setStyle(tierKey)}
                        className={`relative rounded-full py-2.5 px-3 text-xs sm:text-sm font-medium cursor-pointer transition-colors active:scale-[0.98] ${
                          active ? 'text-[#181512]' : 'text-[#FAF7F2]/75 hover:text-[#FAF7F2]'
                        }`}
                      >
                        {active && (
                          <motion.span
                            layoutId="darkPineTierPill"
                            transition={
                              prefersReduced
                                ? { duration: 0 }
                                : { type: 'spring', stiffness: 420, damping: 34 }
                            }
                            className="absolute inset-0 rounded-full bg-[#FAF6F0]"
                          />
                        )}
                        <span className="relative z-10">{STYLE_RATES[tierKey].label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Range Sliders */}
              <div className="grid sm:grid-cols-2 gap-6">
                <div className="rounded-2xl bg-white/[0.04] border border-white/10 p-4 space-y-3">
                  <div className="flex items-center justify-between">
                    <label
                      htmlFor="pine-est-travelers"
                      className="text-xs font-mono-telemetry text-[#FAF7F2]/65"
                    >
                      CREW SIZE
                    </label>
                    <span className="text-sm font-semibold text-[#2DD4BF] tabular-nums">
                      {travelers} Travelers
                    </span>
                  </div>
                  <input
                    id="pine-est-travelers"
                    type="range"
                    min={2}
                    max={10}
                    value={travelers}
                    aria-label="Number of travelers"
                    onChange={(e) => setTravelers(Number(e.target.value))}
                    className="estimator-range w-full"
                  />
                  <div className="flex justify-between text-[11px] font-mono text-[#FAF7F2]/40">
                    <span>02</span>
                    <span>06</span>
                    <span>10</span>
                  </div>
                </div>

                <div className="rounded-2xl bg-white/[0.04] border border-white/10 p-4 space-y-3">
                  <div className="flex items-center justify-between">
                    <label
                      htmlFor="pine-est-nights"
                      className="text-xs font-mono-telemetry text-[#FAF7F2]/65"
                    >
                      DURATION
                    </label>
                    <span className="text-sm font-semibold text-[#E5B869] tabular-nums">
                      {nights} {nights === 1 ? 'Night' : 'Nights'} · {estimate.days}D
                    </span>
                  </div>
                  <input
                    id="pine-est-nights"
                    type="range"
                    min={1}
                    max={4}
                    value={nights}
                    aria-label="Number of nights"
                    onChange={(e) => setNights(Number(e.target.value))}
                    className="estimator-range w-full"
                  />
                  <div className="flex justify-between text-[11px] font-mono text-[#FAF7F2]/40">
                    <span>1N</span>
                    <span>2N</span>
                    <span>4N</span>
                  </div>
                </div>
              </div>

              {/* Dual Direct Mode Launch Pills */}
              <div className="flex flex-wrap items-center gap-3 pt-1">
                <Link
                  to="/onboarding"
                  className="inline-flex items-center gap-2 rounded-full bg-[#FAF6F0] text-[#181512] px-6 py-3.5 text-sm font-semibold hover:bg-[#EAE2D3] active:scale-[0.98] transition-all"
                >
                  <Compass className="h-4 w-4 text-[#0F5C5C]" />
                  I Know My Destination
                  <ArrowRight className="h-4 w-4" />
                </Link>
                <Link
                  to="/unplanned-onboarding"
                  className="inline-flex items-center gap-2 rounded-full bg-white/10 text-[#FAF6F0] backdrop-blur-md border border-white/15 px-6 py-3.5 text-sm font-semibold hover:bg-white/15 active:scale-[0.98] transition-all"
                >
                  <Sparkles className="h-4 w-4 text-[#E5B869]" />
                  Surprise Us Within Budget
                </Link>
              </div>
            </div>

            {/* Right Output Column: Rolling INR Digits + 4 Rising Vertical Emerald-Gold Bars */}
            <div className="lg:col-span-6">
              <div className="rounded-[1.75rem] bg-[#07100F]/90 border border-white/10 p-6 sm:p-8 space-y-8">
                {/* Oversized Rolling Counters */}
                <div className="flex flex-wrap items-end justify-between gap-4 pb-6 border-b border-white/10">
                  <div>
                    <p className="font-mono-telemetry text-[10px] text-[#FAF7F2]/55">
                      ESTIMATED PER PERSON
                    </p>
                    <p className="mt-1.5 text-4xl sm:text-5xl font-semibold tracking-[-0.04em] text-[#FAF7F2] tabular-nums">
                      <AnimatedCounter
                        value={estimate.perPerson}
                        duration={0.45}
                        formatter={formatRupee}
                      />
                    </p>
                  </div>
                  <div className="text-left sm:text-right">
                    <p className="font-mono-telemetry text-[10px] text-[#2DD4BF]">
                      CREW POOL ({travelers}PAX)
                    </p>
                    <p className="mt-1 text-2xl sm:text-3xl font-editorial italic text-[#E5B869] tabular-nums">
                      <AnimatedCounter
                        value={estimate.total}
                        duration={0.45}
                        formatter={formatRupee}
                      />
                    </p>
                  </div>
                </div>

                {/* 4 Rising Vertical Bars (Plasma EarnGrowth signature) */}
                <div>
                  <div className="h-48 sm:h-52 grid grid-cols-4 gap-3 sm:gap-5 items-end pt-4 px-1">
                    {estimate.bars.map((bar) => (
                      <div key={bar.key} className="h-full flex flex-col justify-end items-center">
                        <span className="mb-2 font-mono text-[11px] font-medium text-[#FAF7F2]/80 tabular-nums">
                          {bar.pct}%
                        </span>
                        <div className="w-full h-36 sm:h-40 rounded-2xl bg-white/[0.04] border border-white/[0.07] p-1 flex items-end overflow-hidden">
                          <motion.div
                            className="w-full rounded-xl"
                            style={{ background: bar.gradient }}
                            initial={false}
                            animate={{ height: `${bar.barHeightPct}%` }}
                            transition={
                              prefersReduced
                                ? { duration: 0 }
                                : { duration: 0.55, ease: [0.22, 0.61, 0.36, 1] }
                            }
                          />
                        </div>
                      </div>
                    ))}
                  </div>

                  {/* Category Labels & Rupee Amounts */}
                  <div className="mt-4 grid grid-cols-4 gap-3 sm:gap-5 text-center">
                    {estimate.bars.map((bar) => (
                      <div key={bar.key} className="space-y-0.5">
                        <p className="text-xs font-medium text-[#FAF7F2]/85 truncate">
                          {bar.label}
                        </p>
                        <p className="font-mono text-[11px] text-[#FAF7F2]/55 tabular-nums">
                          <AnimatedCounter
                            value={bar.amount}
                            duration={0.4}
                            formatter={formatRupee}
                          />
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
