import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  MapPin,
  Sparkles,
  Star,
  Utensils,
} from 'lucide-react';
import {
  getDestinationCatalogEntry,
  type ItineraryStop,
  type UnplannedRestaurantOption,
} from '../../services/unplannedData';
import {
  formatOnboardingCurrency,
  type OnboardingCurrency,
} from '../../services/onboardingData';
import { Badge, Button, Card } from '../ui';
import {
  CoverFlowCarousel,
  defaultDishes,
  type CarouselItem,
} from '../ui/3-d-coverflow-carousel';

export interface UnplannedStepFoodProps {
  stops: ItineraryStop[];
  currency: OnboardingCurrency;
  selectedRestaurants: Record<string, UnplannedRestaurantOption[]>;
  onToggleRestaurant: (stopId: string, restaurant: UnplannedRestaurantOption) => void;
  onBack: () => void;
  onNext: () => void;
}

export const UnplannedStepFood: React.FC<UnplannedStepFoodProps> = ({
  stops,
  currency,
  selectedRestaurants,
  onToggleRestaurant,
  onBack,
  onNext,
}) => {
  const [activeStopId, setActiveStopId] = useState<string>('all');

  const visibleStops = useMemo(() => {
    if (activeStopId === 'all') return stops;
    const match = stops.find((s) => s.id === activeStopId);
    return match ? [match] : stops;
  }, [stops, activeStopId]);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="space-y-1.5">
        <div className="inline-flex items-center gap-1.5 rounded-full bg-amber-50 border border-amber-200 px-3 py-1 text-xs font-semibold text-amber-800 uppercase tracking-wider">
          <Utensils className="h-3.5 w-3.5" />
          STEP 9 • FOOD &amp; DINING
        </div>
        <h2 className="text-2xl sm:text-3xl font-bold text-slate-900 font-display">
          Discover Restaurants &amp; Local Food
        </h2>
        <p className="text-sm text-slate-600 max-w-2xl">
          Explore signature local dishes and shortlist favorite eateries for each destination stop.
          Multi-select as many restaurants as you like.
        </p>
      </div>

      {/* Per-Stop Switcher Pills */}
      {stops.length > 1 && (
        <div className="flex flex-wrap items-center gap-2 rounded-2xl border border-[#E7E5E0] bg-white p-2">
          <button
            type="button"
            onClick={() => setActiveStopId('all')}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold cursor-pointer transition-colors ${
              activeStopId === 'all'
                ? 'bg-[#0F5C5C] text-white'
                : 'text-slate-600 hover:bg-[#FAFAF8]'
            }`}
          >
            All Stops ({stops.length})
          </button>
          {stops.map((stop, idx) => {
            const count = (selectedRestaurants[stop.id] ?? []).length;
            const isActive = activeStopId === stop.id;
            return (
              <button
                key={stop.id}
                type="button"
                onClick={() => setActiveStopId(stop.id)}
                className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-semibold cursor-pointer transition-colors ${
                  isActive
                    ? 'bg-[#0F5C5C] text-white'
                    : 'text-slate-700 hover:bg-[#FAFAF8]'
                }`}
              >
                <span>
                  {idx + 1}. {stop.name}
                </span>
                <span
                  className={`rounded-full px-1.5 py-0.5 text-[10px] ${
                    isActive
                      ? 'bg-white/20 text-white'
                      : count > 0
                        ? 'bg-amber-100 text-amber-800'
                        : 'bg-slate-100 text-slate-500'
                  }`}
                >
                  {count}
                </span>
              </button>
            );
          })}
        </div>
      )}

      {/* Per-Stop Food & Restaurants Sections */}
      <div className="space-y-6">
        {visibleStops.map((stop) => {
          const entry = getDestinationCatalogEntry(stop.destinationId || stop.name);
          const pickedRestaurants = selectedRestaurants[stop.id] ?? [];
          const pickedIds = new Set(pickedRestaurants.map((r) => r.id));

          return (
            <Card key={stop.id} className="space-y-6">
              {/* Stop Header */}
              <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-[#ECE9E1]">
                <div className="flex items-center gap-3">
                  <img
                    src={stop.imageUrl}
                    alt={stop.name}
                    className="h-12 w-12 rounded-xl object-cover border border-[#E7E5E0]"
                  />
                  <div>
                    <h3 className="text-lg font-bold text-slate-900 font-display">{stop.name}</h3>
                    <p className="text-xs text-slate-500 flex items-center gap-1">
                      <MapPin className="h-3 w-3 text-[#D97706]" />
                      {stop.location}
                    </p>
                  </div>
                </div>
                <Badge variant={pickedRestaurants.length > 0 ? 'accent' : 'default'}>
                  {pickedRestaurants.length}{' '}
                  {pickedRestaurants.length === 1 ? 'Restaurant' : 'Restaurants'} Selected
                </Badge>
              </div>

              {/* Popular Local Foods Showcase Strip */}
              <div>
                <h4 className="text-xs font-bold uppercase tracking-wider text-amber-900 flex items-center gap-1.5 mb-2.5">
                  <Sparkles className="h-3.5 w-3.5 text-[#D97706]" />
                  Popular Local Foods in {stop.name}
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
                  {entry.localFoods.map((food) => (
                    <div
                      key={food.name}
                      className="rounded-xl border border-amber-200/80 bg-amber-50/45 px-3.5 py-2.5"
                    >
                      <p className="text-xs font-bold text-amber-950">{food.name}</p>
                      <p className="text-[11px] text-amber-800/85 mt-0.5 leading-snug">
                        {food.description}
                      </p>
                    </div>
                  ))}
                </div>
              </div>

              {/* 3D CoverFlow Signature Food & Dining Carousel */}
              {(() => {
                const restaurantItems: CarouselItem[] = entry.restaurants.map((r) => {
                  const isSelected = pickedIds.has(r.id);
                  return {
                    id: r.id,
                    tag: isSelected ? '#Selected' : '#Recommended',
                    titleLine1: r.name,
                    titleLine2: `– ${r.cuisine}`,
                    desc: r.description,
                    img: r.imageUrl,
                    ctaText: isSelected ? 'Selected ✓' : 'Select Restaurant',
                  };
                });

                const carouselItems: CarouselItem[] =
                  restaurantItems.length >= 5
                    ? restaurantItems
                    : [
                        ...restaurantItems,
                        ...defaultDishes.slice(0, 5 - restaurantItems.length),
                      ];

                return (
                  <div className="relative w-full overflow-hidden rounded-[20px] border border-[var(--gw-border,#E7E5E0)]">
                    <CoverFlowCarousel
                      sectionLabel={`SIGNATURE FOOD & DINING · ${stop.name.toUpperCase()}`}
                      items={carouselItems}
                      onCtaClick={(clickedItem) => {
                        const matched = entry.restaurants.find(
                          (r) =>
                            r.id === clickedItem.id ||
                            r.name === clickedItem.titleLine1
                        );
                        if (matched) {
                          onToggleRestaurant(stop.id, matched);
                        }
                      }}
                    />
                  </div>
                );
              })()}

              {/* Restaurant Recommendations Grid */}
              <div className="space-y-3 pt-2 border-t border-[#ECE9E1]">
                <div className="flex items-center justify-between gap-2">
                  <h4 className="text-sm font-bold text-slate-900 font-display flex items-center gap-2">
                    <Utensils className="h-4 w-4 text-[#0F5C5C]" />
                    Restaurant Recommendations
                  </h4>
                  <span className="text-xs text-slate-500">Multi-select enabled</span>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {entry.restaurants.map((rest) => {
                    const added = pickedIds.has(rest.id);
                    return (
                      <div
                        key={rest.id}
                        className={`rounded-2xl border overflow-hidden flex flex-col justify-between bg-white transition-all ${
                          added
                            ? 'border-[#D97706] ring-2 ring-amber-500/20'
                            : 'border-[#E7E5E0] hover:border-amber-300'
                        }`}
                      >
                        <div>
                          <div className="relative h-32 w-full bg-slate-100">
                            <img
                              src={rest.imageUrl}
                              alt={rest.name}
                              loading="lazy"
                              className="h-full w-full object-cover"
                            />
                            <span className="absolute top-2.5 left-2.5 rounded-full bg-white/95 px-2.5 py-0.5 text-[10px] font-semibold text-amber-800">
                              {rest.cuisine}
                            </span>
                            <span className="absolute top-2.5 right-2.5 inline-flex items-center gap-0.5 rounded-full bg-slate-900/80 px-2 py-0.5 text-[10px] font-semibold text-amber-300">
                              <Star className="h-2.5 w-2.5 fill-amber-300" />
                              {rest.rating.toFixed(1)}
                            </span>
                          </div>
                          <div className="p-3.5 space-y-1">
                            <h5 className="text-sm font-bold text-slate-900">{rest.name}</h5>
                            <p className="text-[11px] text-slate-500 flex items-center gap-1">
                              <MapPin className="h-3 w-3 shrink-0" />
                              {rest.location}
                            </p>
                            <p className="text-xs text-slate-600 line-clamp-2">
                              {rest.description}
                            </p>
                          </div>
                        </div>

                        <div className="px-3.5 py-2.5 border-t border-[#F1EFE9] bg-[#FAFAF8] flex items-center justify-between gap-2">
                          <div>
                            <p className="text-sm font-bold text-slate-900">
                              {formatOnboardingCurrency(rest.estimatedPrice, currency)}
                            </p>
                            <p className="text-[10px] text-slate-400">est. per person</p>
                          </div>
                          <Button
                            size="sm"
                            variant={added ? 'secondary' : 'outline'}
                            onClick={() => onToggleRestaurant(stop.id, rest)}
                            leftIcon={added ? <Check className="h-3.5 w-3.5" /> : undefined}
                          >
                            {added ? 'Added' : 'Select'}
                          </Button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </Card>
          );
        })}
      </div>

      {/* Footer Navigation */}
      <div className="pt-4 border-t border-[#E7E5E0] flex items-center justify-between gap-3">
        <Button variant="outline" onClick={onBack} leftIcon={<ArrowLeft className="h-4 w-4" />}>
          Back
        </Button>
        <Button onClick={onNext} rightIcon={<ArrowRight className="h-4 w-4" />}>
          Next: Weather Preview
        </Button>
      </div>
    </div>
  );
};
