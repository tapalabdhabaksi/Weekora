import React, { useMemo } from 'react';
import { motion } from 'framer-motion';
import {
  ArrowLeft,
  ArrowRight,
  BedDouble,
  CalendarDays,
  CheckCircle2,
  Compass,
  LayoutDashboard,
  Sparkles,
  Users,
  Utensils,
  Wallet,
} from 'lucide-react';
import type {
  UnplannedBudgetBreakdown,
  UnplannedTripState,
} from '../../services/unplannedData';
import {
  formatOnboardingCurrency,
  type OnboardingCurrency,
} from '../../services/onboardingData';
import { Badge, Button, Card } from '../ui';

export interface UnplannedStepFinishProps {
  state: UnplannedTripState;
  breakdown: UnplannedBudgetBreakdown;
  submitting?: boolean;
  onBack: () => void;
  onGoDashboard: () => void;
}

export const UnplannedStepFinish: React.FC<UnplannedStepFinishProps> = ({
  state,
  breakdown,
  submitting = false,
  onBack,
  onGoDashboard,
}) => {
  const currency = (state.currency as OnboardingCurrency) || 'INR';
  const totalTravelers = Math.max(1, state.adults + state.children);
  const totalNights = useMemo(
    () => state.stops.reduce((sum, s) => sum + Math.max(1, s.nights), 0),
    [state.stops]
  );
  const totalDays = state.stops.length > 0 ? totalNights + 1 : 0;

  const selectedStaysCount = useMemo(
    () =>
      state.stops.filter(
        (s) => !state.skippedHotels[s.id] && Boolean(state.selectedHotels[s.id])
      ).length,
    [state.stops, state.selectedHotels, state.skippedHotels]
  );

  const selectedRestaurantsCount = useMemo(
    () =>
      state.stops.reduce(
        (sum, s) => sum + (state.selectedRestaurants[s.id]?.length ?? 0),
        0
      ),
    [state.stops, state.selectedRestaurants]
  );

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <motion.div
        initial={{ opacity: 0, scale: 0.96 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.3 }}
      >
        <Card className="overflow-hidden p-0">
          {/* Celebratory Top Banner */}
          <div className="bg-gradient-to-br from-[#0F5C5C] via-[#0F6A6A] to-[#0B4646] px-6 py-8 text-center text-white">
            <div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-2xl bg-white/15 border border-white/25">
              <CheckCircle2 className="h-8 w-8 text-amber-300" />
            </div>
            <div className="inline-flex items-center gap-1.5 rounded-full bg-white/15 border border-white/20 px-3 py-1 text-xs font-semibold text-amber-200 uppercase tracking-wider mb-3">
              <Sparkles className="h-3.5 w-3.5" />
              STEP 12 • FINISH
            </div>
            <h2 className="text-2xl sm:text-3xl font-bold font-display">
              Your Discovery Trip Is Ready!
            </h2>
            <p className="mt-1.5 text-sm text-teal-100 max-w-lg mx-auto">
              Review your final trip snapshot below and launch straight into your Weekora
              dashboard to manage budgets, expenses, polls, and daily schedules.
            </p>
          </div>

          {/* Summary Body */}
          <div className="p-6 space-y-5">
            {/* Route Chain */}
            <div className="rounded-xl border border-[#ECE9E1] bg-[#FAFAF8] p-4">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 flex items-center gap-1.5 mb-2">
                <Compass className="h-3.5 w-3.5 text-[#0F5C5C]" />
                Planned Route Chain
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
                    <span className="rounded-lg bg-[#0F5C5C] px-3 py-1 text-xs font-semibold text-white">
                      {stop.name} ({stop.nights}N)
                    </span>
                    {idx < state.stops.length - 1 && (
                      <ArrowRight className="h-3.5 w-3.5 text-slate-400" />
                    )}
                  </React.Fragment>
                ))}
              </div>
            </div>

            {/* Key Stats Grid */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div className="rounded-xl border border-[#ECE9E1] bg-white p-3.5">
                <p className="text-[11px] font-medium text-slate-500 flex items-center gap-1">
                  <CalendarDays className="h-3.5 w-3.5 text-[#0F5C5C]" />
                  Duration
                </p>
                <p className="mt-1 text-sm font-bold text-slate-900">
                  {totalNights}N / {totalDays}D
                </p>
              </div>

              <div className="rounded-xl border border-[#ECE9E1] bg-white p-3.5">
                <p className="text-[11px] font-medium text-slate-500 flex items-center gap-1">
                  <Users className="h-3.5 w-3.5 text-[#D97706]" />
                  Travelers
                </p>
                <p className="mt-1 text-sm font-bold text-slate-900">
                  {totalTravelers} ({state.groupType})
                </p>
              </div>

              <div className="rounded-xl border border-[#ECE9E1] bg-white p-3.5">
                <p className="text-[11px] font-medium text-slate-500 flex items-center gap-1">
                  <BedDouble className="h-3.5 w-3.5 text-[#0F5C5C]" />
                  Stays Picked
                </p>
                <p className="mt-1 text-sm font-bold text-slate-900">
                  {selectedStaysCount} / {state.stops.length} stops
                </p>
              </div>

              <div className="rounded-xl border border-[#ECE9E1] bg-white p-3.5">
                <p className="text-[11px] font-medium text-slate-500 flex items-center gap-1">
                  <Utensils className="h-3.5 w-3.5 text-[#D97706]" />
                  Restaurants
                </p>
                <p className="mt-1 text-sm font-bold text-slate-900">
                  {selectedRestaurantsCount} saved
                </p>
              </div>
            </div>

            {/* Budget Status Bar */}
            <div className="rounded-xl border border-[#ECE9E1] bg-[#FAFAF8] px-4 py-3.5 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <Wallet className="h-5 w-5 text-[#0F5C5C]" />
                <div>
                  <p className="text-xs text-slate-500">
                    Estimated Cost vs Your Budget
                  </p>
                  <p className="text-sm font-bold text-slate-900">
                    {formatOnboardingCurrency(breakdown.totalEstimated, currency)}{' '}
                    <span className="font-normal text-slate-500">
                      / {formatOnboardingCurrency(breakdown.userBudget, currency)}
                    </span>
                  </p>
                </div>
              </div>
              <Badge variant={breakdown.isOverBudget ? 'danger' : 'success'}>
                {breakdown.isOverBudget ? 'Over Budget' : 'Within Budget'}
              </Badge>
            </div>

            {/* Actions */}
            <div className="pt-2 flex flex-col-reverse sm:flex-row items-center justify-between gap-3">
              <Button
                variant="outline"
                onClick={onBack}
                disabled={submitting}
                leftIcon={<ArrowLeft className="h-4 w-4" />}
                className="w-full sm:w-auto"
              >
                Back to Plan
              </Button>
              <Button
                size="lg"
                loading={submitting}
                onClick={onGoDashboard}
                leftIcon={<LayoutDashboard className="h-4 w-4" />}
                className="w-full sm:w-auto"
              >
                Go Dashboard
              </Button>
            </div>
          </div>
        </Card>
      </motion.div>
    </div>
  );
};
