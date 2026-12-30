import React, { useEffect, useMemo, useState } from 'react';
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
  type OnboardingCurrency,
  type OnboardingExploreCategory,
  type OnboardingExploreItem,
} from '../../services/onboardingData';
import type { ItineraryStop } from '../../services/unplannedData';
import { Badge, Button, Card } from '../ui';
import { StaggerContainer, StaggerItem } from '../ui/motion';
import {
  PictureRailGallery,
  type PictureFrameStyle,
  type PictureRailItem,
} from '../ui/picture-rail-gallery';

const PLACE_CATEGORIES = [
  'All',
  'Attractions',
  'Nature',
  'Historical Places',
  'Adventure',
] as const;

type PlaceFilterCategory = (typeof PLACE_CATEGORIES)[number];

export interface StepExploreProps {
  destination: string;
  stops?: ItineraryStop[];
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
  stops,
  currency,
  selectedItems,
  onToggleItem,
  onBack,
  onNext,
}) => {
  const prefersReduced = useReducedMotion();
  const [activeStopId, setActiveStopId] = useState<string>(stops?.[0]?.id ?? '');
  const [activeCategory, setActiveCategory] = useState<PlaceFilterCategory>('All');
  const [activeRailIdx, setActiveRailIdx] = useState<number | null>(null);

  useEffect(() => {
    if (!stops || stops.length === 0) return;
    if (!stops.some((s) => s.id === activeStopId)) {
      setActiveStopId(stops[0].id);
    }
  }, [stops, activeStopId]);

  const activeStop = useMemo(() => {
    if (!stops || stops.length === 0) return null;
    return stops.find((s) => s.id === activeStopId) ?? stops[0];
  }, [stops, activeStopId]);

  const activeDestination = activeStop?.name || destination || 'your destination';

  const nearbyPlaces = useMemo(() => {
    return getExploreItemsForDestination(activeDestination).filter(
      (item) =>
        !item.isHotel &&
        item.category !== ('Hotels' as OnboardingExploreCategory) &&
        item.category !== ('Restaurants' as OnboardingExploreCategory)
    );
  }, [activeDestination]);

  const filteredItems = useMemo(() => {
    if (activeCategory === 'All') return nearbyPlaces;
    return nearbyPlaces.filter((item) => item.category === activeCategory);
  }, [nearbyPlaces, activeCategory]);

  const selectedIds = useMemo(
    () => new Set(selectedItems.map((i) => i.id)),
    [selectedItems]
  );

  const selectedPlacesCount = useMemo(
    () =>
      selectedItems.filter(
        (i) =>
          !i.isHotel &&
          i.category !== ('Hotels' as OnboardingExploreCategory) &&
          i.category !== ('Restaurants' as OnboardingExploreCategory)
      ).length,
    [selectedItems]
  );

  const railPlaces = useMemo(
    () => (filteredItems.length > 0 ? filteredItems : nearbyPlaces).slice(0, 6),
    [filteredItems, nearbyPlaces]
  );

  const railItems = useMemo<PictureRailItem[]>(() => {
    const frameCycle: PictureFrameStyle[] = ['black', 'oak', 'white', 'oak', 'black', 'white'];
    const aspectCycle = [0.78, 1.2, 0.75, 1, 1.3, 0.82];
    const dropCycle = [0.04, 0.1, -0.02, 0.08, 0.02, 0.06];

    return railPlaces.map((place, idx) => {
      const priceLabel =
        place.estimatedPrice > 0
          ? formatOnboardingCurrency(place.estimatedPrice, currency)
          : 'Free';

      return {
        id: place.id,
        title: place.name,
        artist: place.location,
        year: place.category,
        image: place.imageUrl,
        aspect: aspectCycle[idx % aspectCycle.length],
        frame: frameCycle[idx % frameCycle.length],
        mat: true,
        drop: dropCycle[idx % dropCycle.length],
        tag: priceLabel,
        details: [
          place.description,
          `Rating ★ ${place.rating.toFixed(1)}`,
          place.category,
        ],
        selected: selectedIds.has(place.id),
        onSelect: () => onToggleItem(place),
      };
    });
  }, [railPlaces, currency, selectedIds, onToggleItem]);

  const activeRailPlace =
    activeRailIdx !== null ? railPlaces[activeRailIdx] ?? null : null;
  const activeRailSelected = activeRailPlace
    ? selectedIds.has(activeRailPlace.id)
    : false;

  return (
    <Card padding="lg" className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="space-y-1.5">
          <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-[#0F5C5C]">
            <Compass className="h-4 w-4" />
            STEP 6 • DESTINATIONS
          </div>
          <h2 className="text-2xl sm:text-3xl font-bold text-slate-900 font-display">
            Explore Nearby Places in {activeDestination}
          </h2>
          <p className="text-sm text-slate-500">
            Select nearby attractions, nature viewpoints, historical landmarks, and adventure spots for your itinerary.
          </p>
        </div>

        {/* Selected Places Counter */}
        <div className="rounded-xl border border-[#0F5C5C]/25 bg-teal-50/50 px-3.5 py-2 flex items-center gap-2 text-xs">
          <span className="font-semibold text-[#0F5C5C]">
            {selectedPlacesCount} {selectedPlacesCount === 1 ? 'Place' : 'Places'} Selected
          </span>
        </div>
      </div>

      {/* Multi-Stop Destination Switcher Pills */}
      {stops && stops.length > 1 && (
        <div className="flex flex-wrap items-center gap-2 pb-1">
          <span className="text-xs font-medium text-slate-500 mr-1">
            Explore by stop:
          </span>
          {stops.map((stop) => {
            const isCurrent = stop.id === activeStop?.id;
            return (
              <motion.button
                key={stop.id}
                type="button"
                whileTap={prefersReduced ? undefined : { scale: 0.96 }}
                onClick={() => {
                  setActiveStopId(stop.id);
                  setActiveCategory('All');
                }}
                className={`inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                  isCurrent
                    ? 'border-[#0F5C5C] bg-[#0F5C5C] text-white shadow-xs'
                    : 'border-[#E2DFD7] bg-white text-slate-700 hover:bg-[#F7F6F2]'
                }`}
              >
                <MapPin className="h-3.5 w-3.5" />
                <span>{stop.name}</span>
              </motion.button>
            );
          })}
        </div>
      )}

      {/* Place Category Filter Pills */}
      <div className="flex flex-wrap gap-2">
        {PLACE_CATEGORIES.map((cat) => {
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

      {/* Interactive Picture Rail Gallery Wall */}
      {railItems.length > 0 && (
        <div className="rounded-[20px] border border-[var(--gw-border)] overflow-hidden">
          <PictureRailGallery
            items={railItems}
            eyebrow={`GALLERY WALL · ${activeDestination.toUpperCase()}`}
            heading="Preview Nearby Places"
            caption="Brush along the rail to light a place, slide it, or lift it to see details."
            autoplay={true}
            onActiveChange={setActiveRailIdx}
            action={
              activeRailPlace ? (
                <Button
                  type="button"
                  size="sm"
                  variant={activeRailSelected ? 'primary' : 'outline'}
                  onClick={() => onToggleItem(activeRailPlace)}
                  leftIcon={
                    activeRailSelected ? (
                      <Check className="h-3.5 w-3.5" />
                    ) : (
                      <Plus className="h-3.5 w-3.5" />
                    )
                  }
                >
                  {activeRailSelected
                    ? '✓ Added to Trip'
                    : `Add "${activeRailPlace.name}" to Trip`}
                </Button>
              ) : undefined
            }
          />
        </div>
      )}

      {/* Nearby Places Cards Grid */}
      <StaggerContainer
        key={`${activeDestination}-${activeCategory}`}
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
                    <Badge variant="primary">{item.category}</Badge>
                    <span className="text-xs font-semibold text-slate-800">
                      {formatOnboardingCurrency(item.estimatedPrice, currency)}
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
                      {isSelected ? 'Added to Trip' : 'Select Place'}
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
          Next: Build Journey
        </Button>
      </div>
    </Card>
  );
};
