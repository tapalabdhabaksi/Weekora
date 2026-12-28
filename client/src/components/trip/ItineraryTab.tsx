import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AnimatePresence,
  motion,
  Reorder,
  useReducedMotion,
} from 'framer-motion';
import {
  ArrowDown,
  ArrowRight,
  ArrowUp,
  CalendarPlus,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronsDownUp,
  ChevronsUpDown,
  Clock,
  Edit3,
  GripVertical,
  Lightbulb,
  MapPin,
  Plus,
  Receipt,
  Route,
  Sparkles,
  Trash2,
} from 'lucide-react';
import {
  BUDGET_CATEGORIES,
  BUDGET_CATEGORY_LABELS,
  type BudgetCategoryType,
  type Expense,
  type ItineraryActivity,
  type ItineraryDay,
  type Trip,
  type TripItinerary,
  type UserProfile,
} from '../../types';
import type { WorkspaceContext } from '../../services/workspaceAssistant';
import {
  AlertBanner,
  Badge,
  Button,
  Card,
  EmptyState,
  Input,
  Modal,
  ProgressBar,
  Select,
  Textarea,
  type BadgeVariant,
} from '../ui';
import { AnimatedCounter } from '../ui/motion';

export interface ItineraryTabProps {
  trip: Trip;
  currentUser: UserProfile;
  itinerary: TripItinerary | null;
  onSaveItinerary: (itinerary: TripItinerary) => Promise<void>;
  onConfirmItinerary: (itinerary: TripItinerary) => Promise<void>;
  onGoToAiPlanner: () => void;
  workspaceContext?: WorkspaceContext;
  expenses?: Expense[];
  onLogActivityExpense?: (
    activity: ItineraryActivity,
    dayNumber: number
  ) => Promise<void>;
  onGoToExpenses?: () => void;
}

const CATEGORY_BADGE_VARIANT: Record<BudgetCategoryType, BadgeVariant> = {
  transport: 'info',
  accommodation: 'accent',
  food: 'warning',
  activities: 'primary',
  other: 'default',
};

function formatCurrency(amount: number, currency: string): string {
  try {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: currency || 'INR',
      maximumFractionDigits: 0,
    }).format(amount);
  } catch {
    return `${currency || 'INR'} ${amount.toLocaleString()}`;
  }
}

function formatDateLabel(isoDate: string): string {
  const d = new Date(`${isoDate}T00:00:00`);
  if (Number.isNaN(d.getTime())) return isoDate;
  return d.toLocaleDateString('en-IN', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

function enumerateTripDates(startDate: string, endDate: string): string[] {
  const start = new Date(`${startDate}T00:00:00Z`);
  const end = new Date(`${endDate}T00:00:00Z`);
  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime()) || end < start) {
    const today = new Date();
    return [0, 1].map((offset) =>
      new Date(today.getTime() + offset * 86400000).toISOString().slice(0, 10)
    );
  }
  const dates: string[] = [];
  let cursor = new Date(start.getTime());
  while (cursor <= end && dates.length < 14) {
    dates.push(cursor.toISOString().slice(0, 10));
    cursor = new Date(cursor.getTime() + 86400000);
  }
  return dates;
}

function computeTotalCost(days: ItineraryDay[]): number {
  return days.reduce(
    (sum, day) =>
      sum + day.activities.reduce((daySum, act) => daySum + (act.estimatedCost || 0), 0),
    0
  );
}

function makeActivityId(dayNumber: number): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `d${dayNumber}-${crypto.randomUUID().slice(0, 8)}`;
  }
  return `d${dayNumber}-${Date.now()}-${Math.floor(Math.random() * 1000)}`;
}

function makeItineraryId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `itin-${Date.now()}-${Math.floor(Math.random() * 10000)}`;
}

interface ActivityEditorState {
  dayNumber: number;
  mode: 'add' | 'edit';
  activityId?: string;
  time: string;
  endTime: string;
  title: string;
  description: string;
  location: string;
  estimatedCost: string;
  category: BudgetCategoryType;
}

