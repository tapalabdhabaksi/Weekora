import React, { useCallback, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowRight,
  CalendarDays,
  Check,
  CheckCircle2,
  Plus,
  Receipt,
  Scale,
  Search,
  Trash2,
  Users,
  Wallet,
} from 'lucide-react';
import {
  BUDGET_CATEGORIES,
  BUDGET_CATEGORY_LABELS,
  type BudgetCategory,
  type BudgetCategoryType,
  type Expense,
  type ExpenseSplit,
  type Settlement,
  type SplitType,
  type Trip,
  type TripItinerary,
  type TripMember,
  type UserProfile,
} from '../../types';
import {
  calculateBudgetSummary,
  calculateEqualSplits,
  calculateMemberBalances,
  calculateSettlements,
  roundCurrency,
  validateCustomSplits,
} from '../../lib/calculations';
import {
  AlertBanner,
  Badge,
  Button,
  Card,
  EmptyState,
  Input,
  Modal,
  Select,
} from '../ui';
import { AnimatedCounter, StaggerContainer, StaggerItem } from '../ui/motion';
import type { WorkspaceContext } from '../../services/workspaceAssistant';

export interface ExpensesTabProps {
  trip: Trip;
  currentUser: UserProfile;
  members: TripMember[];
  expenses: Expense[];
  budgetCategories: BudgetCategory[];
  workspaceContext?: WorkspaceContext;
  itinerary?: TripItinerary | null;
  onGoToItinerary?: () => void;
  onAddExpense: (expense: Omit<Expense, 'id' | 'createdAt'>) => Promise<void>;
  onDeleteExpense: (expenseId: string) => Promise<void>;
  onToggleExpenseSettled?: (expenseId: string, settled: boolean) => Promise<void>;
}

const PAYMENT_METHODS = ['UPI', 'Card', 'Cash', 'Bank Transfer'] as const;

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

function getTodayDateString(): string {
  return new Date().toISOString().slice(0, 10);
}

