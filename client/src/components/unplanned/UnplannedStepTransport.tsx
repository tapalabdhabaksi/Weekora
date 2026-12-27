import React, { useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import {
  ArrowLeft,
  ArrowRight,
  Bike,
  Bus,
  Car,
  CarTaxiFront,
  Check,
  Plane,
  Route,
  Train,
  TramFront,
  Users,
} from 'lucide-react';
import { TRAVEL_METHODS } from '../../services/unplannedData';
import { AlertBanner, Badge, Button, Card, type BadgeVariant } from '../ui';
import { StaggerContainer, StaggerItem } from '../ui/motion';

export interface UnplannedStepTransportProps {
  travelMethods: string[];
  onChange: (methods: string[]) => void;
  onBack: () => void;
  onNext: () => void;
}

const ANY_OPTION_TITLE = 'Any Available Option';

function TransportIcon({ iconName }: { iconName: string }) {
  const cls = 'h-5 w-5';
  switch (iconName) {
    case 'Bike':
      return <Bike className={cls} />;
    case 'Car':
      return <Car className={cls} />;
    case 'Bus':
      return <Bus className={cls} />;
    case 'Train':
      return <Train className={cls} />;
    case 'Plane':
      return <Plane className={cls} />;
    case 'Users':
      return <Users className={cls} />;
    case 'CarTaxiFront':
      return <CarTaxiFront className={cls} />;
    case 'TramFront':
      return <TramFront className={cls} />;
    default:
      return <Route className={cls} />;
  }
}

function getCostHint(costFactor: number, id: string): { label: string; variant: BadgeVariant } {
  if (id === 'any-available') return { label: 'Flexible Mix', variant: 'primary' };
  if (id === 'flight') return { label: 'Fastest', variant: 'accent' };
  if (costFactor <= 0.65) return { label: 'Budget-friendly', variant: 'success' };
  if (costFactor <= 1.0) return { label: 'Balanced', variant: 'info' };
  return { label: 'Comfort / Premium', variant: 'warning' };
}

export const UnplannedStepTransport: React.FC<UnplannedStepTransportProps> = ({
  travelMethods,
  onChange,
  onBack,
  onNext,
}) => {
  const prefersReduced = useReducedMotion();
  const [error, setError] = useState<string | null>(null);

  const toggleMethod = (title: string) => {
    if (title === ANY_OPTION_TITLE) {
      const hasAny = travelMethods.includes(ANY_OPTION_TITLE);
      onChange(hasAny ? [] : [ANY_OPTION_TITLE]);
      setError(null);
      return;
    }

    const withoutAny = travelMethods.filter((m) => m !== ANY_OPTION_TITLE);
    const exists = withoutAny.includes(title);
    const next = exists
      ? withoutAny.filter((m) => m !== title)
      : [...withoutAny, title];
    onChange(next);
    if (next.length > 0) setError(null);
  };

  const handleContinue = () => {
    if (travelMethods.length === 0) {
      setError('Please select at least one travel method to continue.');
      return;
    }
    setError(null);
    onNext();
  };

  return (
    <Card padding="lg" className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="space-y-1.5">
          <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-[#0F5C5C]">
            <Route className="h-4 w-4" />
            Step 4 • Transport Mode
          </div>
          <h2 className="text-2xl sm:text-3xl font-bold text-slate-900 font-display">
            How Would You Like to Travel?
          </h2>
          <p className="text-sm text-slate-500">
            Select one or more preferred travel modes. This helps us estimate realistic transport costs.
          </p>
        </div>

        <Badge variant={travelMethods.length > 0 ? 'primary' : 'default'} className="px-3 py-1">
          {travelMethods.length} Selected
        </Badge>
      </div>

      {error && (
        <AlertBanner variant="danger" onDismiss={() => setError(null)}>
          {error}
        </AlertBanner>
      )}

      <StaggerContainer className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
        {TRAVEL_METHODS.map((method) => {
          const selected = travelMethods.includes(method.title);
          const hint = getCostHint(method.costFactor, method.id);

          return (
            <StaggerItem key={method.id}>
              <motion.button
                type="button"
                whileTap={prefersReduced ? undefined : { scale: 0.97 }}
                onClick={() => toggleMethod(method.title)}
                aria-pressed={selected}
                className={`w-full h-full rounded-2xl border p-4 text-left transition-all cursor-pointer flex flex-col justify-between gap-3 ${
                  selected
                    ? 'border-[#0F5C5C] bg-teal-50/60 ring-2 ring-[#0D9488]/20 shadow-xs'
                    : 'border-[#E7E5E0] bg-white hover:bg-[#FAFAF8] hover:border-slate-300'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div
                    className={`flex h-10 w-10 items-center justify-center rounded-xl ${
                      selected
                        ? 'bg-[#0F5C5C] text-white'
                        : 'bg-[#F7F6F2] text-slate-600'
                    }`}
                  >
                    <TransportIcon iconName={method.icon} />
                  </div>
                  <div className="flex items-center gap-1.5">
                    <Badge variant={hint.variant}>{hint.label}</Badge>
                    {selected && (
                      <span className="flex h-5 w-5 items-center justify-center rounded-full bg-[#0F5C5C] text-white">
                        <Check className="h-3 w-3" />
                      </span>
                    )}
                  </div>
                </div>

                <div>
                  <p
                    className={`text-sm font-semibold ${
                      selected ? 'text-[#0F5C5C]' : 'text-slate-900'
                    }`}
                  >
                    {method.title}
                  </p>
                  <p className="mt-0.5 text-xs text-slate-500 leading-relaxed">
                    {method.description}
                  </p>
                </div>
              </motion.button>
            </StaggerItem>
          );
        })}
      </StaggerContainer>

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
          onClick={handleContinue}
          rightIcon={<ArrowRight className="h-4 w-4" />}
        >
          Next: Starting Location
        </Button>
      </div>
    </Card>
  );
};
