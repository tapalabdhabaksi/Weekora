import React, { useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import {
  ArrowLeft,
  ArrowRight,
  Heart,
  Minus,
  Plus,
  User,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import type { OnboardingGroupType } from '../../services/onboardingData';
import { Badge, Button, Card, Input } from '../ui';

export interface UnplannedStepMembersProps {
  groupType: OnboardingGroupType;
  adults: number;
  children: number;
  memberNames: string[];
  onChange: (patch: {
    groupType?: OnboardingGroupType;
    adults?: number;
    children?: number;
    memberNames?: string[];
  }) => void;
  onBack: () => void;
  onNext: () => void;
}

const GROUP_OPTIONS: Array<{
  type: OnboardingGroupType;
  description: string;
  defaultAdults: number;
  defaultChildren: number;
  icon: React.ReactNode;
}> = [
  {
    type: 'Solo',
    description: 'Just you',
    defaultAdults: 1,
    defaultChildren: 0,
    icon: <User className="h-5 w-5" />,
  },
  {
    type: 'Couple',
    description: '2 adults',
    defaultAdults: 2,
    defaultChildren: 0,
    icon: <Heart className="h-5 w-5" />,
  },
  {
    type: 'Family',
    description: 'Adults + kids',
    defaultAdults: 2,
    defaultChildren: 2,
    icon: <Users className="h-5 w-5" />,
  },
  {
    type: 'Friends',
    description: 'Weekend squad',
    defaultAdults: 4,
    defaultChildren: 0,
    icon: <Users className="h-5 w-5" />,
  },
  {
    type: 'Custom Group',
    description: 'Any size',
    defaultAdults: 5,
    defaultChildren: 0,
    icon: <UserPlus className="h-5 w-5" />,
  },
];

export const UnplannedStepMembers: React.FC<UnplannedStepMembersProps> = ({
  groupType,
  adults,
  children,
  memberNames,
  onChange,
  onBack,
  onNext,
}) => {
  const prefersReduced = useReducedMotion();
  const [nameInput, setNameInput] = useState('');

  const totalTravelers = Math.max(1, adults) + Math.max(0, children);

  const handleSelectGroup = (opt: (typeof GROUP_OPTIONS)[number]) => {
    onChange({
      groupType: opt.type,
      adults: opt.defaultAdults,
      children: opt.defaultChildren,
    });
  };

  const handleAddName = () => {
    const clean = nameInput.trim();
    if (!clean) return;
    if (memberNames.some((n) => n.toLowerCase() === clean.toLowerCase())) {
      setNameInput('');
      return;
    }
    onChange({ memberNames: [...memberNames, clean] });
    setNameInput('');
  };

  const handleRemoveName = (index: number) => {
    onChange({
      memberNames: memberNames.filter((_, i) => i !== index),
    });
  };

  return (
    <Card padding="lg" className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="space-y-1.5">
          <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-[#0F5C5C]">
            <Users className="h-4 w-4" />
            Step 2 • Travel Group
          </div>
          <h2 className="text-2xl sm:text-3xl font-bold text-slate-900 font-display">
            Who&apos;s Joining Your Adventure?
          </h2>
          <p className="text-sm text-slate-500">
            We&apos;ll tailor room counts, per-person budgets, and group-friendly recommendations.
          </p>
        </div>

        <Badge variant="primary" className="px-3 py-1 text-xs">
          {totalTravelers} {totalTravelers === 1 ? 'Traveler' : 'Travelers'}
        </Badge>
      </div>

      {/* Group Type Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
        {GROUP_OPTIONS.map((opt) => {
          const selected = groupType === opt.type;
          return (
            <motion.button
              key={opt.type}
              type="button"
              whileTap={prefersReduced ? undefined : { scale: 0.96 }}
              onClick={() => handleSelectGroup(opt)}
              className={`rounded-2xl border p-3.5 text-left transition-all cursor-pointer flex flex-col gap-2 ${
                selected
                  ? 'border-[#0F5C5C] bg-teal-50/60 ring-2 ring-[#0D9488]/20'
                  : 'border-[#E7E5E0] bg-white hover:bg-[#FAFAF8]'
              }`}
            >
              <div
                className={`flex h-9 w-9 items-center justify-center rounded-xl ${
                  selected
                    ? 'bg-[#0F5C5C] text-white'
                    : 'bg-[#F7F6F2] text-slate-600'
                }`}
              >
                {opt.icon}
              </div>
              <div>
                <p
                  className={`text-sm font-semibold ${
                    selected ? 'text-[#0F5C5C]' : 'text-slate-900'
                  }`}
                >
                  {opt.type}
                </p>
                <p className="text-[11px] text-slate-500">{opt.description}</p>
              </div>
            </motion.button>
          );
        })}
      </div>

      {/* Adults & Children Steppers */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
        <div className="rounded-xl border border-[#E7E5E0] bg-[#FAFAF8] p-4 flex items-center justify-between gap-3">
          <div>
            <p className="text-sm font-semibold text-slate-900">Adults</p>
            <p className="text-xs text-slate-500">Min 1</p>
          </div>
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              disabled={adults <= 1}
              onClick={() => onChange({ adults: Math.max(1, adults - 1) })}
              aria-label="Decrease adults"
              className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#E2DFD7] bg-white text-slate-700 hover:bg-slate-50 disabled:opacity-40 cursor-pointer"
            >
              <Minus className="h-4 w-4" />
            </button>
            <span className="w-6 text-center text-base font-bold text-slate-900">
              {adults}
            </span>
            <button
              type="button"
              onClick={() => onChange({ adults: Math.min(30, adults + 1) })}
              aria-label="Increase adults"
              className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#E2DFD7] bg-white text-slate-700 hover:bg-slate-50 cursor-pointer"
            >
              <Plus className="h-4 w-4" />
            </button>
          </div>
        </div>

        <div className="rounded-xl border border-[#E7E5E0] bg-[#FAFAF8] p-4 flex items-center justify-between gap-3">
          <div>
            <p className="text-sm font-semibold text-slate-900">Children</p>
            <p className="text-xs text-slate-500">Ages 0–12</p>
          </div>
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              disabled={children <= 0}
              onClick={() => onChange({ children: Math.max(0, children - 1) })}
              aria-label="Decrease children"
              className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#E2DFD7] bg-white text-slate-700 hover:bg-slate-50 disabled:opacity-40 cursor-pointer"
            >
              <Minus className="h-4 w-4" />
            </button>
            <span className="w-6 text-center text-base font-bold text-slate-900">
              {children}
            </span>
            <button
              type="button"
              onClick={() => onChange({ children: Math.min(20, children + 1) })}
              aria-label="Increase children"
              className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#E2DFD7] bg-white text-slate-700 hover:bg-slate-50 cursor-pointer"
            >
              <Plus className="h-4 w-4" />
            </button>
          </div>
        </div>

        <div className="rounded-xl border border-[#0F5C5C]/30 bg-teal-50/40 p-4 flex flex-col justify-center">
          <p className="text-xs font-medium text-[#0F5C5C]">Total Travelers</p>
          <p className="text-2xl font-bold text-slate-900 font-display">
            {totalTravelers}{' '}
            <span className="text-sm font-normal text-slate-600">
              {totalTravelers === 1 ? 'person' : 'people'}
            </span>
          </p>
        </div>
      </div>

      {/* Optional Member Names */}
      <div className="space-y-3 pt-1">
        <div className="flex items-end gap-2.5">
          <div className="flex-1">
            <Input
              label="Member Names (optional)"
              value={nameInput}
              onChange={(e) => setNameInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  handleAddName();
                }
              }}
              placeholder="e.g., Aarav, Priya, Rohan"
            />
          </div>
          <Button
            type="button"
            variant="outline"
            onClick={handleAddName}
            leftIcon={<Plus className="h-4 w-4" />}
          >
            Add
          </Button>
        </div>

        {memberNames.length > 0 && (
          <div className="flex flex-wrap gap-2">
            <AnimatePresence initial={false}>
              {memberNames.map((name, idx) => (
                <motion.span
                  key={`${name}-${idx}`}
                  initial={prefersReduced ? { opacity: 1 } : { opacity: 0, scale: 0.85 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.85 }}
                  className="inline-flex items-center"
                >
                  <Badge variant="primary" className="pl-3 pr-1.5 py-1 text-xs">
                    {name}
                    <button
                      type="button"
                      onClick={() => handleRemoveName(idx)}
                      aria-label={`Remove ${name}`}
                      className="rounded-full p-0.5 hover:bg-teal-200/60 cursor-pointer"
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </Badge>
                </motion.span>
              ))}
            </AnimatePresence>
          </div>
        )}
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
          type="button"
          size="lg"
          onClick={onNext}
          rightIcon={<ArrowRight className="h-4 w-4" />}
        >
          Next: Interests
        </Button>
      </div>
    </Card>
  );
};
