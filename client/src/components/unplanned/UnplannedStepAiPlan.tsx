import React, { useCallback, useMemo } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  BedDouble,
  CalendarDays,
  CheckCircle2,
  Compass,
  Lightbulb,
  MapPin,
  Sparkles,
  TrainFront,
  Users,
  Utensils,
  Wallet,
} from 'lucide-react';
import {
  getDestinationCatalogEntry,
  type UnplannedBudgetBreakdown,
  type UnplannedTripState,
} from '../../services/unplannedData';
import {
  formatOnboardingCurrency,
  type OnboardingCurrency,
} from '../../services/onboardingData';
import { AlertBanner, Badge, Button, Card, ProgressBar } from '../ui';
import { AnimatedCounter, StaggerContainer, StaggerItem } from '../ui/motion';

export interface UnplannedStepAiPlanProps {
  state: UnplannedTripState;
  breakdown: UnplannedBudgetBreakdown;
  onBack: () => void;
  onNext: () => void;
}

export const UnplannedStepAiPlan: React.FC<UnplannedStepAiPlanProps> = ({
  state,
  breakdown,
  onBack,
  onNext,
}) => {
  const currency = (state.currency as OnboardingCurrency) || 'INR';
  const totalTravelers = Math.max(1, state.adults + state.children);
  const totalNights = useMemo(
    () => state.stops.reduce((sum, s) => sum + Math.max(1, s.nights), 0),
    [state.stops]
  );
  const totalDays = state.stops.length > 0 ? totalNights + 1 : 0;

  const formatCurr = useCallback(
    (val: number) => formatOnboardingCurrency(val, currency),
    [currency]
  );

  const budgetRows = useMemo(
    () => [
      { label: 'Transportation', amount: breakdown.transportation },
      { label: 'Hotel / Accommodation', amount: breakdown.hotel },
      { label: 'Food & Dining', amount: breakdown.food },
      { label: 'Activities & Attractions', amount: breakdown.activities },
      { label: 'Local Transportation', amount: breakdown.localTransport },
      { label: 'Other Expenses', amount: breakdown.other },
    ],
    [breakdown]
  );

  const utilizationPct =
    breakdown.userBudget > 0
      ? Math.round((breakdown.totalEstimated / breakdown.userBudget) * 100)
      : 0;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="space-y-1.5">
        <div className="inline-flex items-center gap-1.5 rounded-full bg-teal-50 border border-teal-200 px-3 py-1 text-xs font-semibold text-[#0F5C5C] uppercase tracking-wider">
          <Sparkles className="h-3.5 w-3.5" />
          STEP 11 • AI PLAN &amp; BUDGET
        </div>
        <h2 className="text-2xl sm:text-3xl font-bold text-slate-900 font-display">
          Your Personalized Travel Plan
        </h2>
        <p className="text-sm text-slate-600 max-w-2xl">
          Here's your suggested journey based on your preferences.
        </p>
      </div>

      {/* Mock Estimate Notice */}
      <AlertBanner variant="info" title="Illustrative Mock Travel Plan">
        This plan is generated locally in your browser using curated mock travel estimates — no
        live booking or external AI API is invoked. You can refine every detail on your dashboard.
      </AlertBanner>

      {/* Main 2-Column Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left: Trip Summary */}
        <div className="lg:col-span-7 space-y-5">
          {/* Core Trip Overview */}
          <Card className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-base font-bold text-slate-900 font-display">Trip Summary</h3>
              <Badge variant="primary">
                {totalNights} {totalNights === 1 ? 'Night' : 'Nights'} / {totalDays}{' '}
                {totalDays === 1 ? 'Day' : 'Days'}
              </Badge>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
              <div className="rounded-xl border border-[#ECE9E1] bg-[#FAFAF8] p-3">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 flex items-center gap-1">
                  <MapPin className="h-3.5 w-3.5 text-[#0F5C5C]" />
                  Starting Location
                </p>
                <p className="mt-1 font-semibold text-slate-900">
                  {state.startingLocation || 'Not specified'}
                </p>
              </div>

              <div className="rounded-xl border border-[#ECE9E1] bg-[#FAFAF8] p-3">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 flex items-center gap-1">
                  <Users className="h-3.5 w-3.5 text-[#D97706]" />
                  Travelers
                </p>
                <p className="mt-1 font-semibold text-slate-900">
                  {totalTravelers} {totalTravelers === 1 ? 'Traveler' : 'Travelers'} ({state.adults}{' '}
                  {state.adults === 1 ? 'Adult' : 'Adults'}
                  {state.children > 0
                    ? `, ${state.children} ${state.children === 1 ? 'Child' : 'Children'}`
                    : ''}
                  ) • {state.groupType}
                </p>
              </div>
            </div>

            {/* Multi-destination Route */}
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-2 flex items-center gap-1">
                <Compass className="h-3.5 w-3.5 text-[#0F5C5C]" />
                Multi-Destination Route
              </p>
              <div className="flex flex-wrap items-center gap-2">
                {state.startingLocation && (
                  <>
                    <span className="rounded-lg border border-[#E2DFD7] bg-white px-2.5 py-1 text-xs font-medium text-slate-700">
                      {state.startingLocation}
                    </span>
                    <ArrowRight className="h-3.5 w-3.5 text-slate-400" />
                  </>
                )}
                {state.stops.map((stop, idx) => (
                  <React.Fragment key={stop.id}>
                    <span className="rounded-lg border border-teal-200 bg-teal-50/70 px-2.5 py-1 text-xs font-semibold text-[#0F5C5C]">
                      {stop.name} ({stop.nights}N)
                    </span>
                    {idx < state.stops.length - 1 && (
                      <ArrowRight className="h-3.5 w-3.5 text-slate-400" />
                    )}
                  </React.Fragment>
                ))}
              </div>
            </div>

            {/* Interests & Transportation */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-[#ECE9E1]">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1.5">
                  Travel Interests
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {state.interests.map((interest) => (
                    <Badge key={interest} variant="primary">
                      {interest}
                    </Badge>
                  ))}
                </div>
              </div>
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1.5 flex items-center gap-1">
                  <TrainFront className="h-3.5 w-3.5 text-[#0F5C5C]" />
                  Preferred Transport
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {state.travelMethods.map((method) => (
                    <Badge key={method} variant="accent">
                      {method}
                    </Badge>
                  ))}
                </div>
              </div>
            </div>
          </Card>

          {/* Per-Stop Highlights: Hotels, Restaurants, Local Foods, Attractions */}
          <StaggerContainer className="space-y-4">
            {state.stops.map((stop, idx) => {
              const entry = getDestinationCatalogEntry(stop.destinationId || stop.name);
              const hotel = state.selectedHotels[stop.id] ?? null;
              const skipped = Boolean(state.skippedHotels[stop.id]);
              const restaurants = state.selectedRestaurants[stop.id] ?? [];

              return (
                <StaggerItem key={stop.id}>
                  <Card className="space-y-3.5">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2.5">
                        <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#0F5C5C] text-xs font-bold text-white">
                          {idx + 1}
                        </span>
                        <div>
                          <h4 className="text-sm font-bold text-slate-900 font-display">
                            {stop.name}
                          </h4>
                          <p className="text-[11px] text-slate-500">{stop.location}</p>
                        </div>
                      </div>
                      <Badge variant="default">
                        <CalendarDays className="h-3 w-3" />
                        {stop.nights} {stop.nights === 1 ? 'Night' : 'Nights'}
                      </Badge>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                      <div className="rounded-xl border border-[#ECE9E1] bg-[#FAFAF8] p-3">
                        <p className="font-semibold text-slate-600 flex items-center gap-1 mb-1">
                          <BedDouble className="h-3.5 w-3.5 text-[#0F5C5C]" />
                          Selected Stay
                        </p>
                        {skipped ? (
                          <p className="text-slate-500">Hotel selection skipped</p>
                        ) : hotel ? (
                          <div>
                            <p className="font-semibold text-slate-900">{hotel.name}</p>
                            <p className="text-slate-500 mt-0.5">
                              {hotel.category} •{' '}
                              {formatOnboardingCurrency(hotel.pricePerNight, currency)}/night
                            </p>
                          </div>
                        ) : (
                          <p className="text-slate-500">
                            Auto-estimated from {state.budgetTier} stay tier
                          </p>
                        )}
                      </div>

                      <div className="rounded-xl border border-[#ECE9E1] bg-[#FAFAF8] p-3">
                        <p className="font-semibold text-slate-600 flex items-center gap-1 mb-1">
                          <Utensils className="h-3.5 w-3.5 text-[#D97706]" />
                          Selected Restaurants
                        </p>
                        {restaurants.length > 0 ? (
                          <ul className="space-y-0.5 text-slate-700">
                            {restaurants.map((r) => (
                              <li key={r.id} className="truncate">
                                • <strong>{r.name}</strong> ({r.cuisine})
                              </li>
                            ))}
                          </ul>
                        ) : (
                          <p className="text-slate-500">
                            No specific restaurants picked — daily meal estimate used
                          </p>
                        )}
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs pt-1">
                      <div>
                        <p className="font-semibold text-slate-500 mb-1">Recommended Attractions</p>
                        <div className="flex flex-wrap gap-1">
                          {entry.popularAttractions.slice(0, 4).map((a) => (
                            <span
                              key={a}
                              className="rounded-md bg-teal-50/70 border border-teal-100 px-2 py-0.5 text-[11px] text-[#0F5C5C]"
                            >
                              {a}
                            </span>
                          ))}
                        </div>
                      </div>
                      <div>
                        <p className="font-semibold text-slate-500 mb-1">Popular Local Foods</p>
                        <div className="flex flex-wrap gap-1">
                          {entry.localFoods.slice(0, 4).map((f) => (
                            <span
                              key={f.name}
                              className="rounded-md bg-amber-50 border border-amber-200/70 px-2 py-0.5 text-[11px] text-amber-900"
                            >
                              {f.name}
                            </span>
                          ))}
                        </div>
                      </div>
                    </div>
                  </Card>
                </StaggerItem>
              );
            })}
          </StaggerContainer>
        </div>

        {/* Right: Suggested Budget Breakdown + AI Cost-Saving Suggestions */}
        <div className="lg:col-span-5 space-y-5">
          <Card className="space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-base font-bold text-slate-900 font-display flex items-center gap-2">
                <Wallet className="h-4 w-4 text-[#0F5C5C]" />
                Suggested Budget Breakdown
              </h3>
              <Badge variant={breakdown.isOverBudget ? 'danger' : 'success'}>
                {breakdown.isOverBudget ? (
                  <>
                    <AlertTriangle className="h-3 w-3" />
                    Over Budget
                  </>
                ) : (
                  <>
                    <CheckCircle2 className="h-3 w-3" />
                    Within Budget
                  </>
                )}
              </Badge>
            </div>

            {/* Budget vs Estimated Summary Box */}
            <div className="rounded-xl border border-[#ECE9E1] bg-[#FAFAF8] p-4 space-y-3">
              <div className="flex items-end justify-between gap-2">
                <div>
                  <p className="text-xs text-slate-500">Total Estimated Cost</p>
                  <p className="text-2xl font-bold text-slate-900 font-display">
                    <AnimatedCounter value={breakdown.totalEstimated} formatter={formatCurr} />
                  </p>
                </div>
                <div className="text-right">
                  <p className="text-xs text-slate-500">Your Overall Budget</p>
                  <p className="text-base font-semibold text-[#0F5C5C]">
                    {formatOnboardingCurrency(breakdown.userBudget, currency)}
                  </p>
                </div>
              </div>

              <ProgressBar
                value={Math.min(100, utilizationPct)}
                max={100}
                size="md"
                variant={
                  breakdown.isOverBudget
                    ? 'danger'
                    : utilizationPct > 85
                      ? 'warning'
                      : 'success'
                }
              />

              <div className="flex items-center justify-between text-xs">
                <span className="text-slate-500">{utilizationPct}% of planned budget</span>
                <span
                  className={`font-semibold ${
                    breakdown.isOverBudget ? 'text-rose-600' : 'text-emerald-700'
                  }`}
                >
                  {breakdown.isOverBudget
                    ? `Over by ${formatOnboardingCurrency(Math.abs(breakdown.remaining), currency)}`
                    : `Remaining: ${formatOnboardingCurrency(breakdown.remaining, currency)}`}
                </span>
              </div>
            </div>

            {/* Line-item Category Breakdown */}
            <div className="divide-y divide-[#F1EFE9] text-sm">
              {budgetRows.map((row) => (
                <div key={row.label} className="py-2.5 flex items-center justify-between gap-2">
                  <span className="text-slate-600">{row.label}</span>
                  <span className="font-semibold text-slate-900">
                    {formatOnboardingCurrency(row.amount, currency)}
                  </span>
                </div>
              ))}
              <div className="pt-3 flex items-center justify-between gap-2 font-bold text-slate-900">
                <span>Total Estimated</span>
                <span className="text-[#0F5C5C]">
                  {formatOnboardingCurrency(breakdown.totalEstimated, currency)}
                </span>
              </div>
            </div>
          </Card>

          {/* AI Cost-Saving Suggestions when Over Budget */}
          {breakdown.isOverBudget && breakdown.alternatives.length > 0 && (
            <Card className="border-amber-300 bg-amber-50/40 space-y-3">
              <div className="flex items-center gap-2">
                <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-amber-100 text-amber-700">
                  <Lightbulb className="h-4 w-4" />
                </div>
                <div>
                  <h4 className="text-sm font-bold text-amber-950 font-display">
                    AI Cost-Saving Suggestions
                  </h4>
                  <p className="text-xs text-amber-800/80">
                    Smart tweaks to bring your plan back within budget
                  </p>
                </div>
              </div>

              <div className="space-y-2.5">
                {breakdown.alternatives.map((alt) => (
                  <div
                    key={alt.title}
                    className="rounded-xl border border-amber-200 bg-white p-3 space-y-1"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <p className="text-xs font-bold text-slate-900">{alt.title}</p>
                      <Badge variant="success" className="shrink-0">
                        Save ~{formatOnboardingCurrency(alt.estimatedSavings, currency)}
                      </Badge>
                    </div>
                    <p className="text-xs text-slate-600 leading-relaxed">{alt.description}</p>
                  </div>
                ))}
              </div>
            </Card>
          )}
        </div>
      </div>

      {/* Footer Navigation */}
      <div className="pt-4 border-t border-[#E7E5E0] flex items-center justify-between gap-3">
        <Button variant="outline" onClick={onBack} leftIcon={<ArrowLeft className="h-4 w-4" />}>
          Back
        </Button>
        <Button onClick={onNext} rightIcon={<ArrowRight className="h-4 w-4" />}>
          Continue to Final Confirmation
        </Button>
      </div>
    </div>
  );
};
