import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  BedDouble,
  Check,
  MapPin,
  Sparkles,
  Star,
  Utensils,
} from 'lucide-react';
import {
  ACCOMMODATION_CATEGORIES,
  getDestinationCatalogEntry,
  type AccommodationCategory,
  type ItineraryStop,
  type UnplannedHotelOption,
  type UnplannedRestaurantOption,
} from '../../services/unplannedData';
import {
  formatOnboardingCurrency,
  type OnboardingCurrency,
} from '../../services/onboardingData';
import { Badge, Button, Card } from '../ui';

export interface UnplannedStepStaysFoodProps {
  stops: ItineraryStop[];
  currency: OnboardingCurrency;
  selectedHotels: Record<string, UnplannedHotelOption | null>;
  selectedRestaurants: Record<string, UnplannedRestaurantOption[]>;
  skippedHotels: Record<string, boolean>;
  onSelectHotel: (stopId: string, hotel: UnplannedHotelOption | null) => void;
  onSkipHotel: (stopId: string, skipped: boolean) => void;
  onToggleRestaurant: (stopId: string, restaurant: UnplannedRestaurantOption) => void;
  onBack: () => void;
  onNext: () => void;
}

export const UnplannedStepStaysFood: React.FC<UnplannedStepStaysFoodProps> = ({
  stops,
  currency,
  selectedHotels,
  selectedRestaurants,
  skippedHotels,
  onSelectHotel,
  onSkipHotel,
  onToggleRestaurant,
  onBack,
  onNext,
}) => {
  const [activeStopId, setActiveStopId] = useState<string>('all');
  const [hotelCategoryByStop, setHotelCategoryByStop] = useState<
    Record<string, 'All' | AccommodationCategory>
  >({});

  const visibleStops = useMemo(() => {
    if (activeStopId === 'all') return stops;
    const match = stops.find((s) => s.id === activeStopId);
    return match ? [match] : stops;
  }, [stops, activeStopId]);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="space-y-1.5">
        <div className="inline-flex items-center gap-1.5 rounded-full bg-amber-50 border border-amber-200 px-3 py-1 text-xs font-semibold text-amber-800">
          <Sparkles className="h-3.5 w-3.5" />
          Curated Stays & Local Flavors
        </div>
        <h2 className="text-2xl sm:text-3xl font-bold text-slate-900 font-display">
          Make Your Stay Amazing
        </h2>
        <p className="text-sm text-slate-600 max-w-2xl">
          Pick hotels, favorite restaurants, and discover signature local foods for each stop in
          your journey. All prices and ratings are illustrative mock estimates.
        </p>
      </div>

      {/* Quick Stop Switcher (when multiple stops) */}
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
            const hasHotel = Boolean(selectedHotels[stop.id]) || Boolean(skippedHotels[stop.id]);
            const restCount = (selectedRestaurants[stop.id] ?? []).length;
            return (
              <button
                key={stop.id}
                type="button"
                onClick={() => setActiveStopId(stop.id)}
                className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-semibold cursor-pointer transition-colors ${
                  activeStopId === stop.id
                    ? 'bg-[#0F5C5C] text-white'
                    : 'text-slate-700 hover:bg-[#FAFAF8]'
                }`}
              >
                <span>
                  {idx + 1}. {stop.name}
                </span>
                {(hasHotel || restCount > 0) && (
                  <span
                    className={`rounded-full px-1.5 py-0.5 text-[10px] ${
                      activeStopId === stop.id
                        ? 'bg-white/20 text-white'
                        : 'bg-teal-50 text-[#0F5C5C]'
                    }`}
                  >
                    {restCount > 0 ? `${restCount} food` : 'stay set'}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      )}

      {/* Per-Destination Sections */}
      <div className="space-y-8">
        {visibleStops.map((stop) => {
          const entry = getDestinationCatalogEntry(stop.destinationId || stop.name);
          const selectedHotel = selectedHotels[stop.id] ?? null;
          const isSkipped = Boolean(skippedHotels[stop.id]);
          const pickedRestaurants = selectedRestaurants[stop.id] ?? [];
          const pickedRestIds = new Set(pickedRestaurants.map((r) => r.id));
          const activeCategory = hotelCategoryByStop[stop.id] ?? 'All';

          const filteredHotels =
            activeCategory === 'All'
              ? entry.hotels
              : entry.hotels.filter((h) => h.category === activeCategory);

          return (
            <Card key={stop.id} className="space-y-6">
              {/* Stop Banner */}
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
                      <MapPin className="h-3 w-3 text-[#0F5C5C]" />
                      {stop.location} • {stop.nights}{' '}
                      {stop.nights === 1 ? 'Night' : 'Nights'}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <Badge variant={selectedHotel ? 'success' : isSkipped ? 'default' : 'warning'}>
                    {selectedHotel
                      ? `Stay: ${selectedHotel.name}`
                      : isSkipped
                        ? 'Hotel Skipped'
                        : 'No Hotel Picked'}
                  </Badge>
                  <Badge variant="primary">
                    {pickedRestaurants.length}{' '}
                    {pickedRestaurants.length === 1 ? 'Restaurant' : 'Restaurants'}
                  </Badge>
                </div>
              </div>

              {/* 1. Hotels Section */}
              <div className="space-y-3.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h4 className="text-sm font-bold text-slate-900 font-display flex items-center gap-2">
                    <BedDouble className="h-4 w-4 text-[#0F5C5C]" />
                    Recommended Stays in {stop.name}
                  </h4>

                  <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-600 cursor-pointer select-none rounded-xl border border-[#E2DFD7] bg-[#FAFAF8] px-3 py-1.5">
                    <input
                      type="checkbox"
                      checked={isSkipped}
                      onChange={(e) => onSkipHotel(stop.id, e.target.checked)}
                      className="h-3.5 w-3.5 rounded border-slate-300 text-[#0F5C5C] focus:ring-[#0D9488]"
                    />
                    Skip Hotel Selection
                  </label>
                </div>

                {!isSkipped && (
                  <>
                    {/* Accommodation Category Filter Pills */}
                    <div className="flex flex-wrap gap-1.5">
                      {(['All', ...ACCOMMODATION_CATEGORIES] as const).map((cat) => (
                        <button
                          key={cat}
                          type="button"
                          onClick={() =>
                            setHotelCategoryByStop((prev) => ({ ...prev, [stop.id]: cat }))
                          }
                          className={`px-3 py-1 rounded-full text-xs font-medium border cursor-pointer transition-colors ${
                            activeCategory === cat
                              ? 'bg-[#0F5C5C] text-white border-[#0F5C5C]'
                              : 'bg-white text-slate-600 border-[#E2DFD7] hover:bg-[#FAFAF8]'
                          }`}
                        >
                          {cat}
                        </button>
                      ))}
                    </div>

                    {filteredHotels.length === 0 ? (
                      <p className="text-xs text-slate-500 rounded-xl border border-dashed border-[#D8D4CA] bg-[#FAFAF8] p-4 text-center">
                        No mock stays in the "{activeCategory}" category for {stop.name}. Try
                        selecting "All".
                      </p>
                    ) : (
                      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                        {filteredHotels.map((hotel) => {
                          const isPicked = selectedHotel?.id === hotel.id;
                          return (
                            <div
                              key={hotel.id}
                              className={`rounded-2xl border overflow-hidden flex flex-col justify-between bg-white transition-all ${
                                isPicked
                                  ? 'border-[#0F5C5C] ring-2 ring-[#0F5C5C]/25'
                                  : 'border-[#E7E5E0] hover:border-[#0D9488]/40'
                              }`}
                            >
                              <div>
                                <div className="relative h-32 w-full bg-slate-100">
                                  <img
                                    src={hotel.imageUrl}
                                    alt={hotel.name}
                                    loading="lazy"
                                    className="h-full w-full object-cover"
                                  />
                                  <span className="absolute top-2 left-2 rounded-full bg-white/95 px-2 py-0.5 text-[10px] font-semibold text-slate-700">
                                    {hotel.category}
                                  </span>
                                  <span className="absolute top-2 right-2 inline-flex items-center gap-0.5 rounded-full bg-slate-900/80 px-2 py-0.5 text-[10px] font-semibold text-amber-300">
                                    <Star className="h-2.5 w-2.5 fill-amber-300" />
                                    {hotel.rating.toFixed(1)}
                                  </span>
                                </div>
                                <div className="p-3.5 space-y-1.5">
                                  <h5 className="text-sm font-bold text-slate-900 leading-snug">
                                    {hotel.name}
                                  </h5>
                                  <p className="text-[11px] text-slate-500 flex items-center gap-1">
                                    <MapPin className="h-3 w-3 shrink-0" />
                                    {hotel.location}
                                  </p>
                                  <p className="text-xs text-slate-600 line-clamp-2">
                                    {hotel.description}
                                  </p>
                                </div>
                              </div>

                              <div className="px-3.5 py-2.5 border-t border-[#F1EFE9] bg-[#FAFAF8] flex items-center justify-between gap-2">
                                <div>
                                  <p className="text-sm font-bold text-[#0F5C5C]">
                                    {formatOnboardingCurrency(hotel.pricePerNight, currency)}
                                  </p>
                                  <p className="text-[10px] text-slate-400">per night (est.)</p>
                                </div>
                                <Button
                                  size="sm"
                                  variant={isPicked ? 'primary' : 'outline'}
                                  onClick={() => onSelectHotel(stop.id, isPicked ? null : hotel)}
                                  leftIcon={isPicked ? <Check className="h-3.5 w-3.5" /> : undefined}
                                >
                                  {isPicked ? 'Selected' : 'Select'}
                                </Button>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </>
                )}
              </div>

              {/* 2. Restaurants Section (Multi-Select) */}
              <div className="space-y-3 pt-2 border-t border-[#ECE9E1]">
                <div className="flex items-center justify-between gap-2">
                  <h4 className="text-sm font-bold text-slate-900 font-display flex items-center gap-2">
                    <Utensils className="h-4 w-4 text-[#D97706]" />
                    Recommended Restaurants in {stop.name}
                  </h4>
                  <span className="text-xs text-slate-500">Multi-select enabled</span>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {entry.restaurants.map((rest) => {
                    const added = pickedRestIds.has(rest.id);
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
                          <div className="relative h-28 w-full bg-slate-100">
                            <img
                              src={rest.imageUrl}
                              alt={rest.name}
                              loading="lazy"
                              className="h-full w-full object-cover"
                            />
                            <span className="absolute top-2 left-2 rounded-full bg-white/95 px-2 py-0.5 text-[10px] font-semibold text-amber-800">
                              {rest.cuisine}
                            </span>
                            <span className="absolute top-2 right-2 inline-flex items-center gap-0.5 rounded-full bg-slate-900/80 px-2 py-0.5 text-[10px] font-semibold text-amber-300">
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

              {/* 3. Popular Local Foods Strip */}
              <div className="pt-2 border-t border-[#ECE9E1]">
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-2.5">
                  Must-Try Local Foods in {stop.name}
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
                  {entry.localFoods.map((food) => (
                    <div
                      key={food.name}
                      className="rounded-xl border border-amber-200/70 bg-amber-50/40 px-3 py-2.5"
                    >
                      <p className="text-xs font-bold text-amber-900">{food.name}</p>
                      <p className="text-[11px] text-amber-800/80 mt-0.5 leading-snug">
                        {food.description}
                      </p>
                    </div>
                  ))}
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
          View Personalized Travel Plan
        </Button>
      </div>
    </div>
  );
};
