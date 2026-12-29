import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion, useReducedMotion } from 'framer-motion';
import {
  ArrowRight,
  Calendar,
  CheckCircle2,
  Compass,
  FileText,
  MapPin,
  Receipt,
  Sliders,
  Sparkles,
  Users,
  Vote,
  Wallet,
} from 'lucide-react';
import { Badge, Button, Card, ProgressBar } from '../components/ui';
import {
  AnimatedCounter,
  ScrollReveal,
  StaggerContainer,
  StaggerItem,
} from '../components/ui/motion';
import { GlassControls } from '../context/GlassThemeContext';

const FEATURES = [
  {
    icon: Wallet,
    title: 'Smart Trip Budgets & Pools',
    description:
      'Set category-wise budgets across transportation, hotel, food, activities, and emergency reserves with live visual charts.',
  },
  {
    icon: MapPin,
    title: 'Destination, Weather & Stays',
    description:
      'Explore weekend getaways like Darjeeling, Gangtok, and Shillong, compare hotel stays, and check weather with indoor backups.',
  },
  {
    icon: Sparkles,
    title: 'AI Weekend Itinerary Architect',
    description:
      'Generate day-by-day schedules tuned to your pace and budget, drag-and-drop activities, and confirm your final plan.',
  },
  {
    icon: Vote,
    title: 'Group Members & Polls',
    description:
      'Manage your travel crew, track equal or custom contributions, and vote on stays or activities together.',
  },
  {
    icon: Receipt,
    title: 'Zero-Friction Expense Splitting',
    description:
      'Record expenses with equal or custom shares, track settled vs. unsettled items, and see who owes whom automatically.',
  },
  {
    icon: FileText,
    title: 'Branded PDF Trip Reports',
    description:
      'Export a complete weekend summary with itinerary, budget vs. actuals, member balances, and settlements in one click.',
  },
];

const STEPS = [
  {
    step: '01',
    title: 'Create & Invite Your Crew',
    description:
      'Pick your route, weekend dates, trip purpose, and target budget. Share a quick invite code so everyone joins in seconds.',
  },
  {
    step: '02',
    title: 'Discover, Vote & Build with AI',
    description:
      'Shortlist places and hotels, run quick group polls, and let Weekora AI draft a balanced day-by-day itinerary to refine.',
  },
  {
    step: '03',
    title: 'Track Spend & Settle Cleanly',
    description:
      'Log road-trip fuel, stays, and meals on the go. Review automated balances and download a polished PDF trip report.',
  },
];

type TripStyle = 'budget' | 'balanced' | 'luxury';

const STYLE_RATES: Record<
  TripStyle,
  {
    label: string;
    stayPerPersonNight: number;
    foodPerPersonDay: number;
    activitiesPerPerson: number;
    transportPerPerson: number;
  }
> = {
  budget: {
    label: 'Budget',
    stayPerPersonNight: 1200,
    foodPerPersonDay: 700,
    activitiesPerPerson: 600,
    transportPerPerson: 950,
  },
  balanced: {
    label: 'Balanced',
    stayPerPersonNight: 2400,
    foodPerPersonDay: 1250,
    activitiesPerPerson: 1300,
    transportPerPerson: 1450,
  },
  luxury: {
    label: 'Luxury',
    stayPerPersonNight: 5200,
    foodPerPersonDay: 2400,
    activitiesPerPerson: 2600,
    transportPerPerson: 2200,
  },
};

function formatINR(val: number): string {
  return `INR ${Math.round(val).toLocaleString('en-IN')}`;
}