export const ExpensesTab: React.FC<ExpensesTabProps> = ({
  trip,
  currentUser,
  members,
  expenses,
  budgetCategories,
  workspaceContext,
  itinerary,
  onGoToItinerary,
  onAddExpense,
  onDeleteExpense,
  onToggleExpenseSettled,
}) => {
  const currency = trip.currency || 'INR';

  // Ledger filters
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<'all' | BudgetCategoryType>('all');
  const [settledFilter, setSettledFilter] = useState<'all' | 'unsettled' | 'settled'>('all');
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [togglingSettledId, setTogglingSettledId] = useState<string | null>(null);
  const [settlingKey, setSettlingKey] = useState<string | null>(null);
  const [quickLoggingKey, setQuickLoggingKey] = useState<string | null>(null);
  const [loggingItineraryId, setLoggingItineraryId] = useState<string | null>(null);
  const [loggingAllItinerary, setLoggingAllItinerary] = useState(false);

  const formatCurr = useCallback(
    (val: number) => formatCurrency(Math.round(val), currency),
    [currency]
  );

  // Record Expense Modal state
  const [modalOpen, setModalOpen] = useState(false);
  const [description, setDescription] = useState('');
  const [amountInput, setAmountInput] = useState('');
  const [category, setCategory] = useState<BudgetCategoryType>('food');
  const [date, setDate] = useState(getTodayDateString());
  const [paidByMemberId, setPaidByMemberId] = useState<string>('');
  const [paymentMethod, setPaymentMethod] = useState<string>('UPI');
  const [paymentReference, setPaymentReference] = useState('');
  const [splitType, setSplitType] = useState<SplitType>('equal');
  const [selectedMemberIds, setSelectedMemberIds] = useState<string[]>([]);
  const [customShares, setCustomShares] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const defaultPayerId = useMemo(() => {
    const match = members.find(
      (m) =>
        m.userId === currentUser.id ||
        m.email.toLowerCase() === currentUser.email.toLowerCase()
    );
    return match?.id ?? members[0]?.id ?? '';
  }, [members, currentUser]);

  const budgetSummary = useMemo(
    () => calculateBudgetSummary(trip.totalBudget, budgetCategories, expenses),
    [trip.totalBudget, budgetCategories, expenses]
  );

  const memberBalances = useMemo(
    () => calculateMemberBalances(members, expenses),
    [members, expenses]
  );

  const settlements = useMemo(
    () => calculateSettlements(memberBalances),
    [memberBalances]
  );

  const filteredExpenses = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return expenses
      .filter((exp) => {
        if (categoryFilter !== 'all' && exp.category !== categoryFilter) return false;
        if (settledFilter === 'settled' && !exp.settled) return false;
        if (settledFilter === 'unsettled' && exp.settled) return false;
        if (!q) return true;
        return (
          exp.description.toLowerCase().includes(q) ||
          exp.paidByName.toLowerCase().includes(q) ||
          (exp.paymentReference && exp.paymentReference.toLowerCase().includes(q))
        );
      })
      .sort((a, b) => b.date.localeCompare(a.date));
  }, [expenses, categoryFilter, settledFilter, searchQuery]);

  const parsedAmount = useMemo(() => {
    const num = Number(amountInput);
    return Number.isFinite(num) && num > 0 ? roundCurrency(num) : 0;
  }, [amountInput]);

  const selectedMembers = useMemo(
    () => members.filter((m) => selectedMemberIds.includes(m.id)),
    [members, selectedMemberIds]
  );

  const equalSplitsPreview = useMemo(
    () => calculateEqualSplits(parsedAmount, selectedMembers),
    [parsedAmount, selectedMembers]
  );

  const customSplitsPreview: ExpenseSplit[] = useMemo(
    () =>
      selectedMembers.map((m) => {
        const raw = customShares[m.id] ?? '';
        const parsed = raw.trim() === '' ? 0 : Number(raw);
        return {
          memberId: m.id,
          memberName: m.name,
          shareAmount: Number.isFinite(parsed) ? parsed : -1,
        };
      }),
    [selectedMembers, customShares]
  );

  const customValidation = useMemo(
    () => validateCustomSplits(parsedAmount, customSplitsPreview),
    [parsedAmount, customSplitsPreview]
  );

  const openExpenseModal = () => {
    setDescription('');
    setAmountInput('');
    setCategory('food');
    setDate(getTodayDateString());
    setPaidByMemberId(defaultPayerId);
    setPaymentMethod('UPI');
    setPaymentReference('');
    setSplitType('equal');
    const allIds = members.map((m) => m.id);
    setSelectedMemberIds(allIds);
    setCustomShares({});
    setFormError(null);
    setModalOpen(true);
  };

  const toggleParticipant = (memberId: string) => {
    setSelectedMemberIds((prev) =>
      prev.includes(memberId) ? prev.filter((id) => id !== memberId) : [...prev, memberId]
    );
  };

  const handleSplitTypeChange = (nextType: SplitType) => {
    setSplitType(nextType);
    if (nextType === 'custom' && parsedAmount > 0 && selectedMembers.length > 0) {
      const equal = calculateEqualSplits(parsedAmount, selectedMembers);
      const nextMap: Record<string, string> = {};
      for (const s of equal) {
        nextMap[s.memberId] = String(s.shareAmount);
      }
      setCustomShares(nextMap);
    }
  };

  const handleSubmitExpense = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    const trimmedDesc = description.trim();
    if (!trimmedDesc) {
      setFormError('Please enter a description for the expense.');
      return;
    }
    if (parsedAmount <= 0) {
      setFormError('Expense amount must be greater than 0.');
      return;
    }
    const payer = members.find((m) => m.id === paidByMemberId);
    if (!payer) {
      setFormError('Please select who paid for this expense.');
      return;
    }
    if (selectedMembers.length === 0) {
      setFormError('Please select at least one participant to split this expense.');
      return;
    }

    let finalSplits: ExpenseSplit[];
    if (splitType === 'equal') {
      finalSplits = equalSplitsPreview;
    } else {
      const validation = validateCustomSplits(parsedAmount, customSplitsPreview);
      if (!validation.valid) {
        setFormError(validation.error ?? 'Custom splits must sum to the total expense amount.');
        return;
      }
      finalSplits = customSplitsPreview.map((s) => ({
        ...s,
        shareAmount: roundCurrency(s.shareAmount),
      }));
    }

    setSubmitting(true);
    try {
      await onAddExpense({
        tripId: trip.id,
        description: trimmedDesc,
        amount: parsedAmount,
        category,
        date: date || getTodayDateString(),
        paidByMemberId: payer.id,
        paidByName: payer.name,
        paymentMethod,
        paymentReference: paymentReference.trim() || undefined,
        splitType,
        splits: finalSplits,
      });
      setModalOpen(false);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Failed to record expense.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (expenseId: string) => {
    setDeletingId(expenseId);
    try {
      await onDeleteExpense(expenseId);
    } finally {
      setDeletingId(null);
    }
  };

  const handleToggleSettled = async (exp: Expense) => {
    if (!onToggleExpenseSettled) return;
    setTogglingSettledId(exp.id);
    try {
      await onToggleExpenseSettled(exp.id, !exp.settled);
    } finally {
      setTogglingSettledId(null);
    }
  };

  const handleRecordSettlement = async (settlement: Settlement) => {
    const key = `${settlement.fromMemberId}->${settlement.toMemberId}`;
    setSettlingKey(key);
    try {
      await onAddExpense({
        tripId: trip.id,
        description: `Settlement: ${settlement.fromName} -> ${settlement.toName}`,
        amount: roundCurrency(settlement.amount),
        category: 'other',
        date: getTodayDateString(),
        paidByMemberId: settlement.fromMemberId,
        paidByName: settlement.fromName,
        paymentMethod: 'UPI',
        paymentReference: 'Group Balance Settlement',
        splitType: 'custom',
        splits: [
          {
            memberId: settlement.toMemberId,
            memberName: settlement.toName,
            shareAmount: roundCurrency(settlement.amount),
          },
        ],
      });
    } finally {
      setSettlingKey(null);
    }
  };

  const avgPerMember =
    members.length > 0 ? roundCurrency(budgetSummary.spentTotal / members.length) : 0;

  const quickOnboardingExpenses = useMemo(() => {
    if (!workspaceContext || workspaceContext.journeyType === 'standard') return [];
    const items: Array<{
      key: string;
      label: string;
      description: string;
      amount: number;
      category: BudgetCategoryType;
    }> = [];

    if (workspaceContext.journeyType === 'unplanned' && workspaceContext.unplannedOnboarding) {
      const b = workspaceContext.unplannedOnboarding.budgetBreakdown;
      if (b.hotel > 0) {
        items.push({
          key: 'hotel',
          label: 'Hotel Stay',
          description: 'Estimated Hotel / Accommodation (from Onboarding)',
          amount: b.hotel,
          category: 'accommodation',
        });
      }
      if (b.transportation > 0) {
        items.push({
          key: 'transport',
          label: 'Transport',
          description: 'Estimated Transportation (from Onboarding)',
          amount: b.transportation,
          category: 'transport',
        });
      }
      if (b.food > 0) {
        items.push({
          key: 'food',
          label: 'Food Estimate',
          description: 'Estimated Food & Dining (from Onboarding)',
          amount: b.food,
          category: 'food',
        });
      }
      if (b.activities > 0) {
        items.push({
          key: 'activities',
          label: 'Activities',
          description: 'Estimated Activities & Attractions (from Onboarding)',
          amount: b.activities,
          category: 'activities',
        });
      }
    } else if (workspaceContext.journeyType === 'planned' && workspaceContext.plannedOnboarding) {
      const c = workspaceContext.plannedOnboarding.budgetCategories;
      if (c.hotel > 0) {
        items.push({
          key: 'hotel',
          label: 'Hotel Stay',
          description: 'Planned Hotel Budget (from Onboarding)',
          amount: c.hotel,
          category: 'accommodation',
        });
      }
      if (c.transportation > 0) {
        items.push({
          key: 'transport',
          label: 'Transport',
          description: 'Planned Transportation Budget (from Onboarding)',
          amount: c.transportation,
          category: 'transport',
        });
      }
      if (c.food > 0) {
        items.push({
          key: 'food',
          label: 'Food Estimate',
          description: 'Planned Food & Dining Budget (from Onboarding)',
          amount: c.food,
          category: 'food',
        });
      }
      if (c.activities > 0) {
        items.push({
          key: 'activities',
          label: 'Activities',
          description: 'Planned Activities Budget (from Onboarding)',
          amount: c.activities,
          category: 'activities',
        });
      }
    }

    return items;
  }, [workspaceContext]);

  const handleQuickLogOnboardingExpense = async (item: {
    key: string;
    description: string;
    amount: number;
    category: BudgetCategoryType;
  }) => {
    const payer = members.find((m) => m.id === defaultPayerId) ?? members[0];
    if (!payer || members.length === 0) return;

    setQuickLoggingKey(item.key);
    try {
      await onAddExpense({
        tripId: trip.id,
        description: item.description,
        amount: roundCurrency(item.amount),
        category: item.category,
        date: getTodayDateString(),
        paidByMemberId: payer.id,
        paidByName: payer.name,
        paymentMethod: 'UPI',
        paymentReference: 'Onboarding Estimate',
        splitType: 'equal',
        splits: calculateEqualSplits(item.amount, members),
      });
    } finally {
      setQuickLoggingKey(null);
    }
  };

  const itineraryCostItems = useMemo(() => {
    if (!itinerary || itinerary.days.length === 0) return [];
    const normalizedDescriptions = expenses.map((e) => e.description.toLowerCase());
    const items: Array<{
      id: string;
      dayNumber: number;
      dayTheme: string;
      date: string;
      title: string;
      category: BudgetCategoryType;
      estimatedCost: number;
      isLogged: boolean;
    }> = [];

    for (const day of itinerary.days) {
      for (const act of day.activities) {
        if (act.estimatedCost <= 0) continue;
        const needle = act.title.trim().toLowerCase();
        const isLogged =
          needle.length > 0 && normalizedDescriptions.some((desc) => desc.includes(needle));
        items.push({
          id: `${day.dayNumber}-${act.id}`,
          dayNumber: day.dayNumber,
          dayTheme: day.theme,
          date: day.date || getTodayDateString(),
          title: act.title,
          category: act.category,
          estimatedCost: roundCurrency(act.estimatedCost),
          isLogged,
        });
      }
    }

    return items;
  }, [itinerary, expenses]);

  const unloggedItineraryItems = useMemo(
    () => itineraryCostItems.filter((item) => !item.isLogged),
    [itineraryCostItems]
  );

  const handleLogItineraryItem = async (item: (typeof itineraryCostItems)[number]) => {
    const payer = members.find((m) => m.id === defaultPayerId) ?? members[0];
    if (!payer || members.length === 0) return;

    setLoggingItineraryId(item.id);
    try {
      await onAddExpense({
        tripId: trip.id,
        description: `Day ${item.dayNumber}: ${item.title}`,
        amount: item.estimatedCost,
        category: item.category,
        date: item.date || getTodayDateString(),
        paidByMemberId: payer.id,
        paidByName: payer.name,
        paymentMethod: 'UPI',
        paymentReference: `Itinerary Day ${item.dayNumber}`,
        splitType: 'equal',
        splits: calculateEqualSplits(item.estimatedCost, members),
      });
    } finally {
      setLoggingItineraryId(null);
    }
  };

  const handleLogAllUnloggedItinerary = async () => {
    const payer = members.find((m) => m.id === defaultPayerId) ?? members[0];
    if (!payer || members.length === 0 || unloggedItineraryItems.length === 0) return;

    setLoggingAllItinerary(true);
    try {
      for (const item of unloggedItineraryItems) {
        await onAddExpense({
          tripId: trip.id,
          description: `Day ${item.dayNumber}: ${item.title}`,
          amount: item.estimatedCost,
          category: item.category,
          date: item.date || getTodayDateString(),
          paidByMemberId: payer.id,
          paidByName: payer.name,
          paymentMethod: 'UPI',
          paymentReference: `Itinerary Day ${item.dayNumber}`,
          splitType: 'equal',
          splits: calculateEqualSplits(item.estimatedCost, members),
        });
      }
    } finally {
      setLoggingAllItinerary(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header & KPI Strip */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-semibold text-slate-900 font-display">
            Expense Tracker & Settlements
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Record shared trip expenses, split equally or custom, and settle balances effortlessly.
          </p>
        </div>
        <Button
          onClick={openExpenseModal}
          disabled={members.length === 0}
          leftIcon={<Plus className="h-4 w-4" />}
        >
          Record Expense
        </Button>
      </div>

      {/* From Your Trip Itinerary Quick-Sync Card */}
      {itinerary && itinerary.days.length > 0 && itineraryCostItems.length > 0 && (
        <Card className="border-[#0F5C5C]/25 bg-gradient-to-r from-[#FAFAF8] via-white to-teal-50/35">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-3.5">
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <CalendarDays className="h-4 w-4 text-[#0F5C5C]" />
                <h3 className="text-sm font-bold text-slate-900 font-display">
                  From Your Trip Itinerary
                </h3>
                <Badge
                  variant={unloggedItineraryItems.length === 0 ? 'success' : 'primary'}
                >
                  {itineraryCostItems.length - unloggedItineraryItems.length} of{' '}
                  {itineraryCostItems.length} itinerary costs logged
                </Badge>
              </div>
              <p className="text-xs text-slate-500 mt-0.5">
                Sync planned itinerary activities directly into your shared expense ledger with
                equal splits across all {members.length}{' '}
                {members.length === 1 ? 'member' : 'members'}.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {unloggedItineraryItems.length > 0 && members.length > 0 && (
                <Button
                  size="sm"
                  loading={loggingAllItinerary}
                  onClick={handleLogAllUnloggedItinerary}
                  leftIcon={<Plus className="h-3.5 w-3.5" />}
                >
                  Log All Unlogged ({unloggedItineraryItems.length})
                </Button>
              )}
              {onGoToItinerary && (
                <Button
                  size="sm"
                  variant="outline"
                  onClick={onGoToItinerary}
                  rightIcon={<ArrowRight className="h-3.5 w-3.5" />}
                >
                  Open Itinerary
                </Button>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
            {itineraryCostItems.map((item) => (
              <div
                key={item.id}
                className={`flex items-center justify-between gap-3 rounded-xl border px-3.5 py-2.5 text-xs ${
                  item.isLogged
                    ? 'border-emerald-200/80 bg-emerald-50/40'
                    : 'border-[#ECE9E1] bg-white'
                }`}
              >
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <Badge variant="default" className="text-[10px] py-0 px-1.5">
                      Day {item.dayNumber}
                    </Badge>
                    <span className="font-semibold text-slate-900 truncate">
                      {item.title}
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-500 mt-0.5 truncate">
                    {BUDGET_CATEGORY_LABELS[item.category]} • {item.dayTheme}
                  </p>
                </div>

                <div className="flex items-center gap-2.5 shrink-0">
                  <span className="font-bold text-slate-900">
                    {formatCurrency(item.estimatedCost, currency)}
                  </span>
                  {item.isLogged ? (
                    <Badge variant="success" className="text-[10px]">
                      <Check className="h-3 w-3" />
                      Logged
                    </Badge>
                  ) : (
                    <Button
                      size="sm"
                      variant="outline"
                      disabled={members.length === 0 || loggingAllItinerary}
                      loading={loggingItineraryId === item.id}
                      onClick={() => handleLogItineraryItem(item)}
                      leftIcon={<Plus className="h-3 w-3 text-[#0F5C5C]" />}
                    >
                      Log
                    </Button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </Card>
      )}

      {/* Quick-Log Estimated Onboarding Expenses Strip */}
      {quickOnboardingExpenses.length > 0 && members.length > 0 && (
        <Card padding="sm" className="border-[#0F5C5C]/25 bg-teal-50/35">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-2.5">
            <span className="text-xs font-bold text-[#0F5C5C]">
              Quick-Log Estimated Onboarding Expenses (Equal Split across {members.length}{' '}
              {members.length === 1 ? 'member' : 'members'})
            </span>
            <Badge variant="primary">1-Click Record</Badge>
          </div>
          <div className="flex flex-wrap gap-2">
            {quickOnboardingExpenses.map((item) => (
              <Button
                key={item.key}
                size="sm"
                variant="outline"
                loading={quickLoggingKey === item.key}
                onClick={() => handleQuickLogOnboardingExpense(item)}
                leftIcon={<Plus className="h-3.5 w-3.5 text-[#0F5C5C]" />}
                className="bg-white"
              >
                Log {item.label} ({formatCurrency(item.amount, currency)})
              </Button>
            ))}
          </div>
        </Card>
      )}

      <StaggerContainer className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <StaggerItem>
          <Card interactive className="h-full">
            <div className="flex items-center gap-2 text-xs font-medium uppercase tracking-wider text-slate-500">
              <Wallet className="h-4 w-4 text-[#0F5C5C]" />
              Total Spent
            </div>
            <p className="mt-2 text-2xl font-bold text-slate-900 font-display">
              <AnimatedCounter value={budgetSummary.spentTotal} formatter={formatCurr} />
            </p>
            <p className="mt-1 text-xs text-slate-500">
              {expenses.length} {expenses.length === 1 ? 'expense' : 'expenses'} recorded (
              {Math.round(budgetSummary.percentUsed)}% of budget)
            </p>
          </Card>
        </StaggerItem>

        <StaggerItem>
          <Card interactive className="h-full">
            <div className="flex items-center gap-2 text-xs font-medium uppercase tracking-wider text-slate-500">
              <Users className="h-4 w-4 text-[#D97706]" />
              Avg. Spend / Member
            </div>
            <p className="mt-2 text-2xl font-bold text-slate-900 font-display">
              <AnimatedCounter value={avgPerMember} formatter={formatCurr} />
            </p>
            <p className="mt-1 text-xs text-slate-500">
              Across {members.length} {members.length === 1 ? 'member' : 'members'}
            </p>
          </Card>
        </StaggerItem>

        <StaggerItem>
          <Card interactive className="h-full">
            <div className="flex items-center gap-2 text-xs font-medium uppercase tracking-wider text-slate-500">
              <Scale className="h-4 w-4 text-emerald-600" />
              Pending Settlements
            </div>
            <p className="mt-2 text-2xl font-bold text-slate-900 font-display">
              <AnimatedCounter value={settlements.length} />
            </p>
            <p className="mt-1 text-xs text-slate-500">
              {settlements.length === 0
                ? 'Everyone is settled up'
                : `Minimal ${settlements.length === 1 ? 'transfer' : 'transfers'} to settle all`}
            </p>
          </Card>
        </StaggerItem>
      </StaggerContainer>

      {/* Member Balances & Recommended Settlements (FR-31) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <Card className="lg:col-span-7">
          <div className="mb-4">
            <h3 className="text-base font-semibold text-slate-900 font-display">
              Member Balances
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Net balance = Total Paid minus Total Share across all trip expenses.
            </p>
          </div>

          <StaggerContainer className="space-y-2.5">
            {memberBalances.map((bal) => {
              const status =
                bal.netBalance > 0.005
                  ? 'positive'
                  : bal.netBalance < -0.005
                    ? 'negative'
                    : 'settled';
              return (
                <StaggerItem key={bal.memberId}>
                  <motion.div
                    layout
                    className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#ECE9E1] bg-[#FAFAF8] px-4 py-3"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-slate-900">{bal.memberName}</p>
                      <p className="text-xs text-slate-500 mt-0.5">
                        Paid {formatCurrency(bal.totalPaid, currency)} • Share{' '}
                        {formatCurrency(bal.totalShare, currency)}
                      </p>
                    </div>
                    <div className="text-right">
                      {status === 'positive' && (
                        <Badge variant="success">
                          Gets back{' '}
                          <AnimatedCounter
                            value={bal.netBalance}
                            formatter={formatCurr}
                            className="font-semibold"
                          />
                        </Badge>
                      )}
                      {status === 'negative' && (
                        <Badge variant="danger">
                          Owes{' '}
                          <AnimatedCounter
                            value={Math.abs(bal.netBalance)}
                            formatter={formatCurr}
                            className="font-semibold"
                          />
                        </Badge>
                      )}
                      {status === 'settled' && <Badge variant="default">Settled</Badge>}
                    </div>
                  </motion.div>
                </StaggerItem>
              );
            })}
          </StaggerContainer>
        </Card>

        <Card className="lg:col-span-5 flex flex-col">
          <div className="mb-4">
            <h3 className="text-base font-semibold text-slate-900 font-display">
              Recommended Settlements
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Record a settlement transfer in 1 click to immediately zero out balances.
            </p>
          </div>

          <AnimatePresence mode="popLayout">
            {settlements.length === 0 ? (
              <motion.div
                key="all-settled"
                initial={{ opacity: 0, scale: 0.96 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.96 }}
                className="flex-1 flex flex-col items-center justify-center text-center rounded-xl border border-dashed border-[#D8D4CA] bg-[#FAFAF8] p-6"
              >
                <CheckCircle2 className="h-8 w-8 text-emerald-600 mb-2" />
                <p className="text-sm font-semibold text-slate-900">All balances are settled</p>
                <p className="text-xs text-slate-500 mt-1">
                  No transfers needed right now.
                </p>
              </motion.div>
            ) : (
              <div className="space-y-3">
                {settlements.map((s) => {
                  const key = `${s.fromMemberId}->${s.toMemberId}`;
                  return (
                    <motion.div
                      key={key}
                      layout
                      initial={{ opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, x: 24, scale: 0.95 }}
                      transition={{ duration: 0.22 }}
                      className="rounded-xl border border-[#ECE9E1] bg-[#FAFAF8] px-4 py-3 space-y-2.5"
                    >
                      <div className="flex items-center justify-between gap-3">
                        <div className="flex items-center gap-2 text-sm min-w-0">
                          <span className="font-semibold text-rose-700 truncate">
                            {s.fromName}
                          </span>
                          <ArrowRight className="h-4 w-4 text-slate-400 shrink-0" />
                          <span className="font-semibold text-emerald-700 truncate">
                            {s.toName}
                          </span>
                        </div>
                        <span className="text-sm font-bold text-[#0F5C5C] shrink-0">
                          {formatCurrency(s.amount, currency)}
                        </span>
                      </div>
                      <div className="flex justify-end">
                        <Button
                          size="sm"
                          variant="outline"
                          loading={settlingKey === key}
                          onClick={() => handleRecordSettlement(s)}
                          leftIcon={<Check className="h-3.5 w-3.5 text-emerald-600" />}
                        >
                          Record Settlement
                        </Button>
                      </div>
                    </motion.div>
                  );
                })}
              </div>
            )}
          </AnimatePresence>
        </Card>
      </div>

      {/* Expense Ledger */}
      <Card>
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
          <div>
            <h3 className="text-base font-semibold text-slate-900 font-display">
              Expense Ledger
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Showing {filteredExpenses.length} of {expenses.length} expenses
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 w-full sm:w-auto">
            <div className="inline-flex rounded-xl border border-[#E2DFD7] bg-[#FAFAF8] p-1">
              {(['all', 'unsettled', 'settled'] as const).map((tab) => (
                <button
                  key={tab}
                  type="button"
                  onClick={() => setSettledFilter(tab)}
                  className={`px-2.5 py-1 text-xs font-medium rounded-lg capitalize cursor-pointer ${
                    settledFilter === tab
                      ? 'bg-[#0F5C5C] text-white'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {tab}
                </button>
              ))}
            </div>
            <div className="w-full sm:w-52">
              <Input
                placeholder="Search description or payer..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                leftIcon={<Search className="h-4 w-4" />}
              />
            </div>
            <div className="w-full sm:w-44">
              <Select
                aria-label="Filter by category"
                value={categoryFilter}
                onChange={(e) =>
                  setCategoryFilter(e.target.value as 'all' | BudgetCategoryType)
                }
                options={[
                  { value: 'all', label: 'All Categories' },
                  ...BUDGET_CATEGORIES.map((cat) => ({
                    value: cat,
                    label: BUDGET_CATEGORY_LABELS[cat],
                  })),
                ]}
              />
            </div>
          </div>
        </div>

        {filteredExpenses.length === 0 ? (
          <EmptyState
            icon={<Receipt className="h-6 w-6" />}
            title={
              expenses.length === 0 ? 'No expenses recorded yet' : 'No matching expenses found'
            }
            description={
              expenses.length === 0
                ? 'Log your first trip expense to automatically track budget usage and split costs.'
                : 'Try adjusting your search or category filter.'
            }
            action={
              expenses.length === 0 ? (
                <Button
                  size="sm"
                  onClick={openExpenseModal}
                  leftIcon={<Plus className="h-4 w-4" />}
                >
                  Record First Expense
                </Button>
              ) : undefined
            }
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#ECE9E1] text-xs font-semibold uppercase tracking-wider text-slate-500">
                  <th className="py-3 pr-3">Date</th>
                  <th className="py-3 px-3">Description</th>
                  <th className="py-3 px-3">Category</th>
                  <th className="py-3 px-3">Paid By</th>
                  <th className="py-3 px-3">Method</th>
                  <th className="py-3 px-3">Split</th>
                  <th className="py-3 px-3">Status</th>
                  <th className="py-3 px-3 text-right">Amount</th>
                  <th className="py-3 pl-2 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F1EFE9] text-sm">
                <AnimatePresence initial={false}>
                  {filteredExpenses.map((exp) => (
                    <motion.tr
                      key={exp.id}
                      layout
                      initial={{ opacity: 0, y: 6 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, x: -16 }}
                      transition={{ duration: 0.18 }}
                      className="hover:bg-[#FAFAF8]"
                    >
                      <td className="py-3.5 pr-3 text-xs text-slate-500 whitespace-nowrap">
                        {exp.date}
                      </td>
                      <td className="py-3.5 px-3">
                        <p className="font-medium text-slate-900">{exp.description}</p>
                        {exp.paymentReference && (
                          <p className="text-xs text-slate-400 mt-0.5">
                            Ref: {exp.paymentReference}
                          </p>
                        )}
                      </td>
                      <td className="py-3.5 px-3">
                        <Badge variant="primary">{BUDGET_CATEGORY_LABELS[exp.category]}</Badge>
                      </td>
                      <td className="py-3.5 px-3 text-slate-700 whitespace-nowrap">
                        {exp.paidByName}
                      </td>
                      <td className="py-3.5 px-3 text-xs text-slate-600 whitespace-nowrap">
                        {exp.paymentMethod}
                      </td>
                      <td className="py-3.5 px-3 text-xs text-slate-600 whitespace-nowrap">
                        <span className="capitalize font-medium">{exp.splitType}</span> (
                        {exp.splits.length})
                      </td>
                      <td className="py-3.5 px-3 whitespace-nowrap">
                        {onToggleExpenseSettled ? (
                          <button
                            type="button"
                            disabled={togglingSettledId === exp.id}
                            onClick={() => handleToggleSettled(exp)}
                            className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-medium cursor-pointer transition-colors ${
                              exp.settled
                                ? 'bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100'
                                : 'bg-amber-50 text-amber-800 border-amber-200 hover:bg-amber-100'
                            }`}
                            title={
                              exp.settled ? 'Mark as unsettled' : 'Mark as settled'
                            }
                          >
                            {exp.settled && <Check className="h-3 w-3" />}
                            {exp.settled ? 'Settled' : 'Unsettled'}
                          </button>
                        ) : (
                          <Badge variant={exp.settled ? 'success' : 'warning'}>
                            {exp.settled ? 'Settled' : 'Unsettled'}
                          </Badge>
                        )}
                      </td>
                      <td className="py-3.5 px-3 text-right font-semibold text-slate-900 whitespace-nowrap">
                        {formatCurrency(exp.amount, currency)}
                      </td>
                      <td className="py-3.5 pl-2 text-right">
                        <button
                          type="button"
                          disabled={deletingId === exp.id}
                          onClick={() => handleDelete(exp.id)}
                          aria-label={`Delete ${exp.description}`}
                          title="Delete expense"
                          className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600 cursor-pointer disabled:opacity-50"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </td>
                    </motion.tr>
                  ))}
                </AnimatePresence>
              </tbody>
            </table>
          </div>
        )}
      </Card>

      {/* Record Expense Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Record Trip Expense"
        description="Add a shared expense and split it equally or with custom shares."
        size="lg"
        footer={
          <>
            <Button variant="outline" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button
              type="submit"
              form="record-expense-form"
              loading={submitting}
              disabled={splitType === 'custom' && parsedAmount > 0 && !customValidation.valid}
            >
              Save Expense
            </Button>
          </>
        }
      >
        <form id="record-expense-form" onSubmit={handleSubmitExpense} className="space-y-4">
          {formError && <AlertBanner variant="danger">{formError}</AlertBanner>}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input
              label="Description"
              placeholder="e.g. Highway fuel & toll, Dinner at Shack"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              required
            />
            <Input
              label={`Amount (${currency})`}
              type="number"
              min={0.01}
              step="any"
              placeholder="0.00"
              value={amountInput}
              onChange={(e) => setAmountInput(e.target.value)}
              required
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <Select
              label="Category"
              value={category}
              onChange={(e) => setCategory(e.target.value as BudgetCategoryType)}
              options={BUDGET_CATEGORIES.map((cat) => ({
                value: cat,
                label: BUDGET_CATEGORY_LABELS[cat],
              }))}
            />
            <Input
              label="Date"
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              required
            />
            <Select
              label="Paid By"
              value={paidByMemberId}
              onChange={(e) => setPaidByMemberId(e.target.value)}
              options={members.map((m) => ({ value: m.id, label: m.name }))}
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Select
              label="Payment Method"
              value={paymentMethod}
              onChange={(e) => setPaymentMethod(e.target.value)}
              options={PAYMENT_METHODS.map((m) => ({ value: m, label: m }))}
            />
            <Input
              label="Payment Reference (optional)"
              placeholder="e.g. UPI Ref #99821"
              value={paymentReference}
              onChange={(e) => setPaymentReference(e.target.value)}
            />
          </div>

          {/* Split Type Toggle */}
          <div className="pt-2 border-t border-[#ECE9E1] space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label className="text-sm font-medium text-slate-700">Split Between</label>
              <div className="inline-flex rounded-xl border border-[#E2DFD7] bg-[#FAFAF8] p-1">
                <button
                  type="button"
                  onClick={() => handleSplitTypeChange('equal')}
                  className={`px-3 py-1 text-xs font-medium rounded-lg cursor-pointer ${
                    splitType === 'equal'
                      ? 'bg-[#0F5C5C] text-white'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Equal Split
                </button>
                <button
                  type="button"
                  onClick={() => handleSplitTypeChange('custom')}
                  className={`px-3 py-1 text-xs font-medium rounded-lg cursor-pointer ${
                    splitType === 'custom'
                      ? 'bg-[#0F5C5C] text-white'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Custom Split
                </button>
              </div>
            </div>

            <div className="flex items-center justify-between text-xs text-slate-500">
              <span>
                {selectedMembers.length} of {members.length} participants selected
              </span>
              <button
                type="button"
                onClick={() =>
                  setSelectedMemberIds(
                    selectedMemberIds.length === members.length
                      ? []
                      : members.map((m) => m.id)
                  )
                }
                className="font-medium text-[#0F5C5C] hover:underline cursor-pointer"
              >
                {selectedMemberIds.length === members.length ? 'Deselect All' : 'Select All'}
              </button>
            </div>

            <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
              {members.map((member) => {
                const checked = selectedMemberIds.includes(member.id);
                const equalShare =
                  equalSplitsPreview.find((s) => s.memberId === member.id)?.shareAmount ?? 0;

                return (
                  <div
                    key={member.id}
                    className={`flex items-center justify-between gap-3 rounded-xl border px-3.5 py-2.5 ${
                      checked
                        ? 'border-[#0D9488]/40 bg-teal-50/30'
                        : 'border-[#ECE9E1] bg-white opacity-70'
                    }`}
                  >
                    <label className="flex items-center gap-2.5 cursor-pointer flex-1 min-w-0">
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => toggleParticipant(member.id)}
                        className="h-4 w-4 rounded border-slate-300 text-[#0F5C5C] focus:ring-[#0D9488]"
                      />
                      <span className="text-sm font-medium text-slate-800 truncate">
                        {member.name}
                      </span>
                    </label>

                    {checked && splitType === 'equal' && (
                      <span className="text-sm font-semibold text-[#0F5C5C]">
                        {formatCurrency(equalShare, currency)}
                      </span>
                    )}

                    {checked && splitType === 'custom' && (
                      <div className="flex items-center gap-1.5">
                        <span className="text-xs text-slate-400">{currency}</span>
                        <input
                          type="number"
                          min={0}
                          step="any"
                          aria-label={`${member.name} custom share`}
                          value={customShares[member.id] ?? ''}
                          onChange={(e) =>
                            setCustomShares((prev) => ({
                              ...prev,
                              [member.id]: e.target.value,
                            }))
                          }
                          className="w-28 h-8 rounded-lg border border-[#E2DFD7] bg-white px-2.5 text-right text-sm font-medium text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#0D9488]/25 focus:border-[#0D9488]"
                        />
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            {splitType === 'equal' && parsedAmount > 0 && selectedMembers.length > 0 && (
              <div className="rounded-xl border border-teal-200/70 bg-teal-50/40 px-3.5 py-2.5 text-xs text-[#0F5C5C] flex flex-wrap items-center justify-between gap-2">
                <span>
                  Equal Split Formula:{' '}
                  <strong>
                    {formatCurrency(parsedAmount, currency)} ÷ {selectedMembers.length}{' '}
                    {selectedMembers.length === 1 ? 'member' : 'members'}
                  </strong>
                </span>
                <span className="font-bold">
                  = {formatCurrency(roundCurrency(parsedAmount / selectedMembers.length), currency)}{' '}
                  / person
                </span>
              </div>
            )}

            {splitType === 'custom' && parsedAmount > 0 && (
              <div
                className={`rounded-xl border px-3.5 py-2.5 text-xs flex items-center justify-between ${
                  customValidation.valid
                    ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                    : 'border-rose-200 bg-rose-50 text-rose-800'
                }`}
              >
                <span>
                  Custom split total: {formatCurrency(customValidation.totalSplit, currency)} /{' '}
                  {formatCurrency(parsedAmount, currency)}
                </span>
                <span className="font-semibold">
                  {customValidation.valid ? 'Matches total' : customValidation.error}
                </span>
              </div>
            )}
          </div>
        </form>
      </Modal>
    </div>
  );
};
