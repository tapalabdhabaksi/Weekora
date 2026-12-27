import React, { useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import {
  ArrowLeft,
  ArrowRight,
  Binoculars,
  Calendar,
  Camera,
  Check,
  Compass,
  Footprints,
  Heart,
  Landmark,
  Mountain,
  Sparkles,
  Sun,
  Tent,
  Trees,
  Users,
  Utensils,
  Waves,
} from 'lucide-react';
import { TRAVEL_INTERESTS } from '../../services/unplannedData';
import { AlertBanner, Badge, Button, Card } from '../ui';
import { StaggerContainer, StaggerItem } from '../ui/motion';

export interface UnplannedStepInterestsProps {
  interests: string[];
  onChange: (interests: string[]) => void;
  onBack: () => void;
  onNext: () => void;
}

function InterestIcon({ iconName }: { iconName: string }) {
  const cls = 'h-5 w-5';
  switch (iconName) {
    case 'Compass':
      return <Compass className={cls} />;
    case 'Footprints':
      return <Footprints className={cls} />;
    case 'Mountain':
      return <Mountain className={cls} />;
    case 'Trees':
      return <Trees className={cls} />;
    case 'Waves':
      return <Waves className={cls} />;
    case 'Landmark':
      return <Landmark className={cls} />;
    case 'Sparkles':
      return <Sparkles className={cls} />;
    case 'Binoculars':
      return <Binoculars className={cls} />;
    case 'Camera':
      return <Camera className={cls} />;
    case 'Tent':
      return <Tent className={cls} />;
    case 'Sun':
      return <Sun className={cls} />;
    case 'Utensils':
      return <Utensils className={cls} />;
    case 'Heart':
      return <Heart className={cls} />;
    case 'Users':
      return <Users className={cls} />;
    case 'Calendar':
      return <Calendar className={cls} />;
    default:
      return <Compass className={cls} />;
  }
}

export const UnplannedStepInterests: React.FC<UnplannedStepInterestsProps> = ({
  interests,
  onChange,
  onBack,
  onNext,
}) => {
  const prefersReduced = useReducedMotion();
  const [error, setError] = useState<string | null>(null);

  const toggleInterest = (title: string) => {
    const exists = interests.includes(title);
    const next = exists
      ? interests.filter((item) => item !== title)
      : [...interests, title];
    onChange(next);
    if (next.length > 0) setError(null);
  };

  const handleContinue = () => {
    if (interests.length === 0) {
      setError('Select at least one travel interest so we can match destinations for you.');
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
            <Sparkles className="h-4 w-4" />
            Step 3 • Travel Interests
          </div>
          <h2 className="text-2xl sm:text-3xl font-bold text-slate-900 font-display">
            What Kind of Adventure Are You Looking For?
          </h2>
          <p className="text-sm text-slate-500">
            Pick as many vibes as you like — we&apos;ll rank destinations by how closely they match your interests.
          </p>
        </div>

        <Badge variant={interests.length > 0 ? 'primary' : 'default'} className="px-3 py-1">
          {interests.length} Selected
        </Badge>
      </div>

      {error && (
        <AlertBanner variant="danger" onDismiss={() => setError(null)}>
          {error}
        </AlertBanner>
      )}

      <StaggerContainer className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
        {TRAVEL_INTERESTS.map((item) => {
          const selected = interests.includes(item.title);
          return (
            <StaggerItem key={item.id}>
              <motion.button
                type="button"
                whileTap={prefersReduced ? undefined : { scale: 0.97 }}
                onClick={() => toggleInterest(item.title)}
                aria-pressed={selected}
                className={`w-full h-full rounded-2xl border p-4 text-left transition-all cursor-pointer flex items-start gap-3 ${
                  selected
                    ? 'border-[#0F5C5C] bg-teal-50/60 ring-2 ring-[#0D9488]/20 shadow-xs'
                    : 'border-[#E7E5E0] bg-white hover:bg-[#FAFAF8] hover:border-slate-300'
                }`}
              >
                <div
                  className={`flex h-10 w-10 items-center justify-center rounded-xl shrink-0 transition-colors ${
                    selected
                      ? 'bg-[#0F5C5C] text-white'
                      : 'bg-[#F7F6F2] text-slate-600'
                  }`}
                >
                  <InterestIcon iconName={item.icon} />
                </div>

                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-2">
                    <p
                      className={`text-sm font-semibold ${
                        selected ? 'text-[#0F5C5C]' : 'text-slate-900'
                      }`}
                    >
                      {item.title}
                    </p>
                    {selected && (
                      <span className="flex h-5 w-5 items-center justify-center rounded-full bg-[#0F5C5C] text-white shrink-0">
                        <Check className="h-3 w-3" />
                      </span>
                    )}
                  </div>
                  <p className="mt-0.5 text-xs text-slate-500 leading-relaxed">
                    {item.description}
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
          Next: Travel Style
        </Button>
      </div>
    </Card>
  );
};
