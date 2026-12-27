import React, { useMemo, useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Compass,
  ImageOff,
  MapPin,
  Plus,
  Star,
} from 'lucide-react';
import {
  formatOnboardingCurrency,
  getExploreItemsForDestination,
  ONBOARDING_EXPLORE_CATEGORIES,
  type OnboardingCurrency,
  type OnboardingExploreCategory,
  type OnboardingExploreItem,
} from '../../services/onboardingData';
import { Badge, Button, Card } from '../ui';
import { StaggerContainer, StaggerItem } from '../ui/motion';

export interface StepExploreProps {
  destination: string;
  currency: OnboardingCurrency;
  selectedItems: OnboardingExploreItem[];
  onToggleItem: (item: OnboardingExploreItem) => void;
  onBack: () => void;
  onNext: () => void;
}

function ExploreThumbnail({ src, alt }: { src: string; alt: string }) {
  const [failed, setFailed] = useState(false);

  if (!src || failed) {
    return (
      <div className="h-36 w-full rounded-xl bg-gradient-to-br from-teal-50 via-[#F7F6F2] to-amber-50/70 border border-[#E7E5E0] flex flex-col items-center justify-center text-slate-400">
        <ImageOff className="h-5 w-5 mb-1 opacity-60" />
        <span className="text-[11px] font-medium">Preview</span>
      </div>
    );
  }

  return (
    <div className="h-36 w-full overflow-hidden rounded-xl border border-[#E7E5E0] bg-slate-100">
      <img
        src={src}
        alt={alt}
        loading="lazy"
        onError={() => setFailed(true)}
        className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
      />
    </div>
  );
}

export const StepExplore: React.FC<StepExploreProps> = ({
  destination,
  currency,
  selectedItems,
  onToggleItem,
  onBack,
  onNext,
}) => {
  const prefersReduced = useReducedMotion();
  const [activeCategory, setActiveCategory] = useState<
    'All' | OnboardingExploreCategory
  >('All');

  const allItems = useMemo(
    () => getExploreItemsForDestination(destination),
    [destination]
  );

  const filteredItems = useMemo(() => {
    if (activeCategory === 'All') return allItems;
    return allItems.filter((item) => item.category === activeCategory);
  }, [allItems, activeCategory]);

  const selectedIds = useMemo(
    () => new Set(selectedItems.map((i) => i.id)),
    [selectedItems]
  );

  const selectedHotelsCount = selectedItems.filter((i) => i.isHotel).length;
  const selectedPlacesCount = selectedItems.length - selectedHotelsCount;

  return (
    <Card padding="lg" className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="space-y-1.5">
          <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-[#0F5C5C]">
            <Compass className="h-4 w-4" />
            Step 4 of 6 • Explore {destination || 'Destination'}
          </div>
          <h2 className="text-2xl sm:text-3xl font-bold text-slate-900 font-display">
            Pick places &amp; stays for {destination || 'your trip'}
          </h2>
          <p className="text-sm text-slate-500">
            Select attractions, dining spots, and hotels you want to include in your weekend plan.
          </p>
        </div>

        {/* Selected Items Counter Bar */}
        <div className="rounded-xl border border-[#0F5C5C]/25 bg-teal-50/50 px-3.5 py-2 flex items-center gap-2.5 text-xs">
          <span className="font-semibold text-[#0F5C5C]">
            {selectedItems.length} Selected
          </span>
          <span className="text-slate-300">|</span>
          <span className="text-slate-600">
            {selectedPlacesCount} places • {selectedHotelsCount} hotels
          </span>
        </div>
      </div>

      {/* Category Filter Pills */}
      <div className="flex flex-wrap gap-2">
        {(['All', ...ONBOARDING_EXPLORE_CATEGORIES] as const).map((cat) => {
          const active = activeCategory === cat;
          return (
            <motion.button
              key={cat}
              type="button"
              whileTap={prefersReduced ? undefined : { scale: 0.95 }}
              onClick={() => setActiveCategory(cat)}
              className={`rounded-full border px-3.5 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                active
                  ? 'border-[#0F5C5C] bg-[#0F5C5C] text-white shadow-xs'
                  : 'border-[#E2DFD7] bg-white text-slate-700 hover:bg-[#F7F6F2]'
              }`}
            >
              {cat}
            </motion.button>
          );
        })}
      </div>

      {/* Explore Cards Grid */}
      <StaggerContainer
        key={`${destination}-${activeCategory}`}
        className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4"
      >
        {filteredItems.map((item) => {
          const isSelected = selectedIds.has(item.id);
          return (
            <StaggerItem key={item.id}>
              <Card
                interactive
                padding="sm"
                className={`group h-full flex flex-col justify-between gap-3 transition-all ${
                  isSelected
                    ? 'border-[#0F5C5C] bg-teal-50/25 ring-2 ring-[#0D9488]/20'
                    : ''
                }`}
              >
                <div className="space-y-2.5">
                  <ExploreThumbnail src={item.imageUrl} alt={item.name} />

                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <h3 className="text-sm font-semibold text-slate-900 leading-snug">
                        {item.name}
                      </h3>
                      <p className="mt-0.5 text-xs text-slate-500 flex items-center gap-1">
                        <MapPin className="h-3 w-3 shrink-0" />
                        <span className="line-clamp-1">{item.location}</span>
                      </p>
                    </div>
                    <span className="inline-flex items-center gap-1 rounded-lg bg-amber-50 border border-amber-200 px-2 py-0.5 text-xs font-semibold text-amber-800 shrink-0">
                      <Star className="h-3 w-3 fill-amber-500 text-amber-500" />
                      {item.rating.toFixed(1)}
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-1.5">
                    <Badge variant={item.isHotel ? 'accent' : 'primary'}>
                      {item.category}
                    </Badge>
                    <span className="text-xs font-semibold text-slate-800">
                      {formatOnboardingCurrency(item.estimatedPrice, currency)}
                      {item.isHotel ? '/night' : ''}
                    </span>
                  </div>

                  <p className="text-xs text-slate-600 leading-relaxed line-clamp-2">
                    {item.description}
                  </p>
                </div>

                <div className="pt-2 border-t border-[#E7E5E0]">
                  <motion.div whileTap={prefersReduced ? undefined : { scale: 0.95 }}>
                    <Button
                      type="button"
                      size="sm"
                      variant={isSelected ? 'primary' : 'outline'}
                      className="w-full"
                      onClick={() => onToggleItem(item)}
                      leftIcon={
                        isSelected ? (
                          <Check className="h-3.5 w-3.5" />
                        ) : (
                          <Plus className="h-3.5 w-3.5" />
                        )
                      }
                    >
                      {isSelected ? 'Added to Trip' : 'Select'}
                    </Button>
                  </motion.div>
                </div>
              </Card>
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
          onClick={onNext}
          rightIcon={<ArrowRight className="h-4 w-4" />}
        >
          Next: Weather Preview
        </Button>
      </div>
    </Card>
  );
};
