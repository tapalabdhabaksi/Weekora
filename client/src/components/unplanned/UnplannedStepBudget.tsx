import React, { useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import {
  ArrowLeft,
  ArrowRight,
  Crown,
  Sparkles,
  Wallet,
} from 'lucide-react';
import {
  formatOnboardingCurrency,
  type OnboardingCurrency,
} from '../../services/onboardingData';
import type { UnplannedBudgetTier } from '../../services/unplannedData';
import { AlertBanner, Badge, Button, Card, Input, Select } from '../ui';
import { AnimatedCounter } from '../ui/motion';
import { IndianRupeeBudgetStack } from '../ui/IndianRupeeBudgetStack';

export interface UnplannedStepBudgetProps {
  overallBudget: number;
  currency: OnboardingCurrency;
  budgetTier: UnplannedBudgetTier;
  onChange: (patch: {
    overallBudget?: number;
    currency?: OnboardingCurrency;
    budgetTier?: UnplannedBudgetTier;
  }) => void;
  onBack: () => void;
  onNext: () => void;
}

const CURRENCY_OPTIONS = [
  { value: 'INR', label: 'INR (₹)' },
  { value: 'USD', label: 'USD ($)' },
  { value: 'EUR', label: 'EUR (€)' },
];

const TIER_AMOUNTS: Record<OnboardingCurrency, Record<UnplannedBudgetTier, number>> = {
  INR: { low: 8000, moderate: 18000, premium: 40000 },
  USD: { low: 250, moderate: 600, premium: 1400 },
  EUR: { low: 230, moderate: 550, premium: 1300 },
};

const TIER_META: ReadonlyArray<{
  tier: UnplannedBudgetTier;
  label: string;
  tagline: string;
  icon: React.ReactNode;
}> = [
  {
    tier: 'low',
    label: 'Low Budget',
    tagline: 'Smart backpacker stays, local buses/trains & street eats',
    icon: <Wallet className="h-5 w-5" />,
  },
  {
    tier: 'moderate',
    label: 'Moderate Budget',
    tagline: 'Cozy homestays or boutique hotels, cabs & curated dining',
    icon: <Sparkles className="h-5 w-5" />,
  },
  {
    tier: 'premium',
    label: 'Premium',
    tagline: 'Scenic resorts, private transfers & signature experiences',
    icon: <Crown className="h-5 w-5" />,
  },
];

export const UnplannedStepBudget: React.FC<UnplannedStepBudgetProps> = ({
  overallBudget,
  currency,
  budgetTier,
  onChange,
  onBack,
  onNext,
}) => {
  const prefersReduced = useReducedMotion();
  const [error, setError] = useState<string | null>(null);

  const handleCurrencyChange = (nextCurrency: OnboardingCurrency) => {
    const nextAmount = TIER_AMOUNTS[nextCurrency][budgetTier];
    onChange({
      currency: nextCurrency,
      overallBudget: nextAmount,
    });
    setError(null);
  };

  const handleSelectTier = (tier: UnplannedBudgetTier) => {
    onChange({
      budgetTier: tier,
      overallBudget: TIER_AMOUNTS[currency][tier],
    });
    setError(null);
  };

  const handleBudgetInput = (raw: string) => {
    const parsed = raw === '' ? 0 : Math.max(0, Number(raw) || 0);
    const thresholds = TIER_AMOUNTS[currency];
    let inferredTier: UnplannedBudgetTier = 'moderate';
    if (parsed > 0 && parsed <= thresholds.low * 1.35) {
      inferredTier = 'low';
    } else if (parsed >= thresholds.premium * 0.75) {
      inferredTier = 'premium';
    }
    onChange({
      overallBudget: parsed,
      budgetTier: inferredTier,
    });
    setError(null);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!Number.isFinite(overallBudget) || overallBudget <= 0) {
      setError('Please enter an overall travel budget greater than 0.');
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
          Step 1 • Travel Budget
        </div>
        <h2 className="text-2xl sm:text-3xl font-bold text-slate-900 font-display">
          What&apos;s Your Travel Budget?
        </h2>
        <p className="text-sm text-slate-500">
          Tell us how much you want to spend. We&apos;ll find the best experiences within your budget.
        </p>
      </div>

      {error && (
        <AlertBanner variant="danger" onDismiss={() => setError(null)}>
          {error}
        </AlertBanner>
      )}

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Large Formatted Budget Display */}
        <div className="rounded-2xl border border-[#0F5C5C]/25 bg-gradient-to-br from-[#FAFAF8] via-white to-teal-50/45 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-[#0F5C5C]">
              Your Overall Trip Budget
            </p>
            <p className="mt-1 text-3xl sm:text-4xl font-bold text-slate-900 font-display">
              <AnimatedCounter
                value={Math.max(0, overallBudget)}
                formatter={(v) => formatOnboardingCurrency(v, currency)}
              />
            </p>
          </div>
          <Badge variant="primary" className="self-start sm:self-center px-3 py-1">
            {budgetTier === 'low'
              ? 'Low Budget Style'
              : budgetTier === 'premium'
                ? 'Premium Style'
                : 'Moderate Budget Style'}
          </Badge>
        </div>

        {/* Scrolltide-inspired Interactive Indian Rupee Cash Wallet */}
        <IndianRupeeBudgetStack
          totalBudget={overallBudget}
          currency={currency}
          onBudgetChange={(nextTotal) => handleBudgetInput(String(nextTotal))}
          subtitle="Tap ₹50, ₹100, ₹200, or ₹500 notes to stack your spontaneous weekend budget"
        />

        {/* 3 Preset Tier Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
          {TIER_META.map((item) => {
            const selected = budgetTier === item.tier;
            const suggested = TIER_AMOUNTS[currency][item.tier];

            return (
              <motion.button
                key={item.tier}
                type="button"
                whileTap={prefersReduced ? undefined : { scale: 0.97 }}
                onClick={() => handleSelectTier(item.tier)}
                className={`rounded-2xl border p-4 text-left transition-all cursor-pointer flex flex-col justify-between gap-3 ${
                  selected
                    ? 'border-[#0F5C5C] bg-teal-50/60 ring-2 ring-[#0D9488]/20 shadow-xs'
                    : 'border-[#E7E5E0] bg-white hover:bg-[#FAFAF8] hover:border-slate-300'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <div
                    className={`flex h-10 w-10 items-center justify-center rounded-xl ${
                      selected
                        ? 'bg-[#0F5C5C] text-white'
                        : 'bg-[#F7F6F2] text-slate-600'
                    }`}
                  >
                    {item.icon}
                  </div>
                  <span className="text-sm font-bold text-slate-900">
                    {formatOnboardingCurrency(suggested, currency)}
                  </span>
                </div>

                <div>
                  <p
                    className={`text-sm font-semibold ${
                      selected ? 'text-[#0F5C5C]' : 'text-slate-900'
                    }`}
                  >
                    {item.label}
                  </p>
                  <p className="mt-0.5 text-xs text-slate-500 leading-relaxed">
                    {item.tagline}
                  </p>
                </div>
              </motion.button>
            );
          })}
        </div>

        {/* Currency Selector + Custom Overall Budget Input */}
        <div className="grid grid-cols-1 sm:grid-cols-12 gap-3.5 items-end">
          <div className="sm:col-span-4">
            <Select
              label="Currency"
              value={currency}
              onChange={(e) =>
                handleCurrencyChange(e.target.value as OnboardingCurrency)
              }
              options={CURRENCY_OPTIONS}
            />
          </div>
          <div className="sm:col-span-8">
            <Input
              label={`Custom Overall Budget (${currency})`}
              type="number"
              min={0}
              step={currency === 'INR' ? 500 : 25}
              value={overallBudget || ''}
              onChange={(e) => handleBudgetInput(e.target.value)}
              placeholder={currency === 'INR' ? 'e.g., 18000' : 'e.g., 600'}
              hint="We'll automatically estimate transport, stays, and food for every recommended destination."
            />
          </div>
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
