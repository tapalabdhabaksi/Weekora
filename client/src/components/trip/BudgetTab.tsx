import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Check,
  Coins,
  CreditCard,
  Edit3,
  Pencil,
  PieChart as PieChartIcon,
  Save,
  Sparkles,
  TrendingUp,
  Users,
  Wallet,
  X,
} from 'lucide-react';
import { motion } from 'framer-motion';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  BUDGET_CATEGORIES,
  BUDGET_CATEGORY_LABELS,
  type BudgetCategory,
  type BudgetCategoryType,
  type ContributionMode,
  type Expense,
  type Trip,
  type TripMember,
  type UserProfile,
} from '../../types';
import {
  calculateBudgetSummary,
  calculateContributionSummary,
  roundCurrency,
} from '../../lib/calculations';
import {
  AlertBanner,
  Badge,
  Button,
  Card,
  Input,
  Modal,
  ProgressBar,
  Select,
} from '../ui';
import { AnimatedCounter, StaggerContainer, StaggerItem } from '../ui/motion';
import type { WorkspaceContext } from '../../services/workspaceAssistant';

export interface BudgetTabProps {
  trip: Trip;
  currentUser: UserProfile;
  isOrganizer: boolean;
  budgetCategories: BudgetCategory[];
  members: TripMember[];
  expenses: Expense[];
  workspaceContext?: WorkspaceContext;
  onUpdateTotalBudget: (totalBudget: number) => Promise<void>;
  onSaveBudgetCategories: (
    categories: { category: BudgetCategoryType; allocatedAmount: number }[]
  ) => Promise<void>;
  onUpdateMemberContribution: (
    memberId: string,
    updates: Partial<
      Pick<
        TripMember,
        'contributionMode' | 'pledgedAmount' | 'paidAmount' | 'paymentMethod' | 'paymentNote'
      >
    >
  ) => Promise<void>;
}

const PIE_COLORS = ['#0F5C5C', '#D97706', '#0D9488', '#3B82F6', '#64748B'];

const PAYMENT_METHODS = ['UPI', 'Bank Transfer', 'Cash', 'Card'] as const;

