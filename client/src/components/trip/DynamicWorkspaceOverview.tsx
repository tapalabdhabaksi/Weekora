import React, { useMemo } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import {
  ArrowRight,
  Calendar,
  CheckCircle2,
  ClipboardList,
  MapPin,
  Navigation,
  Sparkles,
  Users,
  Wallet,
} from 'lucide-react';
import type {
  BudgetCategory,
  Expense,
  SavedHotel,
  SavedPlace,
  Trip,
  TripItinerary,
  TripMember,
} from '../../types';
import {
  buildContextualAiAssistant,
  resolveWorkspaceContext,
} from '../../services/workspaceAssistant';
import {
  Badge,
  Card,
  ProgressBar,
  type BadgeVariant,
} from '../ui';
import {
  AnimatedCounter,
  StaggerContainer,
  StaggerItem,
} from '../ui/motion';

export interface DynamicWorkspaceOverviewProps {
  trip: Trip;
  members: TripMember[];
  budgetCategories: BudgetCategory[];
  savedPlaces: SavedPlace[];
  savedHotels: SavedHotel[];
  itinerary: TripItinerary | null;
  expenses: Expense[];
  onNavigateTab: (tab: string) => void;
  onAddExpense?: (expense: Omit<Expense, 'id' | 'createdAt'>) => Promise<void>;
}

function formatCurrency(amount: number, currency: string): string {
  const safeCurrency = currency || 'INR';
  const locale = safeCurrency === 'INR' ? 'en-IN' : 'en-US';
  try {
    return new Intl.NumberFormat(locale, {
      style: 'currency',
      currency: safeCurrency,
      maximumFractionDigits: 0,
    }).format(Math.round(amount));
  } catch {
    return `${safeCurrency} ${Math.round(amount).toLocaleString()}`;
  }
}