export const LandingPage: React.FC = () => {
  const prefersReduced = useReducedMotion();

  // Interactive Weekend Trip Estimator state
  const [travelers, setTravelers] = useState(5);
  const [nights, setNights] = useState(1);
  const [style, setStyle] = useState<TripStyle>('budget');

  const estimate = useMemo(() => {
    const rate = STYLE_RATES[style];
    const days = nights + 1;
    const stay = rate.stayPerPersonNight * nights * travelers;
    const food = rate.foodPerPersonDay * days * travelers;
    const activities = rate.activitiesPerPerson * travelers;
    const transport = rate.transportPerPerson * travelers;
    const total = stay + food + activities + transport;
    const perPerson = Math.round(total / travelers);

    return {
      total,
      perPerson,
      breakdown: [
        { label: 'Hotel', amount: stay, pct: Math.round((stay / total) * 100), color: 'bg-[#0F5C5C]' },
        { label: 'Food', amount: food, pct: Math.round((food / total) * 100), color: 'bg-[#D97706]' },
        { label: 'Transportation', amount: transport, pct: Math.round((transport / total) * 100), color: 'bg-sky-600' },
        { label: 'Activities', amount: activities, pct: Math.round((activities / total) * 100), color: 'bg-emerald-600' },
      ],
    };
  }, [travelers, nights, style]);

  return (
    <div className="min-h-screen bg-transparent text-[var(--gw-ink)]">
      {/* Floating Glass Navbar */}
      <div className="sticky top-0 z-30 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-3">
        <header className="gw-glass rounded-[20px] h-[62px] px-4 sm:px-5 flex items-center justify-between gap-3">
          <Link to="/" className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-[10px] bg-[var(--gw-accent)] text-[var(--gw-accent-ink)] shadow-xs">
              <Compass className="h-5 w-5" />
            </div>
            <span className="text-lg font-bold tracking-tight font-display text-[var(--gw-ink)]">
              Weekora
            </span>
          </Link>

          <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-[var(--gw-muted)]">
            <a href="#estimator" className="hover:text-[var(--gw-ink)]">
              Trip Estimator
            </a>
            <a href="#features" className="hover:text-[var(--gw-ink)]">
              Features
            </a>
            <a href="#workflow" className="hover:text-[var(--gw-ink)]">
              How It Works
            </a>
          </nav>

          <div className="flex items-center gap-2 sm:gap-2.5">
            <GlassControls />
            <Link to="/dashboard">
              <Button size="sm" rightIcon={<ArrowRight className="h-4 w-4" />}>
                Open Dashboard
              </Button>
            </Link>
          </div>
        </header>
      </div>

      {/* Hero Section */}
      <section className="relative overflow-hidden pt-14 pb-20 lg:pt-20 lg:pb-24">
        <div className="absolute inset-0 pointer-events-none">
          <div className="absolute -top-24 right-0 h-96 w-96 rounded-full bg-blue-500/20 blur-3xl animate-float" />
          <div
            className="absolute bottom-0 -left-24 h-80 w-80 rounded-full bg-violet-500/20 blur-3xl animate-float"
            style={{ animationDelay: '2.5s' }}
          />
        </div>

        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid lg:grid-cols-12 gap-12 items-center">
          <StaggerContainer className="lg:col-span-6 space-y-6" staggerDelay={0.08}>
            <StaggerItem>
              <Badge variant="primary" className="px-3 py-1 text-xs">
                <Sparkles className="h-3.5 w-3.5" />
                10-Module Weekend Trip Planner
              </Badge>
            </StaggerItem>

            <StaggerItem>
              <h1 className="text-4xl sm:text-5xl lg:text-[54px] font-bold tracking-tight text-slate-900 font-display leading-[1.08]">
                Plan unforgettable weekends,{' '}
                <span className="text-[#0F5C5C]">without the group-chat chaos.</span>
              </h1>
            </StaggerItem>

            <StaggerItem>
              <p className="text-base sm:text-lg text-slate-600 leading-relaxed max-w-xl">
                Weekora brings your travel crew, AI-crafted itineraries, destination discovery,
                hotel comparisons, weather forecasts, shared budgets, and instant expense
                settlements into one calm workspace.
              </p>
            </StaggerItem>

            <StaggerItem>
              <div className="flex flex-wrap items-center gap-3 pt-2">
                <Link to="/dashboard">
                  <Button size="lg" rightIcon={<ArrowRight className="h-4 w-4" />}>
                    Start Planning
                  </Button>
                </Link>

                <Link to="/trips/trip-darjeeling-1">
                  <Button
                    variant="outline"
                    size="lg"
                    leftIcon={<Sparkles className="h-4 w-4 text-[#D97706]" />}
                  >
                    Explore Darjeeling Plan
                  </Button>
                </Link>
              </div>
            </StaggerItem>

            <StaggerItem>
              <div className="pt-4 flex flex-wrap items-center gap-x-6 gap-y-2 text-xs font-medium text-slate-500">
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="h-4 w-4 text-[#0F5C5C]" />
                  AI Day-by-Day Schedules
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="h-4 w-4 text-[#0F5C5C]" />
                  Automated Split Settlements
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="h-4 w-4 text-[#0F5C5C]" />
                  1-Click PDF Trip Reports
                </span>
              </div>
            </StaggerItem>
          </StaggerContainer>

          {/* Editorial Visual Preview Stack */}
          <StaggerContainer className="lg:col-span-6 space-y-4" staggerDelay={0.1} delayChildren={0.12}>
            <StaggerItem>
              <Card interactive className="p-6 shadow-lg border-[#E2DFD7]">
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <div className="flex items-center gap-2">
                      <Badge variant="success">Confirmed</Badge>
                      <span className="text-xs font-medium text-slate-500">
                        Siliguri / NJP → Darjeeling
                      </span>
                    </div>
                    <h3 className="mt-2 text-xl font-bold text-slate-900 font-display">
                      Darjeeling Weekend Trip – 2 Days
                    </h3>
                    <div className="mt-1 flex items-center gap-3 text-xs text-slate-500">
                      <span className="inline-flex items-center gap-1">
                        <Calendar className="h-3.5 w-3.5" /> 2 Days • Sat–Sun
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <Users className="h-3.5 w-3.5" /> 5 Friends
                      </span>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="text-xs text-slate-500">Budget</p>
                    <p className="text-lg font-bold text-[#0F5C5C]">INR 15,000</p>
                  </div>
                </div>

                <div className="mt-5">
                  <ProgressBar
                    value={74}
                    variant="primary"
                    label="INR 11,050 spent of INR 15,000"
                    showValue
                  />
                </div>

                <div className="mt-5 grid grid-cols-3 gap-2.5">
                  <div className="rounded-xl bg-[#FAFAF8] border border-[#ECE9E1] p-3">
                    <p className="text-[11px] text-slate-500">AI Itinerary</p>
                    <p className="mt-0.5 text-sm font-semibold text-slate-900">7 Stops</p>
                  </div>
                  <div className="rounded-xl bg-[#FAFAF8] border border-[#ECE9E1] p-3">
                    <p className="text-[11px] text-slate-500">Hotel Split</p>
                    <p className="mt-0.5 text-sm font-semibold text-slate-900">₹1,000 / friend</p>
                  </div>
                  <div className="rounded-xl bg-[#FAFAF8] border border-[#ECE9E1] p-3">
                    <p className="text-[11px] text-slate-500">Avg / Person</p>
                    <p className="mt-0.5 text-sm font-semibold text-slate-900">INR 3,000</p>
                  </div>
                </div>
              </Card>
            </StaggerItem>

            <StaggerItem>
              <div className="grid sm:grid-cols-2 gap-4">
                <Card
                  interactive
                  className="p-4 bg-[#0F5C5C] text-white border-transparent shadow-md"
                >
                  <div className="flex items-center gap-2 text-teal-200 text-xs font-medium">
                    <Sparkles className="h-3.5 w-3.5" />
                    Day 1 • AI Highlight
                  </div>
                  <p className="mt-1.5 text-sm font-semibold">
                    04:30 Tiger Hill Sunrise &amp; Batasia Loop
                  </p>
                  <p className="mt-1 text-xs text-teal-100/85">
                    Followed by Ghoom Monastery, check-in, and evening stroll on Mall Road.
                  </p>
                </Card>

                <Card interactive className="p-4 border-[#E2DFD7] shadow-md">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-slate-700">
                      Instant Settlements
                    </span>
                    <Badge variant="accent">Auto-Split</Badge>
                  </div>
                  <div className="mt-2.5 space-y-1.5 text-xs">
                    <div className="flex items-center justify-between text-slate-600">
                      <span>Kabir → Aarav</span>
                      <span className="font-semibold text-slate-900">INR 2,210</span>
                    </div>
                    <div className="flex items-center justify-between text-slate-600">
                      <span>Priya → Aarav</span>
                      <span className="font-semibold text-slate-900">INR 710</span>
                    </div>
                  </div>
                </Card>
              </div>
            </StaggerItem>
          </StaggerContainer>
        </div>
      </section>

      {/* Interactive Weekend Trip Estimator Widget */}
      <section id="estimator" className="pb-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <ScrollReveal>
            <Card padding="lg" className="border-[#E2DFD7] shadow-lg overflow-hidden">
              <div className="grid lg:grid-cols-12 gap-8 items-center">
                <div className="lg:col-span-7 space-y-6">
                  <div>
                    <Badge variant="accent" className="mb-2">
                      <Sliders className="h-3 w-3" />
                      Interactive Weekend Estimator
                    </Badge>
                    <h2 className="text-2xl sm:text-3xl font-bold text-slate-900 font-display">
                      Preview your group’s weekend budget in real time.
                    </h2>
                    <p className="mt-1 text-sm text-slate-500">
                      Adjust crew size, trip length, and comfort level to see an instant per-person
                      breakdown before you even create a trip.
                    </p>
                  </div>

                  {/* Sliders */}
                  <div className="grid sm:grid-cols-2 gap-6">
                    <div className="space-y-2">
                      <div className="flex items-center justify-between text-sm">
                        <label htmlFor="est-travelers" className="font-medium text-slate-700">
                          Travelers
                        </label>
                        <span className="font-bold text-[#0F5C5C]">
                          {travelers} {travelers === 1 ? 'person' : 'people'}
                        </span>
                      </div>
                      <input
                        id="est-travelers"
                        type="range"
                        min={2}
                        max={10}
                        value={travelers}
                        onChange={(e) => setTravelers(Number(e.target.value))}
                        className="w-full accent-[#0F5C5C] cursor-pointer"
                      />
                      <div className="flex justify-between text-[11px] text-slate-400">
                        <span>2</span>
                        <span>6</span>
                        <span>10</span>
                      </div>
                    </div>

                    <div className="space-y-2">
                      <div className="flex items-center justify-between text-sm">
                        <label htmlFor="est-nights" className="font-medium text-slate-700">
                          Nights
                        </label>
                        <span className="font-bold text-[#0F5C5C]">
                          {nights} {nights === 1 ? 'night' : 'nights'} ({nights + 1} days)
                        </span>
                      </div>
                      <input
                        id="est-nights"
                        type="range"
                        min={1}
                        max={4}
                        value={nights}
                        onChange={(e) => setNights(Number(e.target.value))}
                        className="w-full accent-[#0F5C5C] cursor-pointer"
                      />
                      <div className="flex justify-between text-[11px] text-slate-400">
                        <span>1 night</span>
                        <span>2 nights</span>
                        <span>4 nights</span>
                      </div>
                    </div>
                  </div>

                  {/* Style Pill Selector */}
                  <div className="space-y-2">
                    <span className="block text-sm font-medium text-slate-700">Trip Style</span>
                    <div className="inline-flex rounded-xl bg-[#F4F2EC] p-1">
                      {(['budget', 'balanced', 'luxury'] as const).map((key) => {
                        const active = style === key;
                        return (
                          <button
                            key={key}
                            type="button"
                            onClick={() => setStyle(key)}
                            className={`relative rounded-lg px-4 py-2 text-xs sm:text-sm font-medium cursor-pointer transition-colors ${
                              active ? 'text-slate-900' : 'text-slate-600 hover:text-slate-900'
                            }`}
                          >
                            {active && (
                              <motion.span
                                layoutId="estimatorStylePill"
                                transition={
                                  prefersReduced
                                    ? { duration: 0 }
                                    : { type: 'spring', stiffness: 420, damping: 32 }
                                }
                                className="absolute inset-0 rounded-lg bg-white shadow-xs"
                              />
                            )}
                            <span className="relative z-10">{STYLE_RATES[key].label}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>

                {/* Live Animated Estimate Output */}
                <div className="lg:col-span-5 rounded-2xl bg-[#FAFAF8] border border-[#E7E5E0] p-6 space-y-5">
                  <div className="flex items-end justify-between gap-4 border-b border-[#E7E5E0] pb-4">
                    <div>
                      <p className="text-xs font-medium text-slate-500">Estimated Per Person</p>
                      <p className="mt-1 text-3xl font-bold text-[#0F5C5C] font-display">
                        <AnimatedCounter
                          value={estimate.perPerson}
                          duration={0.45}
                          formatter={formatINR}
                        />
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="text-xs text-slate-500">Group Total</p>
                      <p className="text-base font-bold text-slate-900">
                        <AnimatedCounter
                          value={estimate.total}
                          duration={0.45}
                          formatter={formatINR}
                        />
                      </p>
                    </div>
                  </div>

                  <div className="space-y-3">
                    {estimate.breakdown.map((item) => (
                      <div key={item.label} className="space-y-1">
                        <div className="flex items-center justify-between text-xs">
                          <span className="font-medium text-slate-700">{item.label}</span>
                          <span className="text-slate-600">
                            <AnimatedCounter
                              value={item.amount}
                              duration={0.4}
                              formatter={formatINR}
                            />{' '}
                            <span className="text-slate-400">({item.pct}%)</span>
                          </span>
                        </div>
                        <div className="h-2 w-full rounded-full bg-[#ECE9E1] overflow-hidden">
                          <motion.div
                            className={`h-full rounded-full ${item.color}`}
                            animate={{ width: `${item.pct}%` }}
                            transition={
                              prefersReduced
                                ? { duration: 0 }
                                : { type: 'spring', stiffness: 260, damping: 28 }
                            }
                          />
                        </div>
                      </div>
                    ))}
                  </div>

                  <Link to="/dashboard" className="block pt-1">
                    <Button className="w-full" size="lg" rightIcon={<ArrowRight className="h-4 w-4" />}>
                      Start Planning This Trip
                    </Button>
                  </Link>
                </div>
              </div>
            </Card>
          </ScrollReveal>
        </div>
      </section>

      {/* 6-Feature Grid */}
      <section id="features" className="py-20 bg-transparent border-y border-[var(--gw-border)]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <ScrollReveal className="max-w-2xl">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#0F5C5C]">
              Built for Weekend Escapes
            </p>
            <h2 className="mt-2 text-3xl sm:text-4xl font-bold text-slate-900 font-display">
              Everything your group needs from idea to settlement.
            </h2>
          </ScrollReveal>

          <div className="mt-12 grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {FEATURES.map((feature, idx) => {
              const Icon = feature.icon;
              return (
                <ScrollReveal key={feature.title} delay={idx * 0.06}>
                  <Card interactive className="p-6 h-full">
                    <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-teal-50 text-[#0F5C5C]">
                      <Icon className="h-5 w-5" />
                    </div>
                    <h3 className="mt-4 text-lg font-semibold text-slate-900 font-display">
                      {feature.title}
                    </h3>
                    <p className="mt-2 text-sm text-slate-600 leading-relaxed">
                      {feature.description}
                    </p>
                  </Card>
                </ScrollReveal>
              );
            })}
          </div>
        </div>
      </section>

      {/* 3-Step Workflow */}
      <section id="workflow" className="py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <ScrollReveal className="text-center max-w-2xl mx-auto">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#D97706]">
              Simple 3-Step Flow
            </p>
            <h2 className="mt-2 text-3xl sm:text-4xl font-bold text-slate-900 font-display">
              From Friday impulse to Sunday memories.
            </h2>
          </ScrollReveal>

          <div className="mt-12 grid md:grid-cols-3 gap-6">
            {STEPS.map((item, idx) => (
              <ScrollReveal key={item.step} delay={idx * 0.08}>
                <Card interactive className="p-6 h-full relative overflow-hidden">
                  <span className="text-4xl font-bold text-[#0F5C5C]/15 font-display">
                    {item.step}
                  </span>
                  <h3 className="mt-3 text-lg font-semibold text-slate-900 font-display">
                    {item.title}
                  </h3>
                  <p className="mt-2 text-sm text-slate-600 leading-relaxed">
                    {item.description}
                  </p>
                </Card>
              </ScrollReveal>
            ))}
          </div>

          <ScrollReveal delay={0.1}>
            <div className="mt-14 rounded-3xl bg-[#0F5C5C] px-8 py-12 text-center text-white shadow-xl">
              <h3 className="text-2xl sm:text-3xl font-bold font-display">
                Ready to plan your next weekend getaway?
              </h3>
              <p className="mt-2 text-sm sm:text-base text-teal-100 max-w-xl mx-auto">
                Jump straight into the pre-seeded Darjeeling, Gangtok &amp; Shillong workspace or
                create your own weekend trip in seconds.
              </p>
              <div className="mt-6 flex flex-wrap justify-center gap-3">
                <Link to="/dashboard">
                  <Button variant="secondary" size="lg" rightIcon={<ArrowRight className="h-4 w-4" />}>
                    Open Dashboard
                  </Button>
                </Link>
              </div>
            </div>
          </ScrollReveal>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-[var(--gw-border)] gw-glass rounded-none py-8">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-sm text-slate-500">
          <div className="flex items-center gap-2 font-semibold text-slate-800">
            <Compass className="h-4 w-4 text-[#0F5C5C]" />
            Weekora – Weekend Planner
          </div>
          <p className="text-xs">
            Collaborative itineraries, smart budgets, group voting &amp; instant settlements.
          </p>
        </div>
      </footer>
    </div>
  );
};