export const ItineraryTab: React.FC<ItineraryTabProps> = ({
  trip,
  currentUser,
  itinerary,
  onSaveItinerary,
  onConfirmItinerary,
  onGoToAiPlanner,
  workspaceContext,
  expenses = [],
  onLogActivityExpense,
  onGoToExpenses,
}) => {
  const prefersReduced = useReducedMotion();

  const [creatingBlank, setCreatingBlank] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [savingEdit, setSavingEdit] = useState(false);
  const [loggingActId, setLoggingActId] = useState<string | null>(null);
  const [syncingAll, setSyncingAll] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const [collapsedDays, setCollapsedDays] = useState<Record<number, boolean>>({});
  const [localDays, setLocalDays] = useState<ItineraryDay[]>(itinerary?.days ?? []);
  const pendingReorderDayRef = useRef<number | null>(null);
  const latestDaysRef = useRef<ItineraryDay[]>(itinerary?.days ?? []);

  const [editor, setEditor] = useState<ActivityEditorState | null>(null);
  const [editorError, setEditorError] = useState<string | null>(null);

  useEffect(() => {
    const next = itinerary?.days ?? [];
    setLocalDays(next);
    latestDaysRef.current = next;
  }, [itinerary]);

  useEffect(() => {
    setCollapsedDays({});
  }, [trip.id, itinerary?.id]);

  const toggleDayCollapse = (dayNumber: number) => {
    setCollapsedDays((prev) => ({
      ...prev,
      [dayNumber]: !prev[dayNumber],
    }));
  };

  const allCollapsed = useMemo(() => {
    if (localDays.length === 0) return false;
    return localDays.every((d) => Boolean(collapsedDays[d.dayNumber]));
  }, [localDays, collapsedDays]);

  const handleToggleAllDays = () => {
    if (allCollapsed) {
      setCollapsedDays({});
    } else {
      const next: Record<number, boolean> = {};
      for (const day of localDays) {
        next[day.dayNumber] = true;
      }
      setCollapsedDays(next);
    }
  };

  const handleCreateBlankPlan = async () => {
    setCreatingBlank(true);
    setErrorMsg(null);
    setSuccessMsg(null);
    try {
      const dates = enumerateTripDates(trip.startDate, trip.endDate);
      const blankDays: ItineraryDay[] = dates.map((date, idx) => ({
        dayNumber: idx + 1,
        date,
        theme:
          idx === 0
            ? `Day 1 — Arrival in ${trip.destination}`
            : idx === dates.length - 1
              ? `Day ${idx + 1} — Final Highlights & Return`
              : `Day ${idx + 1} — Exploring ${trip.destination}`,
        routeSummary: `${trip.startingPoint || 'Start'} → ${trip.destination}`,
        activities: [],
      }));

      const blankItinerary: TripItinerary = {
        id: makeItineraryId(),
        tripId: trip.id,
        status: 'draft',
        source: 'demo',
        preferences: {
          pace: 'balanced',
          interests: [],
        },
        days: blankDays,
        tips: [],
        estimatedTotalCost: 0,
        generatedAt: new Date().toISOString(),
      };

      await onSaveItinerary(blankItinerary);
      setSuccessMsg(
        'Blank day-by-day schedule created! Use "+ Add Activity" on each day to build your itinerary.'
      );
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Failed to create blank itinerary.'
      );
    } finally {
      setCreatingBlank(false);
    }
  };

  const handleConfirm = async () => {
    if (!itinerary) return;
    setConfirming(true);
    setErrorMsg(null);
    setSuccessMsg(null);
    try {
      const confirmed: TripItinerary = {
        ...itinerary,
        days: localDays,
        estimatedTotalCost: computeTotalCost(localDays),
        status: 'confirmed',
        confirmedAt: new Date().toISOString(),
      };
      await onConfirmItinerary(confirmed);
      setSuccessMsg(
        `Final itinerary confirmed by ${currentUser.fullName || currentUser.email}.`
      );
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Failed to confirm itinerary.'
      );
    } finally {
      setConfirming(false);
    }
  };

  const persistDays = async (nextDays: ItineraryDay[], feedback?: string) => {
    if (!itinerary) return;
    const updatedItinerary: TripItinerary = {
      ...itinerary,
      status: 'draft',
      confirmedAt: undefined,
      days: nextDays,
      estimatedTotalCost: computeTotalCost(nextDays),
    };
    await onSaveItinerary(updatedItinerary);
    if (feedback) setSuccessMsg(feedback);
  };

  const handleReorderLocal = (dayNumber: number, reordered: ItineraryActivity[]) => {
    pendingReorderDayRef.current = dayNumber;
    setLocalDays((prev) => {
      const next = prev.map((day) =>
        day.dayNumber === dayNumber ? { ...day, activities: reordered } : day
      );
      latestDaysRef.current = next;
      return next;
    });
  };

  const handleReorderCommit = async () => {
    if (pendingReorderDayRef.current === null || !itinerary) return;
    pendingReorderDayRef.current = null;
    try {
      await persistDays(latestDaysRef.current);
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Failed to save activity order.'
      );
    }
  };

  const handleMoveActivity = async (
    dayNumber: number,
    index: number,
    direction: 'up' | 'down'
  ) => {
    if (!itinerary) return;
    const targetIndex = direction === 'up' ? index - 1 : index + 1;
    const nextDays = localDays.map((day) => {
      if (day.dayNumber !== dayNumber) return day;
      if (targetIndex < 0 || targetIndex >= day.activities.length) return day;
      const copy = [...day.activities];
      const [moved] = copy.splice(index, 1);
      copy.splice(targetIndex, 0, moved);
      return { ...day, activities: copy };
    });

    setLocalDays(nextDays);
    latestDaysRef.current = nextDays;
    setErrorMsg(null);
    try {
      await persistDays(nextDays);
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Failed to reorder activity.'
      );
    }
  };

  const openAddActivity = (dayNumber: number) => {
    setEditorError(null);
    setEditor({
      dayNumber,
      mode: 'add',
      time: '09:00',
      endTime: '11:00',
      title: '',
      description: '',
      location: trip.destination,
      estimatedCost: '0',
      category: 'activities',
    });
  };

  const openEditActivity = (dayNumber: number, activity: ItineraryActivity) => {
    setEditorError(null);
    setEditor({
      dayNumber,
      mode: 'edit',
      activityId: activity.id,
      time: activity.time,
      endTime: activity.endTime ?? '',
      title: activity.title,
      description: activity.description,
      location: activity.location ?? '',
      estimatedCost: String(activity.estimatedCost ?? 0),
      category: activity.category,
    });
  };

  const handleSaveActivity = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!itinerary || !editor) return;

    const cleanTitle = editor.title.trim();
    if (!cleanTitle) {
      setEditorError('Activity title is required.');
      return;
    }

    const parsedCost = Number(editor.estimatedCost);
    if (!Number.isFinite(parsedCost) || parsedCost < 0) {
      setEditorError('Estimated cost must be a valid non-negative number.');
      return;
    }

    setSavingEdit(true);
    setEditorError(null);
    setErrorMsg(null);
    setSuccessMsg(null);

    try {
      const updatedDays = localDays.map((day) => {
        if (day.dayNumber !== editor.dayNumber) return day;

        const nextActivity: ItineraryActivity = {
          id: editor.activityId ?? makeActivityId(day.dayNumber),
          time: editor.time.trim() || '09:00',
          endTime: editor.endTime.trim() || undefined,
          title: cleanTitle,
          description:
            editor.description.trim() || 'Planned stop for your group.',
          location: editor.location.trim() || undefined,
          estimatedCost: Math.round(parsedCost),
          category: editor.category,
        };

        const activities =
          editor.mode === 'add'
            ? [...day.activities, nextActivity]
            : day.activities.map((a) =>
                a.id === editor.activityId ? nextActivity : a
              );

        return { ...day, activities };
      });

      setLocalDays(updatedDays);
      latestDaysRef.current = updatedDays;

      await persistDays(
        updatedDays,
        itinerary.status === 'confirmed'
          ? 'Activity updated. Status changed to Draft – Needs Review so you can re-confirm.'
          : 'Itinerary updated.'
      );
      setEditor(null);
    } catch (err) {
      setEditorError(
        err instanceof Error ? err.message : 'Failed to save activity.'
      );
    } finally {
      setSavingEdit(false);
    }
  };

  const handleDeleteActivity = async (dayNumber: number, activityId: string) => {
    if (!itinerary) return;
    setErrorMsg(null);
    setSuccessMsg(null);

    try {
      const updatedDays = localDays.map((day) => {
        if (day.dayNumber !== dayNumber) return day;
        return {
          ...day,
          activities: day.activities.filter((a) => a.id !== activityId),
        };
      });

      setLocalDays(updatedDays);
      latestDaysRef.current = updatedDays;
      await persistDays(updatedDays);
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Failed to delete activity.'
      );
    }
  };

  const budgetComparison = useMemo(() => {
    const est = itinerary ? computeTotalCost(localDays) : 0;
    const total = trip.totalBudget || 0;
    const diff = total - est;
    const pct = total > 0 ? Math.round((est / total) * 100) : 0;
    return {
      estimated: est,
      budget: total,
      diff,
      percent: pct,
      isOver: total > 0 && est > total,
    };
  }, [itinerary, localDays, trip.totalBudget]);

  const isActivityLoggedInExpenses = (title: string): boolean => {
    const needle = title.trim().toLowerCase();
    if (!needle) return false;
    return expenses.some((exp) =>
      exp.description.toLowerCase().includes(needle)
    );
  };

  const expenseSyncStats = useMemo(() => {
    const billable: Array<{ activity: ItineraryActivity; dayNumber: number }> = [];
    for (const day of localDays) {
      for (const act of day.activities) {
        if ((act.estimatedCost || 0) > 0) {
          billable.push({ activity: act, dayNumber: day.dayNumber });
        }
      }
    }
    const unlogged = billable.filter(
      ({ activity }) => !isActivityLoggedInExpenses(activity.title)
    );
    return {
      total: billable.length,
      logged: billable.length - unlogged.length,
      unlogged,
    };
  }, [localDays, expenses]);

  const handleLogSingleActivity = async (
    activity: ItineraryActivity,
    dayNumber: number
  ) => {
    if (!onLogActivityExpense) return;
    setLoggingActId(activity.id);
    setErrorMsg(null);
    try {
      await onLogActivityExpense(activity, dayNumber);
      setSuccessMsg(`Logged "${activity.title}" to Trip Expenses.`);
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Failed to log activity expense.'
      );
    } finally {
      setLoggingActId(null);
    }
  };

  const handleSyncAllToExpenses = async () => {
    if (!onLogActivityExpense || expenseSyncStats.unlogged.length === 0) return;
    setSyncingAll(true);
    setErrorMsg(null);
    try {
      for (const item of expenseSyncStats.unlogged) {
        await onLogActivityExpense(item.activity, item.dayNumber);
      }
      setSuccessMsg(
        `Synced ${expenseSyncStats.unlogged.length} itinerary cost ${
          expenseSyncStats.unlogged.length === 1 ? 'item' : 'items'
        } to Trip Expenses.`
      );
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Failed to sync itinerary expenses.'
      );
    } finally {
      setSyncingAll(false);
    }
  };

  return (
    <div className="space-y-6">
      {errorMsg && (
        <AlertBanner
          variant="danger"
          title="Itinerary action failed"
          onDismiss={() => setErrorMsg(null)}
        >
          {errorMsg}
        </AlertBanner>
      )}

      {successMsg && (
        <AlertBanner variant="success" onDismiss={() => setSuccessMsg(null)}>
          {successMsg}
        </AlertBanner>
      )}

      {workspaceContext && workspaceContext.journeyType !== 'standard' && (
        <div className="rounded-xl border border-teal-200/80 bg-teal-50/45 px-4 py-3 flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="flex flex-wrap items-center gap-2">
            <Badge
              variant={
                workspaceContext.journeyType === 'unplanned'
                  ? 'accent'
                  : 'primary'
              }
            >
              {workspaceContext.journeyType === 'unplanned'
                ? 'Synced from Unplanned Multi-Stop Journey'
                : 'Synced from Planned Onboarding'}
            </Badge>
            {workspaceContext.unplannedOnboarding &&
              workspaceContext.unplannedOnboarding.stops.length > 0 && (
                <span className="font-semibold text-slate-800 inline-flex items-center gap-1.5">
                  <Route className="h-3.5 w-3.5 text-[#0F5C5C]" />
                  {workspaceContext.unplannedOnboarding.stops
                    .map((s) => `${s.name} (${s.nights}N)`)
                    .join(' → ')}
                </span>
              )}
          </div>
          <span className="text-slate-600">
            {workspaceContext.durationDays} Days / {workspaceContext.durationNights} Nights
          </span>
        </div>
      )}

      {!itinerary ? (
        <EmptyState
          icon={<CalendarPlus className="h-6 w-6" />}
          title="No trip itinerary yet"
          description="Generate a smart schedule in the AI Trip Planner or start with a blank day-by-day plan and add activities manually."
          action={
            <div className="flex flex-wrap items-center justify-center gap-3">
              <Button
                onClick={onGoToAiPlanner}
                leftIcon={<Sparkles className="h-4 w-4" />}
              >
                Open AI Trip Planner
              </Button>
              <Button
                variant="outline"
                loading={creatingBlank}
                onClick={() => void handleCreateBlankPlan()}
                leftIcon={<CalendarPlus className="h-4 w-4" />}
              >
                Create Blank Day-by-Day Plan
              </Button>
            </div>
          }
        />
      ) : (
        <div className="space-y-5">
          {/* Celebratory Confirmed Banner */}
          <AnimatePresence>
            {itinerary.status === 'confirmed' && (
              <motion.div
                key="confirmed-banner"
                initial={prefersReduced ? { opacity: 1 } : { scale: 0.96, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                exit={prefersReduced ? { opacity: 0 } : { scale: 0.98, opacity: 0 }}
                transition={
                  prefersReduced
                    ? { duration: 0 }
                    : { type: 'spring', stiffness: 360, damping: 26 }
                }
                className="rounded-2xl border border-emerald-200 bg-gradient-to-r from-emerald-50 via-teal-50/70 to-emerald-50 px-5 py-4 flex flex-wrap items-center justify-between gap-3"
              >
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-600 text-white shadow-xs shrink-0">
                    <CheckCircle2 className="h-5 w-5" />
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-emerald-950 font-display">
                      Final Weekend Itinerary Confirmed!
                    </p>
                    <p className="text-xs text-emerald-800">
                      Locked in for {trip.destination} ({localDays.length}{' '}
                      {localDays.length === 1 ? 'day' : 'days'})
                      {itinerary.confirmedAt
                        ? ` • Confirmed on ${new Date(itinerary.confirmedAt).toLocaleString()}`
                        : ''}
                    </p>
                  </div>
                </div>
                <Badge variant="success" className="px-3 py-1">
                  Ready for Departure
                </Badge>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Header & Review Controls */}
          <Card padding="lg" className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="text-base font-semibold text-slate-900 font-display">
                    Day-Wise Trip Itinerary
                  </h2>
                  <Badge
                    variant={
                      itinerary.status === 'confirmed' ? 'success' : 'warning'
                    }
                  >
                    {itinerary.status === 'confirmed'
                      ? 'Confirmed Final Plan'
                      : 'Draft – Needs Review'}
                  </Badge>
                </div>
                <p className="text-xs text-slate-500">
                  Drag activities with the grip handle or use up/down arrows to arrange your schedule.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={onGoToAiPlanner}
                  leftIcon={<Sparkles className="h-3.5 w-3.5" />}
                >
                  AI Planner
                </Button>

                {localDays.length > 1 && (
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={handleToggleAllDays}
                    leftIcon={
                      allCollapsed ? (
                        <ChevronsUpDown className="h-3.5 w-3.5" />
                      ) : (
                        <ChevronsDownUp className="h-3.5 w-3.5" />
                      )
                    }
                  >
                    {allCollapsed ? 'Expand All' : 'Collapse All'}
                  </Button>
                )}

                <Button
                  variant={itinerary.status === 'confirmed' ? 'outline' : 'primary'}
                  disabled={itinerary.status === 'confirmed'}
                  loading={confirming}
                  onClick={() => void handleConfirm()}
                  leftIcon={<CheckCircle2 className="h-4 w-4" />}
                >
                  {itinerary.status === 'confirmed'
                    ? 'Itinerary Confirmed'
                    : 'Confirm Final Itinerary'}
                </Button>
              </div>
            </div>

            {/* Estimated Cost vs Trip Budget */}
            <div className="rounded-xl border border-[#E7E5E0] bg-[#FAFAF8] p-4 space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
                <span className="font-medium text-slate-700">
                  Estimated Itinerary Expenses vs. Trip Budget
                </span>
                <span className="font-semibold text-slate-900">
                  <AnimatedCounter
                    value={budgetComparison.estimated}
                    formatter={(val) =>
                      formatCurrency(Math.round(val), trip.currency)
                    }
                  />{' '}
                  <span className="font-normal text-slate-500">
                    / {formatCurrency(budgetComparison.budget, trip.currency)}
                  </span>
                </span>
              </div>

              <ProgressBar
                value={budgetComparison.estimated}
                max={budgetComparison.budget || 1}
                variant={
                  budgetComparison.isOver
                    ? 'danger'
                    : budgetComparison.percent >= 85
                      ? 'warning'
                      : 'success'
                }
                showValue
                label={
                  budgetComparison.isOver
                    ? `Over budget by ${formatCurrency(Math.abs(budgetComparison.diff), trip.currency)}`
                    : `Within budget (${formatCurrency(Math.max(0, budgetComparison.diff), trip.currency)} remaining)`
                }
              />

              {/* Itinerary <-> Expenses Sync Strip */}
              {(onLogActivityExpense || onGoToExpenses) &&
                expenseSyncStats.total > 0 && (
                  <div className="pt-2.5 mt-2 border-t border-[#E7E5E0] flex flex-wrap items-center justify-between gap-2.5 text-xs">
                    <div className="flex flex-wrap items-center gap-2">
                      <Receipt className="h-4 w-4 text-[#0F5C5C]" />
                      <span className="font-medium text-slate-700">
                        Expenses Sync:
                      </span>
                      <Badge
                        variant={
                          expenseSyncStats.unlogged.length === 0
                            ? 'success'
                            : 'info'
                        }
                      >
                        {expenseSyncStats.logged} of {expenseSyncStats.total}{' '}
                        cost items logged
                      </Badge>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      {onLogActivityExpense &&
                        expenseSyncStats.unlogged.length > 0 && (
                          <Button
                            variant="outline"
                            size="sm"
                            loading={syncingAll}
                            onClick={() => void handleSyncAllToExpenses()}
                            leftIcon={<Plus className="h-3.5 w-3.5" />}
                          >
                            Sync All to Expenses ({expenseSyncStats.unlogged.length})
                          </Button>
                        )}
                      {onGoToExpenses && (
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={onGoToExpenses}
                          rightIcon={<ArrowRight className="h-3.5 w-3.5" />}
                        >
                          View in Expenses
                        </Button>
                      )}
                    </div>
                  </div>
                )}
            </div>
          </Card>

          {/* Collapsible & Reorderable Day Cards */}
          <div className="space-y-4">
            {localDays.map((day) => {
              const daySubtotal = day.activities.reduce(
                (sum, act) => sum + (act.estimatedCost || 0),
                0
              );
              const isCollapsed = Boolean(collapsedDays[day.dayNumber]);

              return (
                <Card
                  key={`${day.dayNumber}-${day.date}`}
                  padding="none"
                  className="overflow-hidden"
                >
                  {/* Day Header */}
                  <div className="px-5 py-4 bg-[#FAFAF8] border-b border-[#E7E5E0] flex flex-wrap items-center justify-between gap-3">
                    <button
                      type="button"
                      onClick={() => toggleDayCollapse(day.dayNumber)}
                      className="flex-1 min-w-0 text-left space-y-1 cursor-pointer group focus:outline-none"
                      aria-expanded={!isCollapsed}
                    >
                      <div className="flex flex-wrap items-center gap-2">
                        <ChevronDown
                          className={`h-4 w-4 text-slate-500 transition-transform duration-200 ${
                            isCollapsed ? '-rotate-90' : 'rotate-0'
                          }`}
                        />
                        <Badge variant="primary">Day {day.dayNumber}</Badge>
                        <span className="text-xs font-medium text-slate-500">
                          {formatDateLabel(day.date)}
                        </span>
                        <span className="text-xs font-semibold text-slate-700">
                          • Est.{' '}
                          <AnimatedCounter
                            value={daySubtotal}
                            formatter={(val) =>
                              formatCurrency(Math.round(val), trip.currency)
                            }
                          />
                        </span>
                        <span className="text-xs text-slate-400">
                          ({day.activities.length}{' '}
                          {day.activities.length === 1 ? 'activity' : 'activities'})
                        </span>
                      </div>
                      <h4 className="text-base font-semibold text-slate-900 font-display group-hover:text-[#0F5C5C] transition-colors">
                        {day.theme}
                      </h4>
                      {day.routeSummary && (
                        <p className="text-xs text-slate-600 flex items-center gap-1.5">
                          <Route className="h-3.5 w-3.5 text-[#0F5C5C] shrink-0" />
                          <span>{day.routeSummary}</span>
                        </p>
                      )}
                    </button>

                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => openAddActivity(day.dayNumber)}
                      leftIcon={<Plus className="h-3.5 w-3.5" />}
                    >
                      Add Activity
                    </Button>
                  </div>

                  {/* Collapsible Activities Timeline */}
                  <AnimatePresence initial={false}>
                    {!isCollapsed && (
                      <motion.div
                        key={`day-body-${day.dayNumber}`}
                        initial={prefersReduced ? { opacity: 1 } : { height: 0, opacity: 0 }}
                        animate={{ height: 'auto', opacity: 1 }}
                        exit={prefersReduced ? { opacity: 0 } : { height: 0, opacity: 0 }}
                        transition={
                          prefersReduced
                            ? { duration: 0 }
                            : { duration: 0.24, ease: [0.22, 1, 0.36, 1] }
                        }
                        className="overflow-hidden"
                      >
                        <div className="p-5">
                          {day.activities.length === 0 ? (
                            <div className="rounded-xl border border-dashed border-[#D8D4CA] bg-[#FAFAF8] px-4 py-6 text-center text-sm text-slate-500">
                              No activities scheduled for Day {day.dayNumber}. Click{' '}
                              <button
                                type="button"
                                onClick={() => openAddActivity(day.dayNumber)}
                                className="font-medium text-[#0F5C5C] hover:underline cursor-pointer"
                              >
                                Add Activity
                              </button>{' '}
                              to add one.
                            </div>
                          ) : (
                            <Reorder.Group
                              axis="y"
                              values={day.activities}
                              onReorder={(reordered) =>
                                handleReorderLocal(day.dayNumber, reordered)
                              }
                              className="relative space-y-3 border-l-2 border-[#E7E5E0] ml-2.5 pl-5"
                            >
                              {day.activities.map((activity, actIdx) => (
                                <Reorder.Item
                                  key={activity.id}
                                  value={activity}
                                  onDragEnd={() => void handleReorderCommit()}
                                  className="relative list-none"
                                >
                                  <span className="absolute -left-[27px] top-4 h-3 w-3 rounded-full border-2 border-[#0F5C5C] bg-white" />

                                  <div className="rounded-xl border border-[#E7E5E0] bg-white p-3.5 hover:border-[#0D9488]/40 hover:shadow-xs transition-all">
                                    <div className="flex flex-wrap items-start justify-between gap-2">
                                      <div className="flex items-start gap-2.5 min-w-0 flex-1">
                                        <div
                                          className="mt-0.5 text-slate-400 hover:text-slate-600 cursor-grab active:cursor-grabbing shrink-0"
                                          title="Drag to reorder"
                                        >
                                          <GripVertical className="h-4 w-4" />
                                        </div>

                                        <div className="space-y-1 min-w-0 flex-1">
                                          <div className="flex flex-wrap items-center gap-2">
                                            <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#0F5C5C]">
                                              <Clock className="h-3.5 w-3.5" />
                                              {activity.time}
                                              {activity.endTime
                                                ? ` – ${activity.endTime}`
                                                : ''}
                                            </span>
                                            <Badge
                                              variant={
                                                CATEGORY_BADGE_VARIANT[activity.category] ??
                                                'default'
                                              }
                                            >
                                              {BUDGET_CATEGORY_LABELS[activity.category] ??
                                                activity.category}
                                            </Badge>
                                            <span className="text-xs font-semibold text-slate-700">
                                              {formatCurrency(
                                                activity.estimatedCost || 0,
                                                trip.currency
                                              )}
                                            </span>
                                            {(activity.estimatedCost || 0) > 0 &&
                                              (isActivityLoggedInExpenses(
                                                activity.title
                                              ) ? (
                                                <Badge
                                                  variant="success"
                                                  className="text-[11px]"
                                                >
                                                  <Check className="h-3 w-3" />
                                                  Logged in Expenses
                                                </Badge>
                                              ) : onLogActivityExpense ? (
                                                <button
                                                  type="button"
                                                  disabled={
                                                    loggingActId === activity.id
                                                  }
                                                  onClick={() =>
                                                    void handleLogSingleActivity(
                                                      activity,
                                                      day.dayNumber
                                                    )
                                                  }
                                                  className="inline-flex items-center gap-1 rounded-full border border-teal-200 bg-teal-50/70 px-2.5 py-0.5 text-[11px] font-semibold text-[#0F5C5C] hover:bg-[#0F5C5C] hover:text-white transition-colors cursor-pointer disabled:opacity-50"
                                                >
                                                  <Plus className="h-3 w-3" />
                                                  {loggingActId === activity.id
                                                    ? 'Logging...'
                                                    : 'Log to Expenses'}
                                                </button>
                                              ) : null)}
                                          </div>

                                          <h5 className="text-sm font-semibold text-slate-900">
                                            {activity.title}
                                          </h5>

                                          <p className="text-xs text-slate-600 leading-relaxed">
                                            {activity.description}
                                          </p>

                                          {activity.location && (
                                            <p className="text-xs text-slate-500 flex items-center gap-1 pt-0.5">
                                              <MapPin className="h-3 w-3 shrink-0" />
                                              <span>{activity.location}</span>
                                            </p>
                                          )}
                                        </div>
                                      </div>

                                      <div className="flex items-center gap-1 shrink-0">
                                        <button
                                          type="button"
                                          disabled={actIdx === 0}
                                          onClick={() =>
                                            void handleMoveActivity(
                                              day.dayNumber,
                                              actIdx,
                                              'up'
                                            )
                                          }
                                          aria-label={`Move ${activity.title} up`}
                                          title="Move up"
                                          className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900 disabled:opacity-30 disabled:cursor-not-allowed cursor-pointer"
                                        >
                                          <ArrowUp className="h-3.5 w-3.5" />
                                        </button>
                                        <button
                                          type="button"
                                          disabled={actIdx === day.activities.length - 1}
                                          onClick={() =>
                                            void handleMoveActivity(
                                              day.dayNumber,
                                              actIdx,
                                              'down'
                                            )
                                          }
                                          aria-label={`Move ${activity.title} down`}
                                          title="Move down"
                                          className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900 disabled:opacity-30 disabled:cursor-not-allowed cursor-pointer"
                                        >
                                          <ArrowDown className="h-3.5 w-3.5" />
                                        </button>
                                        <Button
                                          variant="ghost"
                                          size="sm"
                                          onClick={() =>
                                            openEditActivity(day.dayNumber, activity)
                                          }
                                          aria-label={`Edit ${activity.title}`}
                                          leftIcon={<Edit3 className="h-3.5 w-3.5" />}
                                        >
                                          Edit
                                        </Button>
                                        <Button
                                          variant="ghost"
                                          size="sm"
                                          onClick={() =>
                                            void handleDeleteActivity(
                                              day.dayNumber,
                                              activity.id
                                            )
                                          }
                                          aria-label={`Delete ${activity.title}`}
                                          className="text-rose-600 hover:bg-rose-50 hover:text-rose-700"
                                          leftIcon={<Trash2 className="h-3.5 w-3.5" />}
                                        >
                                          Remove
                                        </Button>
                                      </div>
                                    </div>
                                  </div>
                                </Reorder.Item>
                              ))}
                            </Reorder.Group>
                          )}
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </Card>
              );
            })}
          </div>

          {/* Travel Tips */}
          {itinerary.tips.length > 0 && (
            <Card padding="lg" className="space-y-3">
              <div className="flex items-center gap-2">
                <Lightbulb className="h-5 w-5 text-[#D97706]" />
                <h3 className="text-base font-semibold text-slate-900 font-display">
                  Practical Travel Tips
                </h3>
              </div>
              <ul className="space-y-2 text-sm text-slate-700">
                {itinerary.tips.map((tip, idx) => (
                  <li key={idx} className="flex items-start gap-2.5">
                    <span className="mt-1.5 h-1.5 w-1.5 rounded-full bg-[#0F5C5C] shrink-0" />
                    <span>{tip}</span>
                  </li>
                ))}
              </ul>
            </Card>
          )}
        </div>
      )}

      {/* =================================================================== */}
      {/* Add / Edit Activity Modal (with Start Time & End Time)              */}
      {/* =================================================================== */}
      <Modal
        open={Boolean(editor)}
        onClose={() => setEditor(null)}
        title={
          editor?.mode === 'edit'
            ? `Edit Activity (Day ${editor.dayNumber})`
            : `Add Activity to Day ${editor?.dayNumber ?? 1}`
        }
        description="Set start/end times, location, category, and estimated cost."
        size="md"
        footer={
          <>
            <Button variant="outline" onClick={() => setEditor(null)}>
              Cancel
            </Button>
            <Button
              type="submit"
              form="itinerary-activity-form"
              loading={savingEdit}
            >
              {editor?.mode === 'edit' ? 'Save Changes' : 'Add Activity'}
            </Button>
          </>
        }
      >
        {editor && (
          <form
            id="itinerary-activity-form"
            onSubmit={(e) => void handleSaveActivity(e)}
            className="space-y-4"
          >
            {editorError && (
              <AlertBanner variant="danger">{editorError}</AlertBanner>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <Input
                label="Start Time"
                type="time"
                value={editor.time}
                onChange={(e) =>
                  setEditor({ ...editor, time: e.target.value })
                }
                required
              />
              <Input
                label="End Time"
                type="time"
                value={editor.endTime}
                onChange={(e) =>
                  setEditor({ ...editor, endTime: e.target.value })
                }
              />
              <Select
                label="Category"
                value={editor.category}
                onChange={(e) =>
                  setEditor({
                    ...editor,
                    category: e.target.value as BudgetCategoryType,
                  })
                }
                options={BUDGET_CATEGORIES.map((cat) => ({
                  value: cat,
                  label: BUDGET_CATEGORY_LABELS[cat],
                }))}
              />
            </div>

            <Input
              label="Activity Title"
              value={editor.title}
              onChange={(e) =>
                setEditor({ ...editor, title: e.target.value })
              }
              placeholder="e.g., Tiger Hill Sunrise"
              required
            />

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <Input
                label="Location"
                value={editor.location}
                onChange={(e) =>
                  setEditor({ ...editor, location: e.target.value })
                }
                placeholder="e.g., Tiger Hill Observatory, Darjeeling"
              />
              <Input
                label={`Estimated Cost (${trip.currency || 'INR'})`}
                type="number"
                min={0}
                step={50}
                value={editor.estimatedCost}
                onChange={(e) =>
                  setEditor({ ...editor, estimatedCost: e.target.value })
                }
              />
            </div>

            <Textarea
              label="Description"
              value={editor.description}
              onChange={(e) =>
                setEditor({ ...editor, description: e.target.value })
              }
              rows={3}
              placeholder="Practical notes, booking details, or highlights..."
            />
          </form>
        )}
      </Modal>
    </div>
  );
};
