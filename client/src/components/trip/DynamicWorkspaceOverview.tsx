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

  const itineraryStatus =
    !itinerary || itinerary.days.length === 0
      ? {
          label: 'Not Started',
          variant: 'default' as BadgeVariant,
          daysText: 'No days scheduled yet',
        }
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
      icon: <Calendar className="h-5 w-5 text-[var(--gw-accent)]" />,
    },
    {
      tab: 'budget',
      title: 'View Budget',
      description: 'Track category allocations and spending',
      icon: <Wallet className="h-5 w-5 text-amber-600" />,
    },
    {
      tab: 'collaboration',
      title: 'View Members',
      description: 'Manage travelers, contributions & voting',
      icon: <Users className="h-5 w-5 text-sky-600" />,
    },
    {
      tab: 'ai-assistant',
      title: 'Open AI Assistant',
      description: 'Explore tailored suggestions one by one',
      icon: <Sparkles className="h-5 w-5 text-emerald-600" />,
    },
  ] as const;

  return (
    <div className="space-y-6">
      {/* =================================================================== */}
      {/* 1. Trip Summary                                                     */}
      {/* =================================================================== */}
      <Card padding="lg" className="gw-panel space-y-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="space-y-1.5">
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
            <h2 className="text-xl sm:text-2xl font-bold text-[var(--gw-ink)] font-display">
              {trip.title}
            </h2>
            <p className="text-xs font-medium text-[var(--gw-muted)]">
              {formatShortDate(context.startDate)} – {formatShortDate(context.endDate)}
            </p>
          </div>
        </div>

        <StaggerContainer className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
          <StaggerItem>
            <div className="rounded-xl border border-[var(--gw-border)] bg-[var(--gw-input-bg)] p-4 space-y-1">
              <p className="text-xs font-medium text-[var(--gw-muted)] flex items-center gap-1.5">
                <MapPin className="h-3.5 w-3.5 text-[var(--gw-accent)] shrink-0" />
                Destination
              </p>
              <p className="text-sm font-bold text-[var(--gw-ink)]">
                {context.destinations.join(' → ')}
              </p>
            </div>
          </StaggerItem>

          <StaggerItem>
            <div className="rounded-xl border border-[var(--gw-border)] bg-[var(--gw-input-bg)] p-4 space-y-1">
              <p className="text-xs font-medium text-[var(--gw-muted)] flex items-center gap-1.5">
                <Navigation className="h-3.5 w-3.5 text-[var(--gw-accent)] shrink-0" />
                Starting Location
              </p>
              <p className="text-sm font-bold text-[var(--gw-ink)]">
                {context.startingLocation}
              </p>
            </div>
          </StaggerItem>

          <StaggerItem>
            <div className="rounded-xl border border-[var(--gw-border)] bg-[var(--gw-input-bg)] p-4 space-y-1">
              <p className="text-xs font-medium text-[var(--gw-muted)] flex items-center gap-1.5">
                <Calendar className="h-3.5 w-3.5 text-amber-600 shrink-0" />
                Duration
              </p>
              <p className="text-sm font-bold text-[var(--gw-ink)]">
                {context.durationDays}{' '}
                {context.durationDays === 1 ? 'Day' : 'Days'} /{' '}
                {context.durationNights}{' '}
                {context.durationNights === 1 ? 'Night' : 'Nights'}
              </p>
            </div>
          </StaggerItem>

          <StaggerItem>
            <div className="rounded-xl border border-[var(--gw-border)] bg-[var(--gw-input-bg)] p-4 space-y-1">
              <p className="text-xs font-medium text-[var(--gw-muted)] flex items-center gap-1.5">
                <Users className="h-3.5 w-3.5 text-[var(--gw-accent)] shrink-0" />
                Travelers
              </p>
              <p className="text-sm font-bold text-[var(--gw-ink)]">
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
        <Card padding="lg" className="gw-panel lg:col-span-7 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-base font-semibold text-[var(--gw-ink)] font-display flex items-center gap-2">
              <Wallet className="h-4 w-4 text-[var(--gw-accent)]" />
              Budget Summary
            </h3>
            <Badge variant={isOverBudget ? 'danger' : 'success'}>
              {isOverBudget ? 'Over Budget' : 'On Track'}
            </Badge>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="rounded-xl border border-[var(--gw-border)] bg-[var(--gw-input-bg)] p-3.5 space-y-0.5">
              <p className="text-xs font-medium text-[var(--gw-muted)]">
                Total Budget
              </p>
              <p className="text-lg font-bold text-[var(--gw-ink)] font-display">
                <AnimatedCounter
                  value={context.totalBudget}
                  formatter={(v) => formatCurrency(v, context.currency)}
                />
              </p>
            </div>

            <div className="rounded-xl border border-[var(--gw-border)] bg-[var(--gw-input-bg)] p-3.5 space-y-0.5">
              <p className="text-xs font-medium text-[var(--gw-muted)]">
                {recordedSpent > 0 ? 'Recorded Spent' : 'Estimated Cost'}
              </p>
              <p className="text-lg font-bold text-[var(--gw-ink)] font-display">
                <AnimatedCounter
                  value={effectiveUsed}
                  formatter={(v) => formatCurrency(v, context.currency)}
                />
              </p>
            </div>

            <div
              className={`rounded-xl border p-3.5 space-y-0.5 ${
                isOverBudget
                  ? 'border-rose-500/35 bg-rose-500/10'
                  : 'border-emerald-500/35 bg-emerald-500/10'
              }`}
            >
              <p className="text-xs font-medium text-[var(--gw-muted)]">
                {isOverBudget ? 'Over Budget By' : 'Remaining Budget'}
              </p>
              <p
                className={`text-lg font-bold font-display ${
                  isOverBudget ? 'text-rose-600' : 'text-emerald-600'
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
        <Card
          padding="lg"
          className="gw-panel lg:col-span-5 flex flex-col justify-between gap-4"
        >
          <h3 className="text-base font-semibold text-[var(--gw-ink)] font-display flex items-center gap-2">
            <ClipboardList className="h-4 w-4 text-[var(--gw-accent)]" />
            Trip Progress
          </h3>

          <div className="space-y-3 flex-1 flex flex-col justify-center">
            <div className="rounded-xl border border-[var(--gw-border)] bg-[var(--gw-input-bg)] p-4 flex items-center justify-between gap-3">
              <div className="space-y-0.5">
                <p className="text-xs font-medium text-[var(--gw-muted)]">
                  Planning Status
                </p>
                <p className="text-sm font-semibold text-[var(--gw-ink)]">
                  {planningStatusBadge.label}
                </p>
              </div>
              <Badge variant={planningStatusBadge.variant}>
                {planningStatusBadge.label}
              </Badge>
            </div>

            <div className="rounded-xl border border-[var(--gw-border)] bg-[var(--gw-input-bg)] p-4 flex items-center justify-between gap-3">
              <div className="space-y-0.5">
                <p className="text-xs font-medium text-[var(--gw-muted)]">
                  Itinerary Status
                </p>
                <p className="text-sm font-semibold text-[var(--gw-ink)]">
                  {itineraryStatus.label}
                </p>
                <p className="text-[11px] text-[var(--gw-subtle)]">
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
        <h3 className="text-sm font-semibold text-[var(--gw-ink)]">
          Quick Actions
        </h3>
        <StaggerContainer className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
          {quickActions.map((action) => (
            <StaggerItem key={action.tab}>
              <motion.button
                type="button"
                whileHover={prefersReduced ? undefined : { y: -3 }}
                whileTap={prefersReduced ? undefined : { scale: 0.98 }}
                transition={{ type: 'spring', stiffness: 400, damping: 28 }}
                onClick={() => onNavigateTab(action.tab)}
                className="gw-panel w-full h-full text-left rounded-2xl border border-[var(--gw-border)] p-4 hover:border-[var(--gw-accent)]/50 transition-colors cursor-pointer flex flex-col justify-between gap-3 group"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-[var(--gw-border)] bg-[var(--gw-input-bg)]">
                    {action.icon}
                  </div>
                  <ArrowRight className="h-4 w-4 text-[var(--gw-muted)] group-hover:text-[var(--gw-accent)] group-hover:translate-x-1 transition-all" />
                </div>
                <div>
                  <p className="text-sm font-semibold text-[var(--gw-ink)] group-hover:text-[var(--gw-accent)] transition-colors">
                    {action.title}
                  </p>
                  <p className="mt-0.5 text-xs text-[var(--gw-muted)]">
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
