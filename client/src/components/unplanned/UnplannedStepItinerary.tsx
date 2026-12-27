import React, { useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  CalendarDays,
  Compass,
  MapPin,
  Minus,
  Plus,
  Sparkles,
  Trash2,
} from 'lucide-react';
import {
  getDestinationCatalogEntry,
  UNPLANNED_DESTINATIONS,
  type ItineraryStop,
  type UnplannedDestinationCatalogItem,
} from '../../services/unplannedData';
import type { OnboardingCurrency } from '../../services/onboardingData';
import { AlertBanner, Badge, Button, Card, Input } from '../ui';

export interface UnplannedStepItineraryProps {
  stops: ItineraryStop[];
  currency: OnboardingCurrency;
  onChangeStops: (stops: ItineraryStop[]) => void;
  onBack: () => void;
  onNext: () => void;
}

export const UnplannedStepItinerary: React.FC<UnplannedStepItineraryProps> = ({
  stops,
  currency: _currency,
  onChangeStops,
  onBack,
  onNext,
}) => {
  const [showAddPanel, setShowAddPanel] = useState(false);
  const [customName, setCustomName] = useState('');
  const [customNights, setCustomNights] = useState(1);
  const [customError, setCustomError] = useState<string | null>(null);

  const totalNights = useMemo(
    () => stops.reduce((sum, s) => sum + Math.max(1, s.nights), 0),
    [stops]
  );
  const totalDays = stops.length > 0 ? totalNights + 1 : 0;

  const existingIds = useMemo(() => new Set(stops.map((s) => s.destinationId)), [stops]);

  const suggestedNearby = useMemo(() => {
    const nearbyIdSet = new Set<string>();
    for (const stop of stops) {
      const entry = UNPLANNED_DESTINATIONS.find((d) => d.id === stop.destinationId);
      if (entry) {
        for (const nid of entry.nearbyIds) {
          if (!existingIds.has(nid)) nearbyIdSet.add(nid);
        }
      }
    }

    const nearbyItems = UNPLANNED_DESTINATIONS.filter((d) => nearbyIdSet.has(d.id));
    if (nearbyItems.length >= 3) return nearbyItems.slice(0, 6);

    // Fill with other unadded catalog destinations
    const fallback = UNPLANNED_DESTINATIONS.filter(
      (d) => !existingIds.has(d.id) && !nearbyIdSet.has(d.id)
    );
    return [...nearbyItems, ...fallback].slice(0, 6);
  }, [stops, existingIds]);

  const updateNights = (stopId: string, delta: number) => {
    onChangeStops(
      stops.map((s) =>
        s.id === stopId ? { ...s, nights: Math.min(14, Math.max(1, s.nights + delta)) } : s
      )
    );
  };

  const moveStop = (index: number, direction: -1 | 1) => {
    const target = index + direction;
    if (target < 0 || target >= stops.length) return;
    const next = [...stops];
    const [moved] = next.splice(index, 1);
    next.splice(target, 0, moved);
    onChangeStops(next);
  };

  const removeStop = (stopId: string) => {
    if (stops.length <= 1) return;
    onChangeStops(stops.filter((s) => s.id !== stopId));
  };

  const handleAddCatalogDestination = (dest: UnplannedDestinationCatalogItem) => {
    const newStop: ItineraryStop = {
      id: `stop-${dest.id}-${Date.now()}`,
      destinationId: dest.id,
      name: dest.name,
      location: dest.location,
      nights: Math.max(1, dest.recommendedNights),
      imageUrl: dest.imageUrl,
    };
    onChangeStops([...stops, newStop]);
  };

  const handleAddCustomStop = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = customName.trim();
    if (!trimmed) {
      setCustomError('Please enter a destination name.');
      return;
    }
    setCustomError(null);
    const fallbackEntry = getDestinationCatalogEntry(trimmed);
    const slug = trimmed.toLowerCase().replace(/[^a-z0-9]+/g, '-');
    const newStop: ItineraryStop = {
      id: `stop-custom-${slug}-${Date.now()}`,
      destinationId: fallbackEntry.id,
      name: trimmed,
      location: fallbackEntry.location,
      nights: Math.min(14, Math.max(1, customNights)),
      imageUrl: fallbackEntry.imageUrl,
      isCustom: true,
    };
    onChangeStops([...stops, newStop]);
    setCustomName('');
    setCustomNights(1);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="space-y-1.5">
          <div className="inline-flex items-center gap-1.5 rounded-full bg-teal-50 border border-teal-200 px-3 py-1 text-xs font-semibold text-[#0F5C5C]">
            <Compass className="h-3.5 w-3.5" />
            Multi-Destination Journey
          </div>
          <h2 className="text-2xl sm:text-3xl font-bold text-slate-900 font-display">
            Build Your Journey
          </h2>
          <p className="text-sm text-slate-600 max-w-2xl">
            Fine-tune how many nights you want at each destination, reorder your stops, or add
            nearby places to explore along the way.
          </p>
        </div>

        {/* Total Duration Badge */}
        <div className="rounded-2xl border border-[#0F5C5C]/25 bg-teal-50/60 px-4 py-3 text-right">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-[#0F5C5C] flex items-center justify-end gap-1">
            <CalendarDays className="h-3.5 w-3.5" />
            Total Trip Duration
          </p>
          <p className="mt-0.5 text-lg font-bold text-slate-900 font-display">
            {totalNights} {totalNights === 1 ? 'Night' : 'Nights'} / {totalDays}{' '}
            {totalDays === 1 ? 'Day' : 'Days'}
          </p>
        </div>
      </div>

      {/* Visual Timeline of Stops */}
      <div className="space-y-3">
        <AnimatePresence initial={false}>
          {stops.map((stop, index) => {
            const stopDays = stop.nights + 1;
            return (
              <motion.div
                key={stop.id}
                layout
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, x: -20 }}
                transition={{ duration: 0.22 }}
                className="relative"
              >
                {/* Vertical connector line */}
                {index < stops.length - 1 && (
                  <div
                    className="hidden sm:block absolute left-8 top-full h-3 w-0.5 bg-[#0F5C5C]/30 z-0"
                    aria-hidden="true"
                  />
                )}

                <Card className="relative z-10">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div className="flex items-center gap-4 min-w-0">
                      {/* Step Number + Thumbnail */}
                      <div className="relative shrink-0">
                        <img
                          src={stop.imageUrl}
                          alt={stop.name}
                          className="h-16 w-16 rounded-xl object-cover border border-[#E7E5E0]"
                        />
                        <span className="absolute -top-2 -left-2 flex h-6 w-6 items-center justify-center rounded-full bg-[#0F5C5C] text-xs font-bold text-white shadow-xs">
                          {index + 1}
                        </span>
                      </div>

                      <div className="min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <h3 className="text-base font-bold text-slate-900 font-display">
                            Destination {index + 1}: {stop.name}
                          </h3>
                          {stop.isCustom && <Badge variant="accent">Custom Stop</Badge>}
                        </div>
                        <p className="text-xs text-slate-500 flex items-center gap-1 mt-0.5">
                          <MapPin className="h-3 w-3 text-[#0F5C5C] shrink-0" />
                          {stop.location}
                        </p>
                        <p className="mt-1 text-xs font-semibold text-[#0F5C5C]">
                          {stop.nights} {stop.nights === 1 ? 'Night' : 'Nights'} / {stopDays}{' '}
                          {stopDays === 1 ? 'Day' : 'Days'}
                        </p>
                      </div>
                    </div>

                    {/* Controls: Nights Stepper + Reorder + Remove */}
                    <div className="flex flex-wrap items-center gap-2.5 sm:justify-end">
                      <div className="inline-flex items-center gap-2 rounded-xl border border-[#E2DFD7] bg-[#FAFAF8] px-2.5 py-1.5">
                        <button
                          type="button"
                          onClick={() => updateNights(stop.id, -1)}
                          disabled={stop.nights <= 1}
                          aria-label={`Decrease nights in ${stop.name}`}
                          className="rounded-lg p-1 text-slate-600 hover:bg-white hover:text-[#0F5C5C] disabled:opacity-40 cursor-pointer"
                        >
                          <Minus className="h-3.5 w-3.5" />
                        </button>
                        <span className="text-xs font-bold text-slate-900 min-w-[62px] text-center">
                          {stop.nights} {stop.nights === 1 ? 'Night' : 'Nights'}
                        </span>
                        <button
                          type="button"
                          onClick={() => updateNights(stop.id, 1)}
                          disabled={stop.nights >= 14}
                          aria-label={`Increase nights in ${stop.name}`}
                          className="rounded-lg p-1 text-slate-600 hover:bg-white hover:text-[#0F5C5C] disabled:opacity-40 cursor-pointer"
                        >
                          <Plus className="h-3.5 w-3.5" />
                        </button>
                      </div>

                      {stops.length > 1 && (
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => moveStop(index, -1)}
                            disabled={index === 0}
                            aria-label={`Move ${stop.name} up`}
                            title="Move earlier"
                            className="rounded-lg border border-[#E2DFD7] bg-white p-1.5 text-slate-600 hover:bg-[#FAFAF8] disabled:opacity-40 cursor-pointer"
                          >
                            <ArrowUp className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => moveStop(index, 1)}
                            disabled={index === stops.length - 1}
                            aria-label={`Move ${stop.name} down`}
                            title="Move later"
                            className="rounded-lg border border-[#E2DFD7] bg-white p-1.5 text-slate-600 hover:bg-[#FAFAF8] disabled:opacity-40 cursor-pointer"
                          >
                            <ArrowDown className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => removeStop(stop.id)}
                            aria-label={`Remove ${stop.name}`}
                            title="Remove stop"
                            className="rounded-lg border border-rose-200 bg-rose-50/50 p-1.5 text-rose-600 hover:bg-rose-100 cursor-pointer"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                </Card>
              </motion.div>
            );
          })}
        </AnimatePresence>
      </div>

      {/* Prompt Card: Would you like to explore another destination? */}
      <Card className="border-dashed border-[#0F5C5C]/35 bg-[#FAFAF8]">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-base font-semibold text-slate-900 font-display flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-[#D97706]" />
              Would you like to explore another destination?
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Optional — keep your focused single-destination trip or chain nearby stops together.
            </p>
          </div>
          <Button
            size="sm"
            variant={showAddPanel ? 'outline' : 'secondary'}
            onClick={() => setShowAddPanel((prev) => !prev)}
            leftIcon={<Plus className="h-4 w-4" />}
          >
            {showAddPanel ? 'Hide Add Panel' : 'Add Destination'}
          </Button>
        </div>

        <AnimatePresence>
          {showAddPanel && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              transition={{ duration: 0.22 }}
              className="overflow-hidden"
            >
              <div className="mt-5 pt-4 border-t border-[#E2DFD7] space-y-5">
                {/* Suggested Nearby Destinations */}
                {suggestedNearby.length > 0 && (
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-2.5">
                      Suggested Nearby Destinations
                    </p>
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                      {suggestedNearby.map((dest) => (
                        <div
                          key={dest.id}
                          className="flex items-center justify-between gap-2.5 rounded-xl border border-[#E7E5E0] bg-white p-2.5 hover:border-[#0D9488]/40 transition-colors"
                        >
                          <div className="flex items-center gap-2.5 min-w-0">
                            <img
                              src={dest.imageUrl}
                              alt={dest.name}
                              className="h-11 w-11 rounded-lg object-cover shrink-0"
                            />
                            <div className="min-w-0">
                              <p className="text-sm font-semibold text-slate-900 truncate">
                                {dest.name}
                              </p>
                              <p className="text-[11px] text-slate-500 truncate">
                                {dest.recommendedDurationLabel}
                              </p>
                            </div>
                          </div>
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => handleAddCatalogDestination(dest)}
                            leftIcon={<Plus className="h-3.5 w-3.5" />}
                          >
                            Add
                          </Button>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Manual Custom Destination Form */}
                <form
                  onSubmit={handleAddCustomStop}
                  className="rounded-xl border border-[#E7E5E0] bg-white p-4 space-y-3"
                >
                  <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                    Or Add Any Custom Destination
                  </p>
                  {customError && <AlertBanner variant="danger">{customError}</AlertBanner>}
                  <div className="flex flex-col sm:flex-row items-stretch sm:items-end gap-3">
                    <div className="flex-1">
                      <Input
                        label="Destination Name"
                        placeholder="e.g. Kurseong, Lachung, Pondicherry"
                        value={customName}
                        onChange={(e) => {
                          setCustomName(e.target.value);
                          setCustomError(null);
                        }}
                      />
                    </div>
                    <div className="w-full sm:w-32">
                      <Input
                        label="Nights"
                        type="number"
                        min={1}
                        max={14}
                        value={customNights}
                        onChange={(e) =>
                          setCustomNights(Math.max(1, Math.min(14, Number(e.target.value) || 1)))
                        }
                      />
                    </div>
                    <Button type="submit" leftIcon={<Plus className="h-4 w-4" />}>
                      Add Stop
                    </Button>
                  </div>
                </form>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </Card>

      {/* Footer Navigation */}
      <div className="pt-4 border-t border-[#E7E5E0] flex flex-wrap items-center justify-between gap-3">
        <Button variant="outline" onClick={onBack} leftIcon={<ArrowLeft className="h-4 w-4" />}>
          Back
        </Button>
        <div className="flex items-center gap-2.5">
          {!showAddPanel && (
            <Button
              variant="outline"
              onClick={() => setShowAddPanel(true)}
              leftIcon={<Plus className="h-4 w-4" />}
            >
              Add Destination
            </Button>
          )}
          <Button
            onClick={onNext}
            disabled={stops.length === 0}
            rightIcon={<ArrowRight className="h-4 w-4" />}
          >
            Continue
          </Button>
        </div>
      </div>
    </div>
  );
};
