import {
  BUDGET_CATEGORIES,
  type BudgetCategory,
  type BudgetCategoryType,
  type BudgetSummary,
  type CategoryBudgetBreakdown,
  type ContributionSummary,
  type CustomSplitValidation,
  type Expense,
  type ExpenseSplit,
  type MemberBalance,
  type Settlement,
  type TripMember,
} from '../types';

/**
 * Round a numeric currency value to 2 decimal places safely.
 */
export function roundCurrency(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

function toCents(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.round(value * 100);
}

function fromCents(cents: number): number {
  return Math.round(cents) / 100;
}

/**
 * Calculate overall trip budget summary and per-category variance breakdown.
 */
export function calculateBudgetSummary(
  totalBudget: number,
  categories: Pick<BudgetCategory, 'category' | 'allocatedAmount'>[],
  expenses: Pick<Expense, 'category' | 'amount'>[]
): BudgetSummary {
  const safeTotalBudget = Math.max(0, roundCurrency(totalBudget));

  const allocatedMap = new Map<BudgetCategoryType, number>();
  const spentMap = new Map<BudgetCategoryType, number>();

  for (const cat of BUDGET_CATEGORIES) {
    allocatedMap.set(cat, 0);
    spentMap.set(cat, 0);
  }

  for (const item of categories) {
    const prev = allocatedMap.get(item.category) ?? 0;
    allocatedMap.set(item.category, prev + toCents(Math.max(0, item.allocatedAmount)));
  }

  for (const exp of expenses) {
    const prev = spentMap.get(exp.category) ?? 0;
    spentMap.set(exp.category, prev + toCents(Math.max(0, exp.amount)));
  }

  let allocatedTotalCents = 0;
  let spentTotalCents = 0;

  const byCategory: CategoryBudgetBreakdown[] = BUDGET_CATEGORIES.map((category) => {
    const allocatedCents = allocatedMap.get(category) ?? 0;
    const spentCents = spentMap.get(category) ?? 0;

    allocatedTotalCents += allocatedCents;
    spentTotalCents += spentCents;

    const allocated = fromCents(allocatedCents);
    const spent = fromCents(spentCents);
    const variance = fromCents(allocatedCents - spentCents);
    const percentUsed =
      allocatedCents > 0
        ? roundCurrency((spentCents / allocatedCents) * 100)
        : spentCents > 0
          ? 100
          : 0;

    return {
      category,
      allocated,
      spent,
      variance,
      percentUsed,
      isOverBudget: spentCents > allocatedCents,
    };
  });

  const totalBudgetCents = toCents(safeTotalBudget);
  const allocatedTotal = fromCents(allocatedTotalCents);
  const unallocated = fromCents(totalBudgetCents - allocatedTotalCents);
  const spentTotal = fromCents(spentTotalCents);
  const remaining = fromCents(totalBudgetCents - spentTotalCents);
  const percentUsed =
    totalBudgetCents > 0
      ? roundCurrency((spentTotalCents / totalBudgetCents) * 100)
      : spentTotalCents > 0
        ? 100
        : 0;

  return {
    totalBudget: safeTotalBudget,
    allocatedTotal,
    unallocated,
    spentTotal,
    remaining,
    percentUsed,
    isOverBudget: spentTotalCents > totalBudgetCents,
    byCategory,
  };
}

/**
 * Split an amount equally across members, distributing remainder cents
 * so the splits always sum to the exact rounded amount.
 */
export function calculateEqualSplits(
  amount: number,
  members: Pick<TripMember, 'id' | 'name'>[]
): ExpenseSplit[] {
  if (members.length === 0) return [];

  const totalCents = Math.max(0, toCents(amount));
  const count = members.length;
  const baseCents = Math.floor(totalCents / count);
  const remainder = totalCents - baseCents * count;

  return members.map((member, index) => {
    const shareCents = baseCents + (index < remainder ? 1 : 0);
    return {
      memberId: member.id,
      memberName: member.name,
      shareAmount: fromCents(shareCents),
    };
  });
}

/**
 * Validate custom expense splits against the total expense amount.
 */
export function validateCustomSplits(
  amount: number,
  splits: Pick<ExpenseSplit, 'memberId' | 'shareAmount'>[]
): CustomSplitValidation {
  const targetCents = toCents(amount);

  if (targetCents < 0) {
    return {
      valid: false,
      diff: roundCurrency(amount),
      totalSplit: 0,
      error: 'Expense amount cannot be negative.',
    };
  }

  if (splits.length === 0 && targetCents > 0) {
    return {
      valid: false,
      diff: fromCents(-targetCents),
      totalSplit: 0,
      error: 'At least one member must be included in the split.',
    };
  }

  let totalSplitCents = 0;
  for (const split of splits) {
    if (!Number.isFinite(split.shareAmount) || split.shareAmount < 0) {
      return {
        valid: false,
        diff: 0,
        totalSplit: fromCents(totalSplitCents),
        error: 'Split shares cannot be negative.',
      };
    }
    totalSplitCents += toCents(split.shareAmount);
  }

  const diffCents = totalSplitCents - targetCents;
  const totalSplit = fromCents(totalSplitCents);
  const diff = fromCents(diffCents);

  if (diffCents !== 0) {
    const absDiff = Math.abs(diff).toFixed(2);
    const error =
      diffCents > 0
        ? `Custom splits exceed total by ${absDiff}.`
        : `Custom splits are short by ${absDiff}.`;

    return {
      valid: false,
      diff,
      totalSplit,
      error,
    };
  }

  return {
    valid: true,
    diff: 0,
    totalSplit,
  };
}

/**
 * Calculate each member's total paid, total share, and net balance
 * (positive = group owes member; negative = member owes group).
 */
export function calculateMemberBalances(
  members: Pick<TripMember, 'id' | 'name'>[],
  expenses: Pick<Expense, 'amount' | 'paidByMemberId' | 'paidByName' | 'splits'>[]
): MemberBalance[] {
  const map = new Map<
    string,
    { memberId: string; memberName: string; paidCents: number; shareCents: number }
  >();

  for (const m of members) {
    map.set(m.id, {
      memberId: m.id,
      memberName: m.name,
      paidCents: 0,
      shareCents: 0,
    });
  }

  for (const expense of expenses) {
    let payer = map.get(expense.paidByMemberId);
    if (!payer) {
      payer = {
        memberId: expense.paidByMemberId,
        memberName: expense.paidByName,
        paidCents: 0,
        shareCents: 0,
      };
      map.set(expense.paidByMemberId, payer);
    }
    payer.paidCents += toCents(expense.amount);

    for (const split of expense.splits) {
      let participant = map.get(split.memberId);
      if (!participant) {
        participant = {
          memberId: split.memberId,
          memberName: split.memberName,
          paidCents: 0,
          shareCents: 0,
        };
        map.set(split.memberId, participant);
      }
      participant.shareCents += toCents(split.shareAmount);
    }
  }

  return Array.from(map.values()).map((entry) => ({
    memberId: entry.memberId,
    memberName: entry.memberName,
    totalPaid: fromCents(entry.paidCents),
    totalShare: fromCents(entry.shareCents),
    netBalance: fromCents(entry.paidCents - entry.shareCents),
  }));
}

/**
 * Compute minimal settlement transfers ("Who owes whom") from member balances.
 */
export function calculateSettlements(balances: MemberBalance[]): Settlement[] {
  const debtors: { memberId: string; name: string; amountCents: number }[] = [];
  const creditors: { memberId: string; name: string; amountCents: number }[] = [];

  for (const balance of balances) {
    const cents = toCents(balance.netBalance);
    if (cents < 0) {
      debtors.push({
        memberId: balance.memberId,
        name: balance.memberName,
        amountCents: -cents,
      });
    } else if (cents > 0) {
      creditors.push({
        memberId: balance.memberId,
        name: balance.memberName,
        amountCents: cents,
      });
    }
  }

  // Sort descending by amount so largest balances are matched first
  debtors.sort((a, b) => b.amountCents - a.amountCents);
  creditors.sort((a, b) => b.amountCents - a.amountCents);

  const settlements: Settlement[] = [];
  let d = 0;
  let c = 0;

  while (d < debtors.length && c < creditors.length) {
    const debtor = debtors[d];
    const creditor = creditors[c];
    const transferCents = Math.min(debtor.amountCents, creditor.amountCents);

    if (transferCents > 0) {
      settlements.push({
        fromMemberId: debtor.memberId,
        fromName: debtor.name,
        toMemberId: creditor.memberId,
        toName: creditor.name,
        amount: fromCents(transferCents),
      });
    }

    debtor.amountCents -= transferCents;
    creditor.amountCents -= transferCents;

    if (debtor.amountCents === 0) d++;
    if (creditor.amountCents === 0) c++;
  }

  return settlements;
}

/**
 * Summarize member contributions (pledged vs paid vs target equal share).
 */
export function calculateContributionSummary(
  members: Pick<TripMember, 'pledgedAmount' | 'paidAmount'>[],
  totalBudget: number
): ContributionSummary {
  const safeBudget = Math.max(0, roundCurrency(totalBudget));
  const totalBudgetCents = toCents(safeBudget);

  let totalPledgedCents = 0;
  let totalPaidCents = 0;

  for (const member of members) {
    totalPledgedCents += toCents(Math.max(0, member.pledgedAmount));
    totalPaidCents += toCents(Math.max(0, member.paidAmount));
  }

  const targetBaseCents = totalPledgedCents > 0 ? totalPledgedCents : totalBudgetCents;
  const remainingToCollectCents = Math.max(0, targetBaseCents - totalPaidCents);
  const equalTargetPerMember =
    members.length > 0 ? roundCurrency(safeBudget / members.length) : 0;
  const collectionPercent =
    targetBaseCents > 0
      ? roundCurrency(Math.min(100, (totalPaidCents / targetBaseCents) * 100))
      : 0;

  return {
    totalBudget: safeBudget,
    totalPledged: fromCents(totalPledgedCents),
    totalPaid: fromCents(totalPaidCents),
    remainingToCollect: fromCents(remainingToCollectCents),
    equalTargetPerMember,
    memberCount: members.length,
    collectionPercent,
  };
}
