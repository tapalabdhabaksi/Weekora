import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Sparkles,
  Wallet,
} from 'lucide-react';
import {
  distributeBudgetCategories,
  formatOnboardingCurrency,
  ONBOARDING_BUDGET_CATEGORY_META,
  type OnboardingBudget,
  type OnboardingBudgetCategories,
  type OnboardingCurrency,
} from '../../services/onboardingData';
import {
  AlertBanner,
  Button,
  Card,
  Input,
  ProgressBar,
  Select,
} from '../ui';
import { AnimatedCounter } from '../ui/motion';
import { IndianRupeeBudgetStack } from '../ui/IndianRupeeBudgetStack';

export interface StepBudgetProps {
  budget: OnboardingBudget;
  onChange: (budget: OnboardingBudget) => void;
  onBack: () => void;
  onNext: () => void;
}

const CURRENCY_OPTIONS = [
  { value: 'INR', label: 'INR (₹)' },
  { value: 'USD', label: 'USD ($)' },
  { value: 'EUR', label: 'EUR (€)' },
];

export const StepBudget: React.FC<StepBudgetProps> = ({
  budget,
  onChange,
  onBack,
  onNext,
}) => {
  const [error, setError] = useState<string | null>(null);

  const totalAllocated = useMemo(
    () =>
      Object.values(budget.categories).reduce(
        (sum, val) => sum + (Number.isFinite(val) ? Math.max(0, val) : 0),
        0
      ),
    [budget.categories]
  );

  const remaining = budget.totalBudget - totalAllocated;
  const isOverBudget = budget.totalBudget > 0 && totalAllocated > budget.totalBudget;

  const handleTotalChange = (raw: string) => {
    const parsed = raw === '' ? 0 : Math.max(0, Number(raw) || 0);
    onChange({
      ...budget,
      totalBudget: parsed,
    });
    setError(null);
  };

  const handleCategoryChange = (
    key: keyof OnboardingBudgetCategories,
    raw: string
  ) => {
    const parsed = raw === '' ? 0 : Math.max(0, Number(raw) || 0);
    onChange({
      ...budget,
      categories: {
        ...budget.categories,
        [key]: parsed,
      },
    });
  };

  const handleAutoDistribute = () => {
    onChange({
      ...budget,
      categories: distributeBudgetCategories(budget.totalBudget),
    });
  };

  const handleContinue = (e: React.FormEvent) => {
    e.preventDefault();
    if (budget.totalBudget <= 0) {
      setError('Please enter a total trip budget greater than 0.');
      return;
    }
    setError(null);
    onNext();
  };

  return (
    <Card padding="lg" className="space-y-6">
      <div className="space-y-1.5">
        <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-[#0F5C5C]">
          <Wallet className="h-4 w-4" />
          Step 2 of 6 • Budget Breakdown
        </div>
        <h2 className="text-2xl sm:text-3xl font-bold text-slate-900 font-display">
          What&apos;s your budget for this trip?
        </h2>
        <p className="text-sm text-slate-500">
          Set your overall weekend budget and distribute it across categories to stay on track.
        </p>
      </div>

      {error && (
        <AlertBanner variant="danger" onDismiss={() => setError(null)}>
          {error}
        </AlertBanner>
      )}

      {isOverBudget && (
        <AlertBanner variant="warning" title="Budget Allocation Exceeded">
          Your category allocations exceed the overall budget by{' '}
          <strong>
            {formatOnboardingCurrency(Math.abs(remaining), budget.currency)}
          </strong>
          . Adjust individual categories or click Auto-Distribute.
        </AlertBanner>
      )}

      <form onSubmit={handleContinue} className="space-y-5">
        {/* Scrolltide-inspired Interactive Indian Rupee Cash Wallet */}
        <IndianRupeeBudgetStack
          totalBudget={budget.totalBudget}
          currency={budget.currency}
          onBudgetChange={(nextTotal) => {
            onChange({
              ...budget,
              totalBudget: nextTotal,
            });
            setError(null);
          }}
        />

        {/* Currency + Total Budget + Auto-Distribute */}
        <div className="grid grid-cols-1 sm:grid-cols-12 gap-3.5 items-end">
          <div className="sm:col-span-3">
            <Select
              label="Currency"
              value={budget.currency}
              onChange={(e) =>
                onChange({
                  ...budget,
                  currency: e.target.value as OnboardingCurrency,
                })
              }
              options={CURRENCY_OPTIONS}
            />
          </div>
          <div className="sm:col-span-5">
            <Input
              label={`Overall Trip Budget (${budget.currency})`}
              type="number"
              min={0}
              step={500}
              value={budget.totalBudget || ''}
              onChange={(e) => handleTotalChange(e.target.value)}
              placeholder="e.g., 15000"
            />
          </div>
          <div className="sm:col-span-4">
            <Button
              type="button"
              variant="outline"
              className="w-full"
              onClick={handleAutoDistribute}
              leftIcon={<Sparkles className="h-4 w-4 text-[#0F5C5C]" />}
            >
              Auto-Distribute
            </Button>
          </div>
        </div>

        {/* Live Allocated vs Remaining KPI Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          <div className="rounded-xl border border-[#E7E5E0] bg-[#FAFAF8] p-4 space-y-1">
            <p className="text-xs font-medium text-slate-500">
              Total Allocated Budget
            </p>
            <p className="text-xl font-bold text-slate-900 font-display">
              <AnimatedCounter
                value={totalAllocated}
                formatter={(v) =>
                  formatOnboardingCurrency(v, budget.currency)
                }
              />
            </p>
          </div>

          <div
            className={`rounded-xl border p-4 space-y-1 ${
              isOverBudget
                ? 'border-rose-200 bg-rose-50/50'
                : 'border-emerald-200 bg-emerald-50/40'
            }`}
          >
            <p className="text-xs font-medium text-slate-600">
              {isOverBudget ? 'Over Budget By' : 'Remaining Budget'}
            </p>
            <p
              className={`text-xl font-bold font-display ${
                isOverBudget ? 'text-rose-700' : 'text-emerald-700'
              }`}
            >
              <AnimatedCounter
                value={Math.abs(remaining)}
                formatter={(v) =>
                  formatOnboardingCurrency(v, budget.currency)
                }
              />
            </p>
          </div>
        </div>

        <ProgressBar
          value={totalAllocated}
          max={budget.totalBudget || 1}
          variant={isOverBudget ? 'danger' : 'primary'}
          label="Allocation coverage"
          showValue
        />

        {/* 7 Editable Category Inputs */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 pt-1">
          {ONBOARDING_BUDGET_CATEGORY_META.map((cat) => (
            <Input
              key={cat.key}
              label={`${cat.label} (${budget.currency})`}
              type="number"
              min={0}
              step={100}
              value={budget.categories[cat.key]}
              onChange={(e) => handleCategoryChange(cat.key, e.target.value)}
            />
          ))}
        </div>

        <div className="flex items-center justify-between gap-3 pt-3 border-t border-[#E7E5E0]">
          <Button
            type="button"
            variant="outline"
            onClick={onBack}
            leftIcon={<ArrowLeft className="h-4 w-4" />}
          >
            Back
          </Button>
          <Button
            type="submit"
            size="lg"
            rightIcon={<ArrowRight className="h-4 w-4" />}
          >
            Next: Travelers
          </Button>
        </div>
      </form>
    </Card>
  );
};
