import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  BedDouble,
  Building2,
  Check,
  Home,
  MapPin,
  Mountain,
  Sparkles,
  Star,
  Tent,
  Trees,
} from 'lucide-react';
import {
  ACCOMMODATION_CATEGORIES,
  getDestinationCatalogEntry,
  type AccommodationCategory,
  type ItineraryStop,
  type UnplannedHotelOption,
} from '../../services/unplannedData';
import {
  formatOnboardingCurrency,
  type OnboardingCurrency,
} from '../../services/onboardingData';
import { Badge, Button, Card } from '../ui';
import {
  InteractiveSelector,
  type InteractiveSelectorOption,
} from '../ui/interactive-selector';

function getStayCategoryIcon(category: AccommodationCategory): React.ReactNode {
  switch (category) {
    case 'Hostel':
      return <Tent className="h-5 w-5" />;
    case 'Budget Hotel':
      return <Building2 className="h-5 w-5" />;
    case 'Homestay':
      return <Home className="h-5 w-5" />;
    case 'Resort':
      return <Trees className="h-5 w-5" />;
    case 'Premium Hotel':
      return <Sparkles className="h-5 w-5" />;
    case 'Mountain View Stay':
      return <Mountain className="h-5 w-5" />;
    default:
      return <BedDouble className="h-5 w-5" />;
  }
}

export interface UnplannedStepStaysProps {
  stops: ItineraryStop[];
  currency: OnboardingCurrency;
  selectedHotels: Record<string, UnplannedHotelOption | null>;
  skippedHotels: Record<string, boolean>;
  onSelectHotel: (stopId: string, hotel: UnplannedHotelOption | null) => void;
  onSkipHotel: (stopId: string, skipped: boolean) => void;
  onBack: () => void;
  onNext: () => void;
}

export const UnplannedStepStays: React.FC<UnplannedStepStaysProps> = ({
  stops,
  currency,
  selectedHotels,
  skippedHotels,
  onSelectHotel,
  onSkipHotel,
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
        <div className="inline-flex items-center gap-1.5 rounded-full bg-teal-50 border border-teal-200 px-3 py-1 text-xs font-semibold text-[#0F5C5C] uppercase tracking-wider">
          <BedDouble className="h-3.5 w-3.5" />
          STEP 8 • STAYS &amp; ACCOMMODATION
        </div>
        <h2 className="text-2xl sm:text-3xl font-bold text-slate-900 font-display">
          Choose Your Stays
        </h2>
        <p className="text-sm text-slate-600 max-w-2xl">
          Filter stays by accommodation style for each destination, or skip hotel selection if you
          already have a place arranged. Prices and ratings are illustrative mock estimates.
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
            const picked = selectedHotels[stop.id];
            const skipped = Boolean(skippedHotels[stop.id]);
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
                {picked && !skipped ? (
                  <span
                    className={`rounded-full px-1.5 py-0.5 text-[10px] ${
                      isActive ? 'bg-white/20 text-white' : 'bg-emerald-50 text-emerald-700'
                    }`}
                  >
                    Selected
                  </span>
                ) : skipped ? (
                  <span
                    className={`rounded-full px-1.5 py-0.5 text-[10px] ${
                      isActive ? 'bg-white/20 text-white' : 'bg-slate-100 text-slate-600'
                    }`}
                  >
                    Skipped
                  </span>
                ) : null}
              </button>
            );
          })}
        </div>
      )}

      {/* Per-Stop Stays Sections */}
      <div className="space-y-6">
        {visibleStops.map((stop) => {
          const entry = getDestinationCatalogEntry(stop.destinationId || stop.name);
          const selectedHotel = selectedHotels[stop.id] ?? null;
          const isSkipped = Boolean(skippedHotels[stop.id]);
          const activeCategory = hotelCategoryByStop[stop.id] ?? 'All';

          const filteredHotels =
            activeCategory === 'All'
              ? entry.hotels
              : entry.hotels.filter((h) => h.category === activeCategory);

          return (
            <Card key={stop.id} className="space-y-5">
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
                      <MapPin className="h-3 w-3 text-[#0F5C5C]" />
                      {stop.location} • {stop.nights}{' '}
                      {stop.nights === 1 ? 'Night' : 'Nights'}
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2.5">
                  <Badge variant={selectedHotel && !isSkipped ? 'success' : isSkipped ? 'default' : 'warning'}>
                    {isSkipped
                      ? 'Skipped'
                      : selectedHotel
                        ? `Selected: ${selectedHotel.name}`
                        : 'No Hotel Picked'}
                  </Badge>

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
              </div>

              {isSkipped ? (
                <div className="rounded-xl border border-dashed border-[#D8D4CA] bg-[#FAFAF8] p-5 text-center">
                  <p className="text-sm font-medium text-slate-700">
                    Hotel selection skipped for {stop.name}
                  </p>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Uncheck "Skip Hotel Selection" above anytime to browse stays.
                  </p>
                </div>
              ) : (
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
                    <>
                      {/* Interactive Expanding Horizontal Accordion Showcase */}
                      {(() => {
                        const selectorOptions: InteractiveSelectorOption[] = filteredHotels
                          .slice(0, 6)
                          .map((hotel) => {
                            const isPicked = selectedHotel?.id === hotel.id;
                            return {
                              id: hotel.id,
                              title: hotel.name,
                              description: `${hotel.location} — ${hotel.description}`,
                              image: hotel.imageUrl,
                              icon: getStayCategoryIcon(hotel.category),
                              badge: hotel.category,
                              priceLabel: `${formatOnboardingCurrency(hotel.pricePerNight, currency)}/night`,
                              rating: hotel.rating,
                              selected: isPicked,
                              onSelect: () =>
                                onSelectHotel(stop.id, isPicked ? null : hotel),
                            };
                          });

                        return (
                          <div className="rounded-[20px] border border-[var(--gw-border,#E7E5E0)] overflow-hidden">
                            <InteractiveSelector
                              options={selectorOptions}
                              heading={`Explore Stays in ${stop.name}`}
                              subtitle="Click any stay panel to expand details and select directly."
                            />
                          </div>
                        );
                      })()}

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
                              <div className="relative h-36 w-full bg-slate-100">
                                <img
                                  src={hotel.imageUrl}
                                  alt={hotel.name}
                                  loading="lazy"
                                  className="h-full w-full object-cover"
                                />
                                <span className="absolute top-2.5 left-2.5 rounded-full bg-white/95 px-2.5 py-0.5 text-[10px] font-semibold text-slate-700">
                                  {hotel.category}
                                </span>
                                <span className="absolute top-2.5 right-2.5 inline-flex items-center gap-0.5 rounded-full bg-slate-900/80 px-2 py-0.5 text-[10px] font-semibold text-amber-300">
                                  <Star className="h-2.5 w-2.5 fill-amber-300" />
                                  {hotel.rating.toFixed(1)}
                                </span>
                              </div>
                              <div className="p-3.5 space-y-1.5">
                                <h4 className="text-sm font-bold text-slate-900 leading-snug">
                                  {hotel.name}
                                </h4>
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
                    </>
                  )}
                </>
              )}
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
          Next: Food &amp; Dining
        </Button>
      </div>
    </div>
  );
};
