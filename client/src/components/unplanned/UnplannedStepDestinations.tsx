import React, { useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowLeft,
  ArrowRight,
  BedDouble,
  Check,
  Clock,
  Compass,
  Eye,
  Info,
  MapPin,
  Scale,
  Sparkles,
  TrainFront,
  X,
} from 'lucide-react';
import {
  getRecommendedDestinations,
  type RankedDestinationRecommendation,
  type UnplannedTripState,
} from '../../services/unplannedData';
import {
  formatOnboardingCurrency,
  type OnboardingCurrency,
} from '../../services/onboardingData';
import { AlertBanner, Badge, Button, Card, Modal } from '../ui';
import { StaggerContainer, StaggerItem } from '../ui/motion';
import {
  PictureRailGallery,
  type PictureFrameStyle,
  type PictureRailItem,
} from '../ui/picture-rail-gallery';

export interface UnplannedStepDestinationsProps {
  state: UnplannedTripState;
  onSelectDestination: (dest: RankedDestinationRecommendation) => void;
  onBack: () => void;
  onNext: () => void;
}

export const UnplannedStepDestinations: React.FC<UnplannedStepDestinationsProps> = ({
  state,
  onSelectDestination,
  onBack,
  onNext,
}) => {
  const currency = (state.currency as OnboardingCurrency) || 'INR';
  const [detailDest, setDetailDest] = useState<RankedDestinationRecommendation | null>(null);
  const [compareIds, setCompareIds] = useState<string[]>([]);
  const [validationError, setValidationError] = useState<string | null>(null);
  const [activeRailIdx, setActiveRailIdx] = useState<number | null>(null);

  const recommendations = useMemo(() => getRecommendedDestinations(state), [state]);

  const selectedIds = useMemo(
    () => new Set(state.stops.map((s) => s.destinationId)),
    [state.stops]
  );

  const comparedDestinations = useMemo(
    () => recommendations.filter((d) => compareIds.includes(d.id)),
    [recommendations, compareIds]
  );

  const topRailDestinations = useMemo(
    () => recommendations.slice(0, 6),
    [recommendations]
  );

  const railItems: PictureRailItem[] = useMemo(() => {
    const frames: PictureFrameStyle[] = ['black', 'oak', 'white', 'oak', 'black', 'white'];
    const aspects = [0.78, 1.22, 0.75, 1, 1.32, 0.82];
    const drops = [0.04, 0.1, -0.02, 0.08, 0.02, 0.06];

    return topRailDestinations.map((dest, idx) => ({
      id: dest.id,
      title: dest.name,
      artist: dest.location,
      year: `${dest.matchScore}% Match`,
      image: dest.imageUrl,
      aspect: aspects[idx % aspects.length],
      frame: frames[idx % frames.length],
      mat: true,
      drop: drops[idx % drops.length],
      tag: formatOnboardingCurrency(dest.estimatedOverallCost, currency),
      details: [
        dest.distanceLabel,
        dest.recommendedDurationLabel,
        ...dest.popularAttractions.slice(0, 3),
      ],
      selected: selectedIds.has(dest.id),
      onSelect: () => {
        setValidationError(null);
        onSelectDestination(dest);
      },
    }));
  }, [topRailDestinations, currency, selectedIds, onSelectDestination]);

  const activeRailDest =
    activeRailIdx !== null ? topRailDestinations[activeRailIdx] ?? null : null;

  const toggleCompare = (destId: string) => {
    setCompareIds((prev) => {
      if (prev.includes(destId)) return prev.filter((id) => id !== destId);
      if (prev.length >= 3) return [...prev.slice(1), destId];
      return [...prev, destId];
    });
  };

  const handleContinue = () => {
    if (state.stops.length === 0) {
      setValidationError('Please select at least 1 destination to continue building your journey.');
      return;
    }
    setValidationError(null);
    onNext();
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="space-y-1.5">
        <div className="inline-flex items-center gap-1.5 rounded-full bg-teal-50 border border-teal-200 px-3 py-1 text-xs font-semibold text-[#0F5C5C]">
          <Sparkles className="h-3.5 w-3.5" />
          AI Destination Discovery
        </div>
        <h2 className="text-2xl sm:text-3xl font-bold text-slate-900 font-display">
          Where Should We Go?
        </h2>
        <p className="text-sm text-slate-600 max-w-2xl">
          Based on your budget, interests, travel style, and starting location, here are some
          places you might love.
        </p>
      </div>

      {/* Illustrative Estimate Notice */}
      <AlertBanner variant="info" title="Illustrative Mock Estimates">
        Distances, transportation fares, accommodation rates, and total trip costs shown below are
        curated mock estimates for planning and comparison — no live bookings or external APIs are
        charged.
      </AlertBanner>

      {validationError && (
        <AlertBanner variant="danger" onDismiss={() => setValidationError(null)}>
          {validationError}
        </AlertBanner>
      )}

      {/* Selection & Compare Status Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#E7E5E0] bg-white px-4 py-3">
        <div className="flex flex-wrap items-center gap-2 text-xs text-slate-600">
          <Badge variant={state.stops.length > 0 ? 'primary' : 'default'}>
            {state.stops.length} {state.stops.length === 1 ? 'destination' : 'destinations'} selected
          </Badge>
          {state.startingLocation && (
            <span className="inline-flex items-center gap-1 text-slate-500">
              <MapPin className="h-3.5 w-3.5 text-[#0F5C5C]" />
              From {state.startingLocation}
            </span>
          )}
        </div>
        <div className="flex items-center gap-2 text-xs text-slate-500">
          <Scale className="h-3.5 w-3.5 text-[#D97706]" />
          <span>
            Compare: <strong>{compareIds.length}/3</strong> selected
          </span>
          {compareIds.length > 0 && (
            <button
              type="button"
              onClick={() => setCompareIds([])}
              className="text-[#0F5C5C] font-medium hover:underline cursor-pointer"
            >
              Clear
            </button>
          )}
        </div>
      </div>

      {/* Side-by-Side Comparison Panel (when 2–3 checked) */}
      <AnimatePresence>
        {comparedDestinations.length >= 2 && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.22 }}
          >
            <Card className="border-[#0F5C5C]/30 bg-teal-50/25">
              <div className="flex items-center justify-between gap-3 mb-4">
                <div className="flex items-center gap-2">
                  <Scale className="h-4 w-4 text-[#0F5C5C]" />
                  <h3 className="text-base font-semibold text-slate-900 font-display">
                    Side-by-Side Destination Comparison
                  </h3>
                </div>
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => setCompareIds([])}
                  leftIcon={<X className="h-3.5 w-3.5" />}
                >
                  Close
                </Button>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs sm:text-sm">
                  <thead>
                    <tr className="border-b border-[#E2DFD7]">
                      <th className="py-2.5 pr-3 font-semibold text-slate-500 w-36">Feature</th>
                      {comparedDestinations.map((dest) => (
                        <th key={dest.id} className="py-2.5 px-3 font-semibold text-slate-900">
                          <div className="flex items-center gap-2">
                            <span>{dest.name}</span>
                            <Badge variant="primary">{dest.matchScore}%</Badge>
                          </div>
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#ECE9E1] text-slate-700">
                    <tr>
                      <td className="py-2.5 pr-3 font-medium text-slate-500">Travel Range</td>
                      {comparedDestinations.map((d) => (
                        <td key={d.id} className="py-2.5 px-3">
                          {d.distanceLabel}
                        </td>
                      ))}
                    </tr>
                    <tr>
                      <td className="py-2.5 pr-3 font-medium text-slate-500">Recommended Stay</td>
                      {comparedDestinations.map((d) => (
                        <td key={d.id} className="py-2.5 px-3">
                          {d.recommendedDurationLabel}
                        </td>
                      ))}
                    </tr>
                    <tr>
                      <td className="py-2.5 pr-3 font-medium text-slate-500">Est. Transport</td>
                      {comparedDestinations.map((d) => (
                        <td key={d.id} className="py-2.5 px-3 font-medium">
                          {formatOnboardingCurrency(d.estimatedTransportCost, currency)}
                        </td>
                      ))}
                    </tr>
                    <tr>
                      <td className="py-2.5 pr-3 font-medium text-slate-500">Est. Stay</td>
                      {comparedDestinations.map((d) => (
                        <td key={d.id} className="py-2.5 px-3 font-medium">
                          {formatOnboardingCurrency(d.estimatedAccommodationCost, currency)}
                        </td>
                      ))}
                    </tr>
                    <tr>
                      <td className="py-2.5 pr-3 font-medium text-slate-500">Est. Overall Cost</td>
                      {comparedDestinations.map((d) => {
                        const within = d.estimatedOverallCost <= state.overallBudget;
                        return (
                          <td key={d.id} className="py-2.5 px-3">
                            <span
                              className={`font-bold ${
                                within ? 'text-emerald-700' : 'text-amber-700'
                              }`}
                            >
                              {formatOnboardingCurrency(d.estimatedOverallCost, currency)}
                            </span>
                          </td>
                        );
                      })}
                    </tr>
                    <tr>
                      <td className="py-2.5 pr-3 font-medium text-slate-500">Top Attractions</td>
                      {comparedDestinations.map((d) => (
                        <td key={d.id} className="py-2.5 px-3 text-xs text-slate-600">
                          {d.popularAttractions.slice(0, 3).join(', ')}
                        </td>
                      ))}
                    </tr>
                    <tr>
                      <td className="py-2.5 pr-3 font-medium text-slate-500">Action</td>
                      {comparedDestinations.map((d) => {
                        const isSelected = selectedIds.has(d.id);
                        return (
                          <td key={d.id} className="py-2.5 px-3">
                            <Button
                              size="sm"
                              variant={isSelected ? 'primary' : 'outline'}
                              onClick={() => {
                                setValidationError(null);
                                onSelectDestination(d);
                              }}
                              leftIcon={isSelected ? <Check className="h-3.5 w-3.5" /> : undefined}
                            >
                              {isSelected ? 'Selected' : 'Select'}
                            </Button>
                          </td>
                        );
                      })}
                    </tr>
                  </tbody>
                </table>
              </div>
            </Card>
          </motion.div>
        )}
      </AnimatePresence>

      {/* AI Discovery Picture Rail Gallery Wall */}
      {railItems.length > 0 && (
        <div className="rounded-[20px] border border-[var(--gw-border,#E7E5E0)] overflow-hidden">
          <PictureRailGallery
            items={railItems}
            eyebrow="AI DISCOVERY GALLERY WALL"
            heading="Slide & Lift Your Top Destination Matches"
            caption="Brush along the rail to light a destination, slide it, or lift it to flip & inspect highlights."
            autoplay={true}
            onActiveChange={setActiveRailIdx}
            action={
              activeRailDest ? (
                <button
                  type="button"
                  onClick={() => {
                    setValidationError(null);
                    onSelectDestination(activeRailDest);
                  }}
                  className={`inline-flex items-center gap-1.5 rounded-full border px-4 py-2 text-xs font-semibold transition-all cursor-pointer ${
                    selectedIds.has(activeRailDest.id)
                      ? 'border-emerald-600 bg-emerald-600 text-white'
                      : 'border-[#0F5C5C] bg-[#0F5C5C] text-white hover:bg-[#0B4646]'
                  }`}
                >
                  {selectedIds.has(activeRailDest.id)
                    ? '✓ Selected for Journey'
                    : `Select ${activeRailDest.name}`}
                </button>
              ) : undefined
            }
          />
        </div>
      )}

      {/* Destination Cards Grid */}
      <StaggerContainer className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {recommendations.map((dest) => {
          const isSelected = selectedIds.has(dest.id);
          const isCompared = compareIds.includes(dest.id);
          const withinBudget = dest.estimatedOverallCost <= state.overallBudget;

          return (
            <StaggerItem key={dest.id}>
              <Card
                padding="none"
                interactive
                className={`overflow-hidden flex flex-col h-full transition-all ${
                  isSelected ? 'ring-2 ring-[#0F5C5C] border-[#0F5C5C]' : ''
                }`}
              >
                {/* Cover Image */}
                <div className="relative h-44 w-full overflow-hidden bg-slate-100">
                  <img
                    src={dest.imageUrl}
                    alt={dest.name}
                    loading="lazy"
                    className="h-full w-full object-cover transition-transform duration-500 hover:scale-105"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-slate-900/70 via-slate-900/15 to-transparent" />

                  {/* AI Match Badge */}
                  <div className="absolute top-3 left-3 flex items-center gap-1.5">
                    <span className="inline-flex items-center gap-1 rounded-full bg-[#0F5C5C]/95 backdrop-blur-xs px-2.5 py-1 text-xs font-bold text-white shadow-sm">
                      <Sparkles className="h-3 w-3 text-amber-300" />
                      {dest.matchScore}% Match
                    </span>
                  </div>

                  {/* Compare Checkbox */}
                  <label className="absolute top-3 right-3 inline-flex items-center gap-1.5 rounded-full bg-white/95 backdrop-blur-xs px-2.5 py-1 text-[11px] font-semibold text-slate-700 shadow-sm cursor-pointer hover:bg-white">
                    <input
                      type="checkbox"
                      checked={isCompared}
                      onChange={() => toggleCompare(dest.id)}
                      className="h-3.5 w-3.5 rounded border-slate-300 text-[#0F5C5C] focus:ring-[#0D9488]"
                    />
                    Compare
                  </label>

                  <div className="absolute bottom-3 left-3 right-3 text-white">
                    <h3 className="text-lg font-bold font-display leading-tight">{dest.name}</h3>
                    <p className="text-xs text-slate-200 flex items-center gap-1 mt-0.5">
                      <MapPin className="h-3 w-3 shrink-0" />
                      {dest.location}
                    </p>
                  </div>
                </div>

                {/* Card Body */}
                <div className="p-4 flex-1 flex flex-col justify-between space-y-3.5">
                  <div className="space-y-3">
                    <p className="text-xs text-slate-600 leading-relaxed line-clamp-2">
                      {dest.description}
                    </p>

                    {/* Range & Duration */}
                    <div className="flex flex-wrap items-center gap-2 text-[11px] text-slate-600">
                      <span className="inline-flex items-center gap-1 rounded-lg bg-[#FAFAF8] border border-[#ECE9E1] px-2 py-1">
                        <Compass className="h-3 w-3 text-[#0F5C5C]" />
                        {dest.distanceLabel}
                      </span>
                      <span className="inline-flex items-center gap-1 rounded-lg bg-[#FAFAF8] border border-[#ECE9E1] px-2 py-1">
                        <Clock className="h-3 w-3 text-[#D97706]" />
                        {dest.recommendedDurationLabel}
                      </span>
                    </div>

                    {/* Cost Breakdown Mini Grid */}
                    <div className="grid grid-cols-3 gap-1.5 rounded-xl border border-[#ECE9E1] bg-[#FAFAF8] p-2.5 text-center">
                      <div>
                        <p className="text-[10px] text-slate-500 flex items-center justify-center gap-0.5">
                          <TrainFront className="h-2.5 w-2.5" />
                          Transit
                        </p>
                        <p className="text-xs font-semibold text-slate-800 mt-0.5">
                          {formatOnboardingCurrency(dest.estimatedTransportCost, currency)}
                        </p>
                      </div>
                      <div className="border-x border-[#E2DFD7]">
                        <p className="text-[10px] text-slate-500 flex items-center justify-center gap-0.5">
                          <BedDouble className="h-2.5 w-2.5" />
                          Stay
                        </p>
                        <p className="text-xs font-semibold text-slate-800 mt-0.5">
                          {formatOnboardingCurrency(dest.estimatedAccommodationCost, currency)}
                        </p>
                      </div>
                      <div>
                        <p className="text-[10px] text-slate-500">Est. Total</p>
                        <p
                          className={`text-xs font-bold mt-0.5 ${
                            withinBudget ? 'text-emerald-700' : 'text-amber-700'
                          }`}
                        >
                          {formatOnboardingCurrency(dest.estimatedOverallCost, currency)}
                        </p>
                      </div>
                    </div>

                    {/* Popular Attractions */}
                    <div>
                      <p className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider mb-1">
                        Popular Attractions
                      </p>
                      <div className="flex flex-wrap gap-1">
                        {dest.popularAttractions.slice(0, 3).map((attr) => (
                          <span
                            key={attr}
                            className="rounded-md bg-teal-50/70 border border-teal-100 px-2 py-0.5 text-[11px] text-[#0F5C5C]"
                          >
                            {attr}
                          </span>
                        ))}
                      </div>
                    </div>

                    {/* Suitable Interests */}
                    <div className="flex flex-wrap gap-1">
                      {dest.interests.slice(0, 3).map((interest) => (
                        <Badge key={interest} variant="default" className="text-[10px] py-0">
                          {interest}
                        </Badge>
                      ))}
                    </div>
                  </div>

                  {/* Card Actions */}
                  <div className="pt-2 border-t border-[#ECE9E1] flex items-center gap-2">
                    <Button
                      size="sm"
                      variant={isSelected ? 'primary' : 'outline'}
                      className="flex-1"
                      onClick={() => {
                        setValidationError(null);
                        onSelectDestination(dest);
                      }}
                      leftIcon={isSelected ? <Check className="h-3.5 w-3.5" /> : undefined}
                    >
                      {isSelected ? 'Selected' : 'Select Destination'}
                    </Button>
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => setDetailDest(dest)}
                      leftIcon={<Eye className="h-3.5 w-3.5" />}
                    >
                      Details
                    </Button>
                  </div>
                </div>
              </Card>
            </StaggerItem>
          );
        })}
      </StaggerContainer>

      {/* Footer Navigation */}
      <div className="pt-4 border-t border-[#E7E5E0] flex items-center justify-between gap-3">
        <Button variant="outline" onClick={onBack} leftIcon={<ArrowLeft className="h-4 w-4" />}>
          Back
        </Button>
        <Button onClick={handleContinue} rightIcon={<ArrowRight className="h-4 w-4" />}>
          Continue to Journey Builder
        </Button>
      </div>

      {/* View Details Modal */}
      <Modal
        open={Boolean(detailDest)}
        onClose={() => setDetailDest(null)}
        title={detailDest?.name}
        description={detailDest ? `${detailDest.location} • ${detailDest.distanceLabel}` : undefined}
        size="lg"
        footer={
          detailDest ? (
            <>
              <Button variant="outline" onClick={() => setDetailDest(null)}>
                Close
              </Button>
              <Button
                onClick={() => {
                  setValidationError(null);
                  onSelectDestination(detailDest);
                  setDetailDest(null);
                }}
                leftIcon={selectedIds.has(detailDest.id) ? <Check className="h-4 w-4" /> : undefined}
              >
                {selectedIds.has(detailDest.id) ? 'Remove from Journey' : 'Select Destination'}
              </Button>
            </>
          ) : undefined
        }
      >
        {detailDest && (
          <div className="space-y-4">
            <div className="relative h-52 w-full rounded-xl overflow-hidden">
              <img
                src={detailDest.imageUrl}
                alt={detailDest.name}
                className="h-full w-full object-cover"
              />
              <div className="absolute top-3 left-3 flex items-center gap-2">
                <Badge variant="primary" className="bg-[#0F5C5C] text-white border-transparent">
                  {detailDest.matchScore}% AI Match
                </Badge>
                <Badge variant="accent">{detailDest.recommendedDurationLabel}</Badge>
              </div>
            </div>

            <p className="text-sm text-slate-700 leading-relaxed">{detailDest.description}</p>

            {/* Why this matches */}
            <div className="rounded-xl border border-teal-200/70 bg-teal-50/40 p-3.5">
              <p className="text-xs font-semibold uppercase tracking-wider text-[#0F5C5C] flex items-center gap-1.5 mb-1.5">
                <Info className="h-3.5 w-3.5" />
                Why Weekora Recommends {detailDest.name}
              </p>
              <ul className="space-y-1 text-xs text-slate-700">
                {detailDest.matchReasons.map((reason) => (
                  <li key={reason} className="flex items-center gap-1.5">
                    <Check className="h-3 w-3 text-[#0F5C5C] shrink-0" />
                    {reason}
                  </li>
                ))}
              </ul>
            </div>

            {/* Cost Summary */}
            <div className="grid grid-cols-3 gap-3">
              <div className="rounded-xl border border-[#ECE9E1] bg-[#FAFAF8] p-3">
                <p className="text-xs text-slate-500">Est. Transportation</p>
                <p className="text-base font-bold text-slate-900 mt-0.5">
                  {formatOnboardingCurrency(detailDest.estimatedTransportCost, currency)}
                </p>
              </div>
              <div className="rounded-xl border border-[#ECE9E1] bg-[#FAFAF8] p-3">
                <p className="text-xs text-slate-500">Est. Accommodation</p>
                <p className="text-base font-bold text-slate-900 mt-0.5">
                  {formatOnboardingCurrency(detailDest.estimatedAccommodationCost, currency)}
                </p>
              </div>
              <div className="rounded-xl border border-[#ECE9E1] bg-[#FAFAF8] p-3">
                <p className="text-xs text-slate-500">Est. Overall Cost</p>
                <p className="text-base font-bold text-[#0F5C5C] mt-0.5">
                  {formatOnboardingCurrency(detailDest.estimatedOverallCost, currency)}
                </p>
              </div>
            </div>

            {/* Attractions */}
            <div>
              <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-2">
                Popular Attractions
              </h4>
              <div className="flex flex-wrap gap-1.5">
                {detailDest.popularAttractions.map((attr) => (
                  <Badge key={attr} variant="primary">
                    {attr}
                  </Badge>
                ))}
              </div>
            </div>

            {/* Local Foods */}
            <div>
              <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-2">
                Signature Local Foods
              </h4>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {detailDest.localFoods.map((food) => (
                  <div
                    key={food.name}
                    className="rounded-xl border border-[#ECE9E1] bg-[#FAFAF8] px-3 py-2"
                  >
                    <p className="text-xs font-semibold text-slate-900">{food.name}</p>
                    <p className="text-[11px] text-slate-500 mt-0.5">{food.description}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
};