function formatShortDate(isoDate: string): string {
  const d = new Date(`${isoDate}T00:00:00`);
  if (Number.isNaN(d.getTime())) return isoDate;
  return d.toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

export const DynamicWorkspaceOverview: React.FC<
  DynamicWorkspaceOverviewProps
> = ({
  trip,
  members,
  budgetCategories,
  savedPlaces,
  savedHotels,
  itinerary,
  expenses,
  onNavigateTab,
}) => {
  const prefersReduced = useReducedMotion();

  const context = useMemo(
    () =>
      resolveWorkspaceContext({
        trip,
        members,
        budgetCategories,
        savedPlaces,
        savedHotels,
        itinerary,
      }),
    [trip, members, budgetCategories, savedPlaces, savedHotels, itinerary]
  );

  const assistant = useMemo(
    () => buildContextualAiAssistant(context),
    [context]
  );

  const estimatedCost = useMemo(() => {
    if (itinerary && itinerary.estimatedTotalCost > 0) {
      return itinerary.estimatedTotalCost;
    }
    return assistant.budgetInsights.estimatedTotal;
  }, [itinerary, assistant.budgetInsights.estimatedTotal]);

  const recordedSpent = useMemo(
    () => expenses.reduce((sum, e) => sum + (e.amount || 0), 0),
    [expenses]
  );

  const effectiveUsed = recordedSpent > 0 ? recordedSpent : estimatedCost;
  const remainingBudget = context.totalBudget - effectiveUsed;
  const isOverBudget = context.totalBudget > 0 && effectiveUsed > context.totalBudget;

  const planningStatusBadge: { label: string; variant: BadgeVariant } =
    context.status === 'confirmed'
      ? { label: 'Confirmed', variant: 'success' }
      : context.status === 'completed'
        ? { label: 'Completed', variant: 'info' }
        : { label: 'Planning', variant: 'warning' };

  const itineraryStatus = !itinerary || itinerary.days.length === 0
    ? { label: 'Not Started', variant: 'default' as BadgeVariant, daysText: 'No days scheduled yet' }
    : itinerary.status === 'confirmed'
      ? {
          label: 'Confirmed Plan',
          variant: 'success' as BadgeVariant,
          daysText: `${itinerary.days.length} ${itinerary.days.length === 1 ? 'day' : 'days'} finalized`,
        }
      : {
          label: 'Draft Plan',
          variant: 'warning' as BadgeVariant,
          daysText: `${itinerary.days.length} ${itinerary.days.length === 1 ? 'day' : 'days'} ready for review`,
        };

  const quickActions = [
    {
      tab: 'itinerary',
      title: 'View Itinerary',
      description: 'Review or edit your day-by-day schedule',
      icon: <Calendar className="h-5 w-5 text-[#0F5C5C]" />,
      accent: 'bg-teal-50',
    },
    {
      tab: 'budget',
      title: 'View Budget',
      description: 'Track category allocations and spending',
      icon: <Wallet className="h-5 w-5 text-[#D97706]" />,
      accent: 'bg-amber-50',
    },
    {
      tab: 'collaboration',
      title: 'View Members',
      description: 'Manage travelers, contributions & voting',
      icon: <Users className="h-5 w-5 text-sky-700" />,
      accent: 'bg-sky-50',
    },
    {
      tab: 'ai-assistant',
      title: 'Open AI Assistant',
      description: 'Explore tailored suggestions one by one',
      icon: <Sparkles className="h-5 w-5 text-emerald-700" />,
      accent: 'bg-emerald-50',
    },
  ] as const;

  return (
    <div className="space-y-6">
      {/* =================================================================== */}
      {/* 1. Trip Summary                                                     */}
      {/* =================================================================== */}
      <Card
        padding="lg"
        className="bg-gradient-to-br from-white via-[#FAFAF8] to-teal-50/35 space-y-5"
      >
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <Badge
                variant={
                  context.journeyType === 'unplanned'
                    ? 'accent'
                    : context.journeyType === 'planned'
                      ? 'primary'
                      : 'default'
                }
              >
                {context.journeyType === 'unplanned'
                  ? 'Unplanned AI Discovery'
                  : context.journeyType === 'planned'
                    ? 'Planned Trip'
                    : 'Trip Workspace'}
              </Badge>
              {context.purpose && (
                <Badge variant="default">{context.purpose}</Badge>
              )}
            </div>
            <h2 className="text-xl sm:text-2xl font-bold text-slate-900 font-display">
              {trip.title}
            </h2>
            <p className="text-xs text-slate-500">
              {formatShortDate(context.startDate)} – {formatShortDate(context.endDate)}
            </p>
          </div>
        </div>

        <StaggerContainer className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
          <StaggerItem>
            <div className="rounded-xl border border-[#E7E5E0] bg-white p-4 space-y-1">
              <p className="text-xs font-medium text-slate-500 flex items-center gap-1.5">
                <MapPin className="h-3.5 w-3.5 text-[#0F5C5C]" />
                Destination
              </p>
              <p className="text-sm font-bold text-slate-900">
                {context.destinations.join(' → ')}
              </p>
            </div>
          </StaggerItem>

          <StaggerItem>
            <div className="rounded-xl border border-[#E7E5E0] bg-white p-4 space-y-1">
              <p className="text-xs font-medium text-slate-500 flex items-center gap-1.5">
                <Navigation className="h-3.5 w-3.5 text-[#0F5C5C]" />
                Starting Location
              </p>
              <p className="text-sm font-bold text-slate-900">
                {context.startingLocation}
              </p>
            </div>
          </StaggerItem>

          <StaggerItem>
            <div className="rounded-xl border border-[#E7E5E0] bg-white p-4 space-y-1">
              <p className="text-xs font-medium text-slate-500 flex items-center gap-1.5">
                <Calendar className="h-3.5 w-3.5 text-[#D97706]" />
                Duration
              </p>
              <p className="text-sm font-bold text-slate-900">
                {context.durationDays}{' '}
                {context.durationDays === 1 ? 'Day' : 'Days'} /{' '}
                {context.durationNights}{' '}
                {context.durationNights === 1 ? 'Night' : 'Nights'}
              </p>
            </div>
          </StaggerItem>

          <StaggerItem>
            <div className="rounded-xl border border-[#E7E5E0] bg-white p-4 space-y-1">
              <p className="text-xs font-medium text-slate-500 flex items-center gap-1.5">
                <Users className="h-3.5 w-3.5 text-[#0F5C5C]" />
                Travelers
              </p>
              <p className="text-sm font-bold text-slate-900">
                {context.travelersCount}{' '}
                {context.travelersCount === 1 ? 'Traveler' : 'Travelers'}
              </p>
            </div>
          </StaggerItem>
        </StaggerContainer>
      </Card>

      {/* =================================================================== */}
      {/* 2. Budget Summary & 3. Trip Progress                                */}
      {/* =================================================================== */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Budget Summary */}
        <Card padding="lg" className="lg:col-span-7 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-base font-semibold text-slate-900 font-display flex items-center gap-2">
              <Wallet className="h-4 w-4 text-[#0F5C5C]" />
              Budget Summary
            </h3>
            <Badge variant={isOverBudget ? 'danger' : 'success'}>
              {isOverBudget ? 'Over Budget' : 'On Track'}
            </Badge>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="rounded-xl border border-[#E7E5E0] bg-[#FAFAF8] p-3.5 space-y-0.5">
              <p className="text-xs text-slate-500">Total Budget</p>
              <p className="text-lg font-bold text-slate-900 font-display">
                <AnimatedCounter
                  value={context.totalBudget}
                  formatter={(v) => formatCurrency(v, context.currency)}
                />
              </p>
            </div>

            <div className="rounded-xl border border-[#E7E5E0] bg-[#FAFAF8] p-3.5 space-y-0.5">
              <p className="text-xs text-slate-500">
                {recordedSpent > 0 ? 'Recorded Spent' : 'Estimated Cost'}
              </p>
              <p className="text-lg font-bold text-slate-900 font-display">
                <AnimatedCounter
                  value={effectiveUsed}
                  formatter={(v) => formatCurrency(v, context.currency)}
                />
              </p>
            </div>

            <div
              className={`rounded-xl border p-3.5 space-y-0.5 ${
                isOverBudget
                  ? 'border-rose-200 bg-rose-50/50'
                  : 'border-emerald-200 bg-emerald-50/40'
              }`}
            >
              <p className="text-xs text-slate-600">
                {isOverBudget ? 'Over Budget By' : 'Remaining Budget'}
              </p>
              <p
                className={`text-lg font-bold font-display ${
                  isOverBudget ? 'text-rose-700' : 'text-emerald-700'
                }`}
              >
                <AnimatedCounter
                  value={Math.abs(remainingBudget)}
                  formatter={(v) => formatCurrency(v, context.currency)}
                />
              </p>
            </div>
          </div>

          <ProgressBar
            value={effectiveUsed}
            max={context.totalBudget || 1}
            variant={isOverBudget ? 'danger' : 'primary'}
            label={
              recordedSpent > 0
                ? 'Actual spending vs. total budget'
                : 'Estimated cost vs. total budget'
            }
            showValue
          />
        </Card>

        {/* Trip Progress */}
        <Card padding="lg" className="lg:col-span-5 flex flex-col justify-between gap-4">
          <h3 className="text-base font-semibold text-slate-900 font-display flex items-center gap-2">
            <ClipboardList className="h-4 w-4 text-[#0F5C5C]" />
            Trip Progress
          </h3>

          <div className="space-y-3 flex-1 flex flex-col justify-center">
            <div className="rounded-xl border border-[#E7E5E0] bg-[#FAFAF8] p-4 flex items-center justify-between gap-3">
              <div className="space-y-0.5">
                <p className="text-xs text-slate-500">Planning Status</p>
                <p className="text-sm font-semibold text-slate-900">
                  {planningStatusBadge.label}
                </p>
              </div>
              <Badge variant={planningStatusBadge.variant}>
                {planningStatusBadge.label}
              </Badge>
            </div>

            <div className="rounded-xl border border-[#E7E5E0] bg-[#FAFAF8] p-4 flex items-center justify-between gap-3">
              <div className="space-y-0.5">
                <p className="text-xs text-slate-500">Itinerary Status</p>
                <p className="text-sm font-semibold text-slate-900">
                  {itineraryStatus.label}
                </p>
                <p className="text-[11px] text-slate-500">
                  {itineraryStatus.daysText}
                </p>
              </div>
              <Badge variant={itineraryStatus.variant}>
                <CheckCircle2 className="h-3 w-3" />
                {itineraryStatus.label}
              </Badge>
            </div>
          </div>
        </Card>
      </div>

      {/* =================================================================== */}
      {/* 4. Quick Actions                                                    */}
      {/* =================================================================== */}
      <div className="space-y-3">
        <h3 className="text-sm font-semibold text-slate-700">Quick Actions</h3>
        <StaggerContainer className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
          {quickActions.map((action) => (
            <StaggerItem key={action.tab}>
              <motion.button
                type="button"
                whileTap={prefersReduced ? undefined : { scale: 0.98 }}
                onClick={() => onNavigateTab(action.tab)}
                className="w-full h-full text-left rounded-2xl border border-[#E7E5E0] bg-white p-4 hover:border-[#0D9488]/45 hover:shadow-[0_8px_24px_rgba(15,92,92,0.08)] hover:-translate-y-0.5 transition-all cursor-pointer flex flex-col justify-between gap-3 group"
              >
                <div className="flex items-center justify-between gap-2">
                  <div
                    className={`flex h-10 w-10 items-center justify-center rounded-xl ${action.accent}`}
                  >
                    {action.icon}
                  </div>
                  <ArrowRight className="h-4 w-4 text-slate-400 group-hover:text-[#0F5C5C] group-hover:translate-x-0.5 transition-all" />
                </div>
                <div>
                  <p className="text-sm font-semibold text-slate-900 group-hover:text-[#0F5C5C] transition-colors">
                    {action.title}
                  </p>
                  <p className="mt-0.5 text-xs text-slate-500">
                    {action.description}
                  </p>
                </div>
              </motion.button>
            </StaggerItem>
          ))}
        </StaggerContainer>
      </div>
    </div>
  );
};