function formatCurrency(amount: number, currency = 'INR'): string {
  const safe = Number.isFinite(amount) ? amount : 0;
  try {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency,
      maximumFractionDigits: 2,
      minimumFractionDigits: safe % 1 === 0 ? 0 : 2,
    }).format(safe);
  } catch {
    return `${currency} ${safe.toLocaleString('en-IN', {
      maximumFractionDigits: 2,
    })}`;
  }
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/);
  if (parts.length === 0) return '?';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export const BudgetTab: React.FC<BudgetTabProps> = ({
  trip,
  currentUser,
  isOrganizer,
  budgetCategories,
  members,
  expenses,
  workspaceContext,
  onUpdateTotalBudget,
  onSaveBudgetCategories,
  onUpdateMemberContribution,
}) => {
  const currency = trip.currency || 'INR';

  // Inline Total Budget editing
  const [editingBudget, setEditingBudget] = useState(false);
  const [budgetInput, setBudgetInput] = useState(String(trip.totalBudget));
  const [budgetError, setBudgetError] = useState<string | null>(null);
  const [savingBudget, setSavingBudget] = useState(false);

  // Category allocation draft state
  const [categoryInputs, setCategoryInputs] = useState<Record<BudgetCategoryType, string>>(() => {
    const initial: Record<BudgetCategoryType, string> = {
      transport: '0',
      accommodation: '0',
      food: '0',
      activities: '0',
      other: '0',
    };
    for (const item of budgetCategories) {
      initial[item.category] = String(item.allocatedAmount);
    }
    return initial;
  });
  const [categoryError, setCategoryError] = useState<string | null>(null);
  const [categorySuccess, setCategorySuccess] = useState<string | null>(null);
  const [savingCategories, setSavingCategories] = useState(false);

  // Member contribution modal state
  const [editingMember, setEditingMember] = useState<TripMember | null>(null);
  const [contribMode, setContribMode] = useState<ContributionMode>('equal');
  const [pledgedInput, setPledgedInput] = useState('0');
  const [paidInput, setPaidInput] = useState('0');
  const [paymentMethod, setPaymentMethod] = useState<string>('UPI');
  const [paymentNote, setPaymentNote] = useState('');
  const [contribError, setContribError] = useState<string | null>(null);
  const [savingContrib, setSavingContrib] = useState(false);
  const [togglingMemberId, setTogglingMemberId] = useState<string | null>(null);

  useEffect(() => {
    setBudgetInput(String(trip.totalBudget));
  }, [trip.totalBudget]);

  useEffect(() => {
    const next: Record<BudgetCategoryType, string> = {
      transport: '0',
      accommodation: '0',
      food: '0',
      activities: '0',
      other: '0',
    };
    for (const item of budgetCategories) {
      next[item.category] = String(item.allocatedAmount);
    }
    setCategoryInputs(next);
  }, [budgetCategories]);

  const budgetSummary = useMemo(
    () => calculateBudgetSummary(trip.totalBudget, budgetCategories, expenses),
    [trip.totalBudget, budgetCategories, expenses]
  );

  const contributionSummary = useMemo(
    () => calculateContributionSummary(members, trip.totalBudget),
    [members, trip.totalBudget]
  );

  const draftAllocatedTotal = useMemo(() => {
    return BUDGET_CATEGORIES.reduce((sum, cat) => {
      const val = Number(categoryInputs[cat]);
      return sum + (Number.isFinite(val) && val > 0 ? val : 0);
    }, 0);
  }, [categoryInputs]);

  const hasCategoryChanges = useMemo(() => {
    const existingMap = new Map<BudgetCategoryType, number>();
    for (const item of budgetCategories) {
      existingMap.set(item.category, item.allocatedAmount);
    }
    return BUDGET_CATEGORIES.some((cat) => {
      const existing = existingMap.get(cat) ?? 0;
      const draft = Number(categoryInputs[cat]);
      return !Number.isFinite(draft) || roundCurrency(draft) !== roundCurrency(existing);
    });
  }, [budgetCategories, categoryInputs]);

  const formatCurr = useCallback(
    (val: number) => formatCurrency(Math.round(val), currency),
    [currency]
  );

  const chartData = useMemo(
    () =>
      budgetSummary.byCategory.map((row) => {
        const draftVal = Number(categoryInputs[row.category]);
        const planned =
          Number.isFinite(draftVal) && draftVal >= 0 ? roundCurrency(draftVal) : row.allocated;
        return {
          name: BUDGET_CATEGORY_LABELS[row.category],
          Planned: planned,
          Actual: row.spent,
        };
      }),
    [budgetSummary.byCategory, categoryInputs]
  );

  const pieBreakdownData = useMemo(
    () =>
      chartData
        .filter((d) => d.Planned > 0)
        .map((d) => ({
          name: d.name,
          value: d.Planned,
        })),
    [chartData]
  );

  const handleAutoBalanceRemaining = () => {
    const remaining = roundCurrency(trip.totalBudget - draftAllocatedTotal);
    if (Math.abs(remaining) < 0.01) return;

    setCategoryError(null);
    setCategorySuccess(null);

    if (remaining > 0) {
      const count = BUDGET_CATEGORIES.length;
      const baseAdd = Math.floor((remaining * 100) / count) / 100;
      let leftoverCents = Math.round((remaining - baseAdd * count) * 100);

      setCategoryInputs((prev) => {
        const next = { ...prev };
        for (const cat of BUDGET_CATEGORIES) {
          const current = Number(prev[cat]);
          const safeCurrent = Number.isFinite(current) && current >= 0 ? current : 0;
          const extra = leftoverCents > 0 ? 0.01 : 0;
          if (leftoverCents > 0) leftoverCents -= 1;
          next[cat] = String(roundCurrency(safeCurrent + baseAdd + extra));
        }
        return next;
      });
    } else if (draftAllocatedTotal > 0) {
      const ratio = trip.totalBudget / draftAllocatedTotal;
      setCategoryInputs((prev) => {
        const next = { ...prev };
        let running = 0;
        BUDGET_CATEGORIES.forEach((cat, idx) => {
          if (idx === BUDGET_CATEGORIES.length - 1) {
            next[cat] = String(Math.max(0, roundCurrency(trip.totalBudget - running)));
          } else {
            const current = Number(prev[cat]);
            const safeCurrent = Number.isFinite(current) && current >= 0 ? current : 0;
            const scaled = roundCurrency(safeCurrent * ratio);
            running += scaled;
            next[cat] = String(scaled);
          }
        });
        return next;
      });
    }
  };

  const handleSaveTotalBudget = async () => {
    const parsed = Number(budgetInput);
    if (!Number.isFinite(parsed) || parsed <= 0) {
      setBudgetError('Total budget must be greater than 0.');
      return;
    }
    setBudgetError(null);
    setSavingBudget(true);
    try {
      await onUpdateTotalBudget(roundCurrency(parsed));
      setEditingBudget(false);
    } catch (err) {
      setBudgetError(err instanceof Error ? err.message : 'Failed to update total budget.');
    } finally {
      setSavingBudget(false);
    }
  };

  const handleSaveCategories = async () => {
    setCategoryError(null);
    setCategorySuccess(null);

    const payload: { category: BudgetCategoryType; allocatedAmount: number }[] = [];
    for (const cat of BUDGET_CATEGORIES) {
      const raw = categoryInputs[cat].trim();
      const parsed = raw === '' ? 0 : Number(raw);
      if (!Number.isFinite(parsed) || parsed < 0) {
        setCategoryError(`${BUDGET_CATEGORY_LABELS[cat]} allocation cannot be negative.`);
        return;
      }
      payload.push({ category: cat, allocatedAmount: roundCurrency(parsed) });
    }

    setSavingCategories(true);
    try {
      await onSaveBudgetCategories(payload);
      setCategorySuccess('Category allocations saved.');
      setTimeout(() => setCategorySuccess(null), 3000);
    } catch (err) {
      setCategoryError(
        err instanceof Error ? err.message : 'Failed to save category allocations.'
      );
    } finally {
      setSavingCategories(false);
    }
  };

  const openContributionModal = (member: TripMember) => {
    setEditingMember(member);
    setContribMode(member.contributionMode);
    setPledgedInput(
      String(
        member.contributionMode === 'equal'
          ? contributionSummary.equalTargetPerMember
          : member.pledgedAmount
      )
    );
    setPaidInput(String(member.paidAmount));
    setPaymentMethod(member.paymentMethod || 'UPI');
    setPaymentNote(member.paymentNote || '');
    setContribError(null);
  };

  const handleQuickToggleMode = async (member: TripMember, mode: ContributionMode) => {
    setTogglingMemberId(member.id);
    try {
      const pledgedAmount =
        mode === 'equal' ? contributionSummary.equalTargetPerMember : member.pledgedAmount;
      await onUpdateMemberContribution(member.id, {
        contributionMode: mode,
        pledgedAmount,
      });
    } finally {
      setTogglingMemberId(null);
    }
  };

  const handleSaveContribution = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingMember) return;

    const pledged =
      contribMode === 'equal'
        ? contributionSummary.equalTargetPerMember
        : Number(pledgedInput);
    const paid = Number(paidInput);

    if (!Number.isFinite(pledged) || pledged < 0) {
      setContribError('Pledged amount must be 0 or greater.');
      return;
    }
    if (!Number.isFinite(paid) || paid < 0) {
      setContribError('Paid amount must be 0 or greater.');
      return;
    }

    setContribError(null);
    setSavingContrib(true);
    try {
      await onUpdateMemberContribution(editingMember.id, {
        contributionMode: contribMode,
        pledgedAmount: roundCurrency(pledged),
        paidAmount: roundCurrency(paid),
        paymentMethod: paymentMethod || undefined,
        paymentNote: paymentNote.trim() || undefined,
      });
      setEditingMember(null);
    } catch (err) {
      setContribError(
        err instanceof Error ? err.message : 'Failed to update member contribution.'
      );
    } finally {
      setSavingContrib(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Onboarding Budget Context Card */}
      {workspaceContext && workspaceContext.journeyType !== 'standard' && (
        <Card className="border-[#0F5C5C]/25 bg-gradient-to-r from-teal-50/50 via-white to-amber-50/40">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
            <div className="flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-[#0F5C5C]" />
              <h3 className="text-sm font-bold text-slate-900 font-display">
                Onboarding Budget Context
              </h3>
              <Badge variant={workspaceContext.journeyType === 'unplanned' ? 'accent' : 'primary'}>
                {workspaceContext.journeyType === 'unplanned'
                  ? 'Unplanned AI Discovery'
                  : 'Planned Trip Onboarding'}
              </Badge>
            </div>
            <span className="text-xs font-semibold text-[#0F5C5C]">
              Per Person: {formatCurrency(workspaceContext.budgetPerPerson, currency)}
            </span>
          </div>

          {workspaceContext.journeyType === 'planned' && workspaceContext.plannedOnboarding && (
            <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2">
              {[
                { label: 'Transportation', value: workspaceContext.plannedOnboarding.budgetCategories.transportation },
                { label: 'Hotel', value: workspaceContext.plannedOnboarding.budgetCategories.hotel },
                { label: 'Food & Dining', value: workspaceContext.plannedOnboarding.budgetCategories.food },
                { label: 'Activities', value: workspaceContext.plannedOnboarding.budgetCategories.activities },
                { label: 'Local Transport', value: workspaceContext.plannedOnboarding.budgetCategories.localTransport },
                { label: 'Shopping', value: workspaceContext.plannedOnboarding.budgetCategories.shopping },
                { label: 'Other', value: workspaceContext.plannedOnboarding.budgetCategories.other },
              ].map((item) => (
                <div
                  key={item.label}
                  className="rounded-xl border border-[#E7E5E0] bg-white px-2.5 py-2"
                >
                  <p className="text-[10px] font-medium text-slate-500 truncate">{item.label}</p>
                  <p className="text-xs font-bold text-slate-900 mt-0.5">
                    {formatCurrency(item.value, currency)}
                  </p>
                </div>
              ))}
            </div>
          )}

          {workspaceContext.journeyType === 'unplanned' && workspaceContext.unplannedOnboarding && (
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 items-center">
              <div className="rounded-xl border border-[#E7E5E0] bg-white px-3 py-2">
                <p className="text-[10px] font-medium text-slate-500">Overall Budget</p>
                <p className="text-sm font-bold text-slate-900 mt-0.5">
                  {formatCurrency(workspaceContext.totalBudget, currency)}
                </p>
              </div>
              <div className="rounded-xl border border-[#E7E5E0] bg-white px-3 py-2">
                <p className="text-[10px] font-medium text-slate-500">Budget Tier</p>
                <p className="text-sm font-bold text-[#0F5C5C] capitalize mt-0.5">
                  {workspaceContext.unplannedOnboarding.budgetTier}
                </p>
              </div>
              <div className="rounded-xl border border-[#E7E5E0] bg-white px-3 py-2">
                <p className="text-[10px] font-medium text-slate-500">Estimated AI Cost</p>
                <p className="text-sm font-bold text-slate-900 mt-0.5">
                  {formatCurrency(
                    workspaceContext.unplannedOnboarding.budgetBreakdown.totalEstimated,
                    currency
                  )}
                </p>
              </div>
              <div className="rounded-xl border border-[#E7E5E0] bg-white px-3 py-2">
                <p className="text-[10px] font-medium text-slate-500">Remaining Estimate</p>
                <p
                  className={`text-sm font-bold mt-0.5 ${
                    workspaceContext.unplannedOnboarding.budgetBreakdown.isOverBudget
                      ? 'text-rose-600'
                      : 'text-emerald-700'
                  }`}
                >
                  {workspaceContext.unplannedOnboarding.budgetBreakdown.remaining < 0 ? '-' : ''}
                  {formatCurrency(
                    Math.abs(workspaceContext.unplannedOnboarding.budgetBreakdown.remaining),
                    currency
                  )}
                </p>
              </div>
              <div className="flex sm:justify-end">
                <Badge
                  variant={
                    workspaceContext.unplannedOnboarding.budgetBreakdown.isOverBudget
                      ? 'danger'
                      : 'success'
                  }
                >
                  {workspaceContext.unplannedOnboarding.budgetBreakdown.isOverBudget
                    ? 'Over Budget'
                    : 'Within Budget'}
                </Badge>
              </div>
            </div>
          )}
        </Card>
      )}

      {/* Top KPI Cards */}
      <StaggerContainer className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Total Budget */}
        <StaggerItem>
          <Card interactive className="relative h-full">
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-center gap-2 text-xs font-medium uppercase tracking-wider text-slate-500">
                <Wallet className="h-4 w-4 text-[#0F5C5C]" />
                Total Budget
              </div>
              {isOrganizer && !editingBudget && (
                <button
                  type="button"
                  onClick={() => {
                    setBudgetInput(String(trip.totalBudget));
                    setBudgetError(null);
                    setEditingBudget(true);
                  }}
                  className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-[#0F5C5C] cursor-pointer"
                  title="Edit total budget"
                >
                  <Pencil className="h-3.5 w-3.5" />
                </button>
              )}
            </div>

            {editingBudget ? (
              <div className="mt-2 space-y-2">
                <div className="flex items-center gap-1.5">
                  <input
                    type="number"
                    min={1}
                    step="any"
                    value={budgetInput}
                    onChange={(e) => setBudgetInput(e.target.value)}
                    className="w-full h-9 rounded-lg border border-[#0D9488] bg-white px-2.5 text-sm font-semibold text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#0D9488]/25"
                    autoFocus
                  />
                  <Button
                    size="sm"
                    onClick={handleSaveTotalBudget}
                    loading={savingBudget}
                    aria-label="Save total budget"
                  >
                    <Check className="h-3.5 w-3.5" />
                  </Button>
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => {
                      setEditingBudget(false);
                      setBudgetError(null);
                    }}
                    aria-label="Cancel editing budget"
                  >
                    <X className="h-3.5 w-3.5" />
                  </Button>
                </div>
                {budgetError && <p className="text-xs text-rose-600">{budgetError}</p>}
              </div>
            ) : (
              <>
                <p className="mt-2 text-2xl font-bold text-slate-900 font-display">
                  <AnimatedCounter value={budgetSummary.totalBudget} formatter={formatCurr} />
                </p>
                <p className="mt-1 text-xs text-slate-500">
                  Allocated:{' '}
                  <AnimatedCounter value={draftAllocatedTotal} formatter={formatCurr} /> •{' '}
                  <span
                    className={
                      trip.totalBudget - draftAllocatedTotal < 0
                        ? 'text-rose-600 font-medium'
                        : 'text-slate-600'
                    }
                  >
                    {trip.totalBudget - draftAllocatedTotal < 0 ? 'Over by ' : 'Unallocated: '}
                    {formatCurrency(Math.abs(trip.totalBudget - draftAllocatedTotal), currency)}
                  </span>
                </p>
              </>
            )}
          </Card>
        </StaggerItem>

        {/* Actual Spent */}
        <StaggerItem>
          <Card interactive className="h-full">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-xs font-medium uppercase tracking-wider text-slate-500">
                <TrendingUp className="h-4 w-4 text-[#D97706]" />
                Actual Spent
              </div>
              <Badge variant={budgetSummary.isOverBudget ? 'danger' : 'primary'}>
                {Math.round(budgetSummary.percentUsed)}%
              </Badge>
            </div>
            <p className="mt-2 text-2xl font-bold text-slate-900 font-display">
              <AnimatedCounter value={budgetSummary.spentTotal} formatter={formatCurr} />
            </p>
            <div className="mt-2.5">
              <ProgressBar
                value={budgetSummary.percentUsed}
                max={100}
                size="sm"
                variant={
                  budgetSummary.isOverBudget
                    ? 'danger'
                    : budgetSummary.percentUsed > 80
                      ? 'warning'
                      : 'primary'
                }
              />
            </div>
          </Card>
        </StaggerItem>

        {/* Remaining Budget */}
        <StaggerItem>
          <Card interactive className="h-full">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-xs font-medium uppercase tracking-wider text-slate-500">
                <Coins className="h-4 w-4 text-emerald-600" />
                Remaining Budget
              </div>
              {budgetSummary.isOverBudget && <Badge variant="danger">Over Budget</Badge>}
            </div>
            <p
              className={`mt-2 text-2xl font-bold font-display ${
                budgetSummary.remaining < 0 ? 'text-rose-600' : 'text-emerald-700'
              }`}
            >
              {budgetSummary.remaining < 0 ? '-' : ''}
              <AnimatedCounter
                value={Math.abs(budgetSummary.remaining)}
                formatter={formatCurr}
              />
            </p>
            <p className="mt-1 text-xs text-slate-500">
              {budgetSummary.remaining < 0
                ? 'Exceeded planned trip budget'
                : 'Available within total budget'}
            </p>
          </Card>
        </StaggerItem>

        {/* Contributions Collected */}
        <StaggerItem>
          <Card interactive className="h-full">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-xs font-medium uppercase tracking-wider text-slate-500">
                <Users className="h-4 w-4 text-[#0F5C5C]" />
                Contributions Paid
              </div>
              <Badge variant="success">{Math.round(contributionSummary.collectionPercent)}%</Badge>
            </div>
            <p className="mt-2 text-2xl font-bold text-slate-900 font-display">
              <AnimatedCounter value={contributionSummary.totalPaid} formatter={formatCurr} />
            </p>
            <p className="mt-1 text-xs text-slate-500">
              of {formatCurrency(contributionSummary.totalPledged, currency)} pledged •{' '}
              {formatCurrency(contributionSummary.remainingToCollect, currency)} left
            </p>
          </Card>
        </StaggerItem>
      </StaggerContainer>

      {/* Budget Exceeded Warnings */}
      {(budgetSummary.isOverBudget || draftAllocatedTotal > trip.totalBudget) && (
        <AlertBanner
          variant="danger"
          title="Budget Exceeded Warning"
        >
          {budgetSummary.isOverBudget && (
            <p>
              Actual recorded expenses ({formatCurrency(budgetSummary.spentTotal, currency)}) exceed
              the total trip budget ({formatCurrency(budgetSummary.totalBudget, currency)}) by{' '}
              <strong>{formatCurrency(Math.abs(budgetSummary.remaining), currency)}</strong>.
            </p>
          )}
          {draftAllocatedTotal > trip.totalBudget && (
            <p>
              Category allocations sum to {formatCurrency(draftAllocatedTotal, currency)}, which is{' '}
              <strong>{formatCurrency(draftAllocatedTotal - trip.totalBudget, currency)}</strong>{' '}
              above your total trip budget.
            </p>
          )}
        </AlertBanner>
      )}

      {/* Concise Expense Tracking Strip by Category */}
      <Card padding="sm" className="bg-[#FAFAF8]">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-2.5">
          <span className="text-xs font-semibold uppercase tracking-wider text-slate-600">
            Expense Tracking by Category
          </span>
          <span className="text-xs text-slate-500">
            {expenses.length} recorded {expenses.length === 1 ? 'expense' : 'expenses'} • Total{' '}
            <strong className="text-slate-900">
              {formatCurrency(budgetSummary.spentTotal, currency)}
            </strong>
          </span>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
          {budgetSummary.byCategory.map((row) => (
            <div
              key={row.category}
              className="rounded-xl border border-[#E7E5E0] bg-white px-3 py-2"
            >
              <p className="text-[11px] font-medium text-slate-500">
                {BUDGET_CATEGORY_LABELS[row.category]}
              </p>
              <p
                className={`mt-0.5 text-sm font-bold ${
                  row.isOverBudget ? 'text-rose-600' : 'text-slate-900'
                }`}
              >
                {formatCurrency(row.spent, currency)}
              </p>
              <p className="text-[10px] text-slate-400">
                of {formatCurrency(row.allocated, currency)}
              </p>
            </div>
          ))}
        </div>
      </Card>

      {/* Category Allocations & Planned vs Actual Chart */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Category Allocations Panel */}
        <Card className="lg:col-span-7 flex flex-col justify-between">
          <div>
            <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
              <div>
                <h3 className="text-base font-semibold text-slate-900 font-display">
                  Category-Wise Budget Allocation
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Allocate your trip budget across categories and track actual spending.
                </p>
              </div>
              {isOrganizer && (
                <div className="flex items-center gap-2 flex-wrap">
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={handleAutoBalanceRemaining}
                    disabled={Math.abs(trip.totalBudget - draftAllocatedTotal) < 0.01}
                    leftIcon={<Sparkles className="h-3.5 w-3.5 text-[#D97706]" />}
                  >
                    Auto-Balance Remaining
                  </Button>
                  <Button
                    size="sm"
                    onClick={handleSaveCategories}
                    loading={savingCategories}
                    disabled={!hasCategoryChanges}
                    leftIcon={<Save className="h-3.5 w-3.5" />}
                  >
                    Save Allocations
                  </Button>
                </div>
              )}
            </div>

            {categoryError && (
              <div className="mb-4">
                <AlertBanner variant="danger">{categoryError}</AlertBanner>
              </div>
            )}
            {categorySuccess && (
              <div className="mb-4">
                <AlertBanner variant="success">{categorySuccess}</AlertBanner>
              </div>
            )}

            <div className="space-y-4">
              {budgetSummary.byCategory.map((item) => {
                const draftVal = Number(categoryInputs[item.category]);
                const effectiveAllocated =
                  Number.isFinite(draftVal) && draftVal >= 0 ? draftVal : item.allocated;
                const effectivePercent =
                  effectiveAllocated > 0
                    ? Math.min(100, (item.spent / effectiveAllocated) * 100)
                    : item.spent > 0
                      ? 100
                      : 0;
                const over = item.spent > effectiveAllocated;

                return (
                  <div
                    key={item.category}
                    className="rounded-xl border border-[#ECE9E1] bg-[#FAFAF8] p-3.5"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-semibold text-slate-800">
                          {BUDGET_CATEGORY_LABELS[item.category]}
                        </span>
                        {over && (
                          <Badge variant="danger">
                            <AlertTriangle className="h-3 w-3" />
                            Over
                          </Badge>
                        )}
                      </div>

                      <div className="flex items-center gap-2">
                        {isOrganizer ? (
                          <div className="flex items-center gap-1.5">
                            <span className="text-xs text-slate-500">{currency}</span>
                            <input
                              type="number"
                              min={0}
                              step="any"
                              aria-label={`${BUDGET_CATEGORY_LABELS[item.category]} allocation`}
                              value={categoryInputs[item.category]}
                              onChange={(e) => {
                                setCategoryError(null);
                                setCategoryInputs((prev) => ({
                                  ...prev,
                                  [item.category]: e.target.value,
                                }));
                              }}
                              className="w-28 h-8 rounded-lg border border-[#E2DFD7] bg-white px-2.5 text-right text-sm font-medium text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#0D9488]/25 focus:border-[#0D9488]"
                            />
                          </div>
                        ) : (
                          <span className="text-sm font-semibold text-slate-900">
                            {formatCurrency(item.allocated, currency)}
                          </span>
                        )}
                      </div>
                    </div>

                    {isOrganizer && (
                      <div className="mt-2.5 flex items-center gap-3">
                        <input
                          type="range"
                          min={0}
                          max={Math.max(trip.totalBudget, effectiveAllocated, 1000)}
                          step={trip.totalBudget >= 10000 ? 250 : 50}
                          aria-label={`${BUDGET_CATEGORY_LABELS[item.category]} allocation slider`}
                          value={effectiveAllocated}
                          onChange={(e) => {
                            setCategoryError(null);
                            setCategoryInputs((prev) => ({
                              ...prev,
                              [item.category]: e.target.value,
                            }));
                          }}
                          className="w-full h-1.5 rounded-lg appearance-none bg-[#E7E5E0] accent-[#0F5C5C] cursor-pointer"
                        />
                        <span className="text-[11px] font-medium text-slate-500 w-10 text-right shrink-0">
                          {trip.totalBudget > 0
                            ? `${Math.round((effectiveAllocated / trip.totalBudget) * 100)}%`
                            : '0%'}
                        </span>
                      </div>
                    )}

                    <div className="mt-2.5">
                      <ProgressBar
                        value={effectivePercent}
                        max={100}
                        size="sm"
                        variant={over ? 'danger' : effectivePercent > 80 ? 'warning' : 'primary'}
                      />
                      <div className="mt-1.5 flex items-center justify-between text-xs text-slate-500">
                        <span>Spent: {formatCurrency(item.spent, currency)}</span>
                        <span className={over ? 'text-rose-600 font-medium' : 'text-slate-600'}>
                          {over
                            ? `Over by ${formatCurrency(item.spent - effectiveAllocated, currency)}`
                            : `${formatCurrency(effectiveAllocated - item.spent, currency)} remaining`}
                        </span>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="mt-4 pt-3 border-t border-[#ECE9E1] flex items-center justify-between text-xs text-slate-600">
            <span>Total Allocated: {formatCurrency(draftAllocatedTotal, currency)}</span>
            <span
              className={
                draftAllocatedTotal > trip.totalBudget
                  ? 'text-rose-600 font-semibold'
                  : 'text-emerald-700 font-medium'
              }
            >
              {draftAllocatedTotal > trip.totalBudget
                ? `Exceeds budget by ${formatCurrency(draftAllocatedTotal - trip.totalBudget, currency)}`
                : `Unallocated: ${formatCurrency(trip.totalBudget - draftAllocatedTotal, currency)}`}
            </span>
          </div>
        </Card>

        {/* Visual Charts Column: Donut Breakdown + Estimated vs Actual BarChart */}
        <div className="lg:col-span-5 space-y-6 flex flex-col">
          <Card className="flex flex-col">
            <div className="mb-3">
              <h3 className="text-base font-semibold text-slate-900 font-display flex items-center gap-2">
                <PieChartIcon className="h-4 w-4 text-[#0F5C5C]" />
                Budget Breakdown
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Allocation share across Transportation, Hotel, Food, Activities & Emergency
              </p>
            </div>
            {pieBreakdownData.length === 0 ? (
              <div className="h-[220px] flex items-center justify-center rounded-xl border border-dashed border-[#D8D4CA] bg-[#FAFAF8] text-xs text-slate-500">
                Allocate category budgets to view breakdown chart.
              </div>
            ) : (
              <div className="h-[220px] w-full">
                <ResponsiveContainer width="100%" height={220}>
                  <PieChart>
                    <Pie
                      data={pieBreakdownData}
                      dataKey="value"
                      nameKey="name"
                      cx="50%"
                      cy="46%"
                      innerRadius={44}
                      outerRadius={74}
                      paddingAngle={3}
                    >
                      {pieBreakdownData.map((entry, idx) => (
                        <Cell
                          key={entry.name}
                          fill={PIE_COLORS[idx % PIE_COLORS.length]}
                        />
                      ))}
                    </Pie>
                    <Tooltip
                      formatter={(value: number) => formatCurrency(value, currency)}
                      contentStyle={{
                        borderRadius: '12px',
                        borderColor: '#E7E5E0',
                        fontSize: '12px',
                      }}
                    />
                    <Legend wrapperStyle={{ fontSize: '11px' }} />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            )}
          </Card>

          <Card className="flex flex-col flex-1">
            <div className="mb-3">
              <h3 className="text-base font-semibold text-slate-900 font-display">
                Estimated vs Actual Spending
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Live comparison of planned allocations vs recorded expenses
              </p>
            </div>

            <div className="flex-1 min-h-[240px] w-full">
              <ResponsiveContainer width="100%" height={240}>
                <BarChart
                  data={chartData}
                  margin={{ top: 10, right: 10, left: 0, bottom: 10 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="#ECE9E1" vertical={false} />
                  <XAxis
                    dataKey="name"
                    tick={{ fontSize: 10, fill: '#64748B' }}
                    axisLine={{ stroke: '#E2DFD7' }}
                    tickLine={false}
                  />
                  <YAxis
                    tick={{ fontSize: 11, fill: '#64748B' }}
                    axisLine={false}
                    tickLine={false}
                    width={56}
                  />
                  <Tooltip
                    formatter={(value: number) => formatCurrency(value, currency)}
                    contentStyle={{
                      borderRadius: '12px',
                      borderColor: '#E7E5E0',
                      fontSize: '12px',
                    }}
                  />
                  <Legend wrapperStyle={{ fontSize: '12px', paddingTop: '6px' }} />
                  <Bar dataKey="Planned" fill="#0F5C5C" radius={[6, 6, 0, 0]} maxBarSize={28} />
                  <Bar dataKey="Actual" fill="#D97706" radius={[6, 6, 0, 0]} maxBarSize={28} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </Card>
        </div>
      </div>

      {/* Member Contributions Section (FR-10, FR-11) */}
      <Card>
        <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
          <div>
            <h3 className="text-base font-semibold text-slate-900 font-display">
              Member Contributions
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Equal target per member:{' '}
              <span className="font-semibold text-slate-700">
                {formatCurrency(contributionSummary.equalTargetPerMember, currency)}
              </span>{' '}
              ({members.length} {members.length === 1 ? 'member' : 'members'})
            </p>
          </div>
          <div className="flex items-center gap-3">
            <div className="text-right">
              <p className="text-xs text-slate-500">Collected</p>
              <p className="text-sm font-semibold text-[#0F5C5C]">
                {formatCurrency(contributionSummary.totalPaid, currency)} /{' '}
                {formatCurrency(contributionSummary.totalPledged, currency)}
              </p>
            </div>
          </div>
        </div>

        <div className="mb-5">
          <ProgressBar
            value={contributionSummary.collectionPercent}
            max={100}
            label="Overall Contribution Progress"
            showValue
            variant={contributionSummary.collectionPercent >= 100 ? 'success' : 'primary'}
          />
        </div>

        <StaggerContainer className="space-y-2.5">
          {members.map((member) => {
            const isSelf =
              member.userId === currentUser.id ||
              member.email.toLowerCase() === currentUser.email.toLowerCase();
            const canEdit = isOrganizer || isSelf;
            const isFullyPaid =
              member.pledgedAmount > 0 && member.paidAmount >= member.pledgedAmount;

            return (
              <StaggerItem key={member.id}>
                <motion.div
                  layout
                  className="grid grid-cols-1 md:grid-cols-12 items-center gap-3 rounded-xl border border-[#ECE9E1] bg-[#FAFAF8] px-4 py-3 hover:border-[#0D9488]/40 transition-colors"
                >
                  <div className="md:col-span-3 flex items-center gap-3 min-w-0">
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-teal-50 text-xs font-semibold text-[#0F5C5C] border border-teal-100">
                      {getInitials(member.name)}
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-slate-900 truncate">
                        {member.name}
                        {isSelf && (
                          <span className="ml-1.5 text-xs font-normal text-slate-400">
                            (You)
                          </span>
                        )}
                      </p>
                      <p className="text-xs text-slate-500 truncate">{member.email}</p>
                    </div>
                  </div>

                  <div className="md:col-span-2">
                    {canEdit ? (
                      <div className="inline-flex rounded-lg border border-[#E2DFD7] bg-white p-0.5">
                        <button
                          type="button"
                          disabled={togglingMemberId === member.id}
                          onClick={() => handleQuickToggleMode(member, 'equal')}
                          className={`px-2.5 py-1 text-xs font-medium rounded-md cursor-pointer ${
                            member.contributionMode === 'equal'
                              ? 'bg-[#0F5C5C] text-white'
                              : 'text-slate-600 hover:text-slate-900'
                          }`}
                        >
                          Equal
                        </button>
                        <button
                          type="button"
                          disabled={togglingMemberId === member.id}
                          onClick={() => handleQuickToggleMode(member, 'custom')}
                          className={`px-2.5 py-1 text-xs font-medium rounded-md cursor-pointer ${
                            member.contributionMode === 'custom'
                              ? 'bg-[#0F5C5C] text-white'
                              : 'text-slate-600 hover:text-slate-900'
                          }`}
                        >
                          Custom
                        </button>
                      </div>
                    ) : (
                      <Badge variant="default" className="capitalize">
                        {member.contributionMode}
                      </Badge>
                    )}
                  </div>

                  <div className="md:col-span-2 flex md:block items-center justify-between md:text-right">
                    <span className="text-xs text-slate-400 md:hidden">Pledged</span>
                    <span className="text-sm font-medium text-slate-800">
                      {formatCurrency(member.pledgedAmount, currency)}
                    </span>
                  </div>

                  <div className="md:col-span-2 flex md:block items-center justify-between md:text-right">
                    <span className="text-xs text-slate-400 md:hidden">Paid</span>
                    <span
                      className={`text-sm font-semibold ${
                        isFullyPaid ? 'text-emerald-700' : 'text-slate-900'
                      }`}
                    >
                      {formatCurrency(member.paidAmount, currency)}
                    </span>
                  </div>

                  <div className="md:col-span-2 flex flex-col gap-0.5 min-w-0">
                    {member.paymentMethod ? (
                      <span className="inline-flex items-center gap-1 text-xs font-medium text-slate-700">
                        <CreditCard className="h-3 w-3 text-slate-400 shrink-0" />
                        {member.paymentMethod}
                      </span>
                    ) : (
                      <span className="text-xs text-slate-400">Not recorded</span>
                    )}
                    {member.paymentNote && (
                      <span className="text-xs text-slate-500 truncate">
                        {member.paymentNote}
                      </span>
                    )}
                  </div>

                  <div className="md:col-span-1 flex justify-end">
                    {canEdit && (
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => openContributionModal(member)}
                        leftIcon={<Edit3 className="h-3.5 w-3.5" />}
                      >
                        Update
                      </Button>
                    )}
                  </div>
                </motion.div>
              </StaggerItem>
            );
          })}
        </StaggerContainer>
      </Card>

      {/* Edit Contribution Modal */}
      <Modal
        open={Boolean(editingMember)}
        onClose={() => setEditingMember(null)}
        title={`Update Contribution — ${editingMember?.name ?? ''}`}
        description="Set equal or custom share and record payment details."
        size="md"
        footer={
          <>
            <Button variant="outline" onClick={() => setEditingMember(null)}>
              Cancel
            </Button>
            <Button
              type="submit"
              form="contribution-form"
              loading={savingContrib}
            >
              Save Contribution
            </Button>
          </>
        }
      >
        <form id="contribution-form" onSubmit={handleSaveContribution} className="space-y-4">
          {contribError && <AlertBanner variant="danger">{contribError}</AlertBanner>}

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1.5">
              Contribution Mode
            </label>
            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => {
                  setContribMode('equal');
                  setPledgedInput(String(contributionSummary.equalTargetPerMember));
                }}
                className={`rounded-xl border px-3.5 py-2.5 text-left cursor-pointer ${
                  contribMode === 'equal'
                    ? 'border-[#0F5C5C] bg-teal-50/60 text-[#0F5C5C]'
                    : 'border-[#E2DFD7] bg-white text-slate-700 hover:bg-[#FAFAF8]'
                }`}
              >
                <p className="text-sm font-semibold">Equal Share</p>
                <p className="text-xs opacity-80 mt-0.5">
                  Auto: {formatCurrency(contributionSummary.equalTargetPerMember, currency)}
                </p>
              </button>
              <button
                type="button"
                onClick={() => setContribMode('custom')}
                className={`rounded-xl border px-3.5 py-2.5 text-left cursor-pointer ${
                  contribMode === 'custom'
                    ? 'border-[#0F5C5C] bg-teal-50/60 text-[#0F5C5C]'
                    : 'border-[#E2DFD7] bg-white text-slate-700 hover:bg-[#FAFAF8]'
                }`}
              >
                <p className="text-sm font-semibold">Custom Share</p>
                <p className="text-xs opacity-80 mt-0.5">Set a custom pledged amount</p>
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input
              label={`Pledged Amount (${currency})`}
              type="number"
              min={0}
              step="any"
              disabled={contribMode === 'equal'}
              value={
                contribMode === 'equal'
                  ? String(contributionSummary.equalTargetPerMember)
                  : pledgedInput
              }
              onChange={(e) => setPledgedInput(e.target.value)}
            />
            <Input
              label={`Paid Amount (${currency})`}
              type="number"
              min={0}
              step="any"
              value={paidInput}
              onChange={(e) => setPaidInput(e.target.value)}
            />
          </div>

          <Select
            label="Payment Method"
            value={paymentMethod}
            onChange={(e) => setPaymentMethod(e.target.value)}
            options={PAYMENT_METHODS.map((m) => ({ value: m, label: m }))}
          />

          <Input
            label="Payment Note (optional)"
            placeholder="e.g. GPay ref #4521, paid advance for resort"
            value={paymentNote}
            onChange={(e) => setPaymentNote(e.target.value)}
          />
        </form>
      </Modal>
    </div>
  );
};
