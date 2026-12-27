import { describe, expect, it } from 'vitest';
import {
  calculateBudgetSummary,
  calculateContributionSummary,
  calculateEqualSplits,
  calculateMemberBalances,
  calculateSettlements,
  validateCustomSplits,
} from './calculations';
import type { BudgetCategory, Expense, TripMember } from '../types';

const sampleMembers: Pick<TripMember, 'id' | 'name'>[] = [
  { id: 'm1', name: 'Aarav' },
  { id: 'm2', name: 'Maya' },
  { id: 'm3', name: 'Liam' },
];

describe('calculateEqualSplits', () => {
  it('distributes odd cents so splits always sum to the exact amount', () => {
    const splits = calculateEqualSplits(100, sampleMembers);
    expect(splits).toHaveLength(3);
    expect(splits.map((s) => s.shareAmount)).toEqual([33.34, 33.33, 33.33]);
    const sum = splits.reduce((acc, s) => acc + Math.round(s.shareAmount * 100), 0);
    expect(sum).toBe(10000);
  });

  it('handles 2-cent remainders across 3 members', () => {
    const splits = calculateEqualSplits(10.01, sampleMembers);
    expect(splits.map((s) => s.shareAmount)).toEqual([3.34, 3.34, 3.33]);
  });

  it('returns an empty array when there are no members', () => {
    expect(calculateEqualSplits(250, [])).toEqual([]);
  });
});

describe('validateCustomSplits', () => {
  it('accepts custom splits summing exactly to amount', () => {
    const result = validateCustomSplits(120.5, [
      { memberId: 'm1', shareAmount: 50.25 },
      { memberId: 'm2', shareAmount: 40.25 },
      { memberId: 'm3', shareAmount: 30.0 },
    ]);
    expect(result.valid).toBe(true);
    expect(result.diff).toBe(0);
    expect(result.error).toBeUndefined();
  });

  it('rejects splits that fall short of the expense amount', () => {
    const result = validateCustomSplits(100, [
      { memberId: 'm1', shareAmount: 40 },
      { memberId: 'm2', shareAmount: 45 },
    ]);
    expect(result.valid).toBe(false);
    expect(result.diff).toBe(-15);
    expect(result.error).toContain('short by 15.00');
  });

  it('rejects splits that exceed the expense amount', () => {
    const result = validateCustomSplits(50, [
      { memberId: 'm1', shareAmount: 30 },
      { memberId: 'm2', shareAmount: 25.5 },
    ]);
    expect(result.valid).toBe(false);
    expect(result.diff).toBe(5.5);
    expect(result.error).toContain('exceed total by 5.50');
  });

  it('rejects negative split values', () => {
    const result = validateCustomSplits(50, [
      { memberId: 'm1', shareAmount: 60 },
      { memberId: 'm2', shareAmount: -10 },
    ]);
    expect(result.valid).toBe(false);
    expect(result.error).toContain('negative');
  });
});

describe('calculateMemberBalances and calculateSettlements', () => {
  it('computes multi-member balances and minimizes settlement transfers', () => {
    const expenses: Pick<
      Expense,
      'amount' | 'paidByMemberId' | 'paidByName' | 'splits'
    >[] = [
      {
        amount: 300,
        paidByMemberId: 'm1',
        paidByName: 'Aarav',
        splits: calculateEqualSplits(300, sampleMembers),
      },
      {
        amount: 90,
        paidByMemberId: 'm2',
        paidByName: 'Maya',
        splits: calculateEqualSplits(90, sampleMembers),
      },
    ];

    const balances = calculateMemberBalances(sampleMembers, expenses);
    expect(balances).toEqual([
      {
        memberId: 'm1',
        memberName: 'Aarav',
        totalPaid: 300,
        totalShare: 130,
        netBalance: 170,
      },
      {
        memberId: 'm2',
        memberName: 'Maya',
        totalPaid: 90,
        totalShare: 130,
        netBalance: -40,
      },
      {
        memberId: 'm3',
        memberName: 'Liam',
        totalPaid: 0,
        totalShare: 130,
        netBalance: -130,
      },
    ]);

    const settlements = calculateSettlements(balances);
    expect(settlements).toEqual([
      {
        fromMemberId: 'm3',
        fromName: 'Liam',
        toMemberId: 'm1',
        toName: 'Aarav',
        amount: 130,
      },
      {
        fromMemberId: 'm2',
        fromName: 'Maya',
        toMemberId: 'm1',
        toName: 'Aarav',
        amount: 40,
      },
    ]);
  });

  it('handles 4-member chain settling with minimal transfers', () => {
    const fourMembers = [...sampleMembers, { id: 'm4', name: 'Nora' }];
    const balances = [
      { memberId: 'm1', memberName: 'Aarav', totalPaid: 200, totalShare: 100, netBalance: 100 },
      { memberId: 'm2', memberName: 'Maya', totalPaid: 150, totalShare: 100, netBalance: 50 },
      { memberId: 'm3', memberName: 'Liam', totalPaid: 25, totalShare: 100, netBalance: -75 },
      { memberId: 'm4', memberName: 'Nora', totalPaid: 25, totalShare: 100, netBalance: -75 },
    ];
    expect(fourMembers).toHaveLength(4);
    const settlements = calculateSettlements(balances);
    expect(settlements).toHaveLength(3);
    const totalSettled = settlements.reduce((s, t) => s + t.amount, 0);
    expect(totalSettled).toBe(150);
  });
});

describe('calculateBudgetSummary', () => {
  it('computes allocated, unallocated, spent, remaining, and per-category variance', () => {
    const categories: Pick<BudgetCategory, 'category' | 'allocatedAmount'>[] = [
      { category: 'transport', allocatedAmount: 300 },
      { category: 'accommodation', allocatedAmount: 600 },
      { category: 'food', allocatedAmount: 350 },
      { category: 'activities', allocatedAmount: 200 },
    ];
    const expenses: Pick<Expense, 'category' | 'amount'>[] = [
      { category: 'transport', amount: 340 },
      { category: 'accommodation', amount: 550 },
      { category: 'food', amount: 175 },
    ];

    const summary = calculateBudgetSummary(1600, categories, expenses);
    expect(summary.allocatedTotal).toBe(1450);
    expect(summary.unallocated).toBe(150);
    expect(summary.spentTotal).toBe(1065);
    expect(summary.remaining).toBe(535);
    expect(summary.isOverBudget).toBe(false);

    const transport = summary.byCategory.find((c) => c.category === 'transport');
    expect(transport).toEqual({
      category: 'transport',
      allocated: 300,
      spent: 340,
      variance: -40,
      percentUsed: 113.33,
      isOverBudget: true,
    });

    const food = summary.byCategory.find((c) => c.category === 'food');
    expect(food?.variance).toBe(175);
    expect(food?.percentUsed).toBe(50);
    expect(food?.isOverBudget).toBe(false);
  });
});

describe('calculateContributionSummary', () => {
  it('computes total pledged, paid, remaining to collect, and equal target', () => {
    const summary = calculateContributionSummary(
      [
        { pledgedAmount: 400, paidAmount: 400 },
        { pledgedAmount: 400, paidAmount: 250 },
        { pledgedAmount: 400, paidAmount: 0 },
      ],
      1200
    );

    expect(summary.totalPledged).toBe(1200);
    expect(summary.totalPaid).toBe(650);
    expect(summary.remainingToCollect).toBe(550);
    expect(summary.equalTargetPerMember).toBe(400);
    expect(summary.memberCount).toBe(3);
    expect(summary.collectionPercent).toBe(54.17);
  });
});
