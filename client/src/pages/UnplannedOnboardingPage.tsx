import React, { useCallback, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import {
  ArrowLeftRight,
  ArrowRight,
  BedDouble,
  CalendarRange,
  Check,
  CheckCircle2,
  CloudSun,
  Compass,
  Heart,
  MapPin,
  Navigation,
  Route,
  Sparkles,
  Users,
  UtensilsCrossed,
  Wallet,
} from 'lucide-react';
import { Badge } from '../components/ui';
import { UnplannedStepAiPlan } from '../components/unplanned/UnplannedStepAiPlan';
import { UnplannedStepBudget } from '../components/unplanned/UnplannedStepBudget';
import { UnplannedStepDestinations } from '../components/unplanned/UnplannedStepDestinations';
import { UnplannedStepFinish } from '../components/unplanned/UnplannedStepFinish';
import { UnplannedStepFood } from '../components/unplanned/UnplannedStepFood';
import { UnplannedStepInterests } from '../components/unplanned/UnplannedStepInterests';
import { UnplannedStepItinerary } from '../components/unplanned/UnplannedStepItinerary';
import { UnplannedStepLocation } from '../components/unplanned/UnplannedStepLocation';
import { UnplannedStepMembers } from '../components/unplanned/UnplannedStepMembers';
import { UnplannedStepStays } from '../components/unplanned/UnplannedStepStays';
import { UnplannedStepTransport } from '../components/unplanned/UnplannedStepTransport';
import { UnplannedStepWeather } from '../components/unplanned/UnplannedStepWeather';
import { useAuth } from '../context/AuthContext';
import { GlassControls } from '../context/GlassThemeContext';
import { useToast } from '../context/ToastContext';
import * as dataService from '../services/dataService';
import {
  getUpcomingWeekendDates,
  setOnboardingCompleted,
  type OnboardingCurrency,
  type OnboardingGroupType,
} from '../services/onboardingData';
import {
  calculateUnplannedBudget,
  createInitialUnplannedState,
  getDestinationCatalogEntry,
  saveUnplannedSummary,
  setActiveTripMode,
  type ItineraryStop,
  type RankedDestinationRecommendation,
  type UnplannedHotelOption,
  type UnplannedRestaurantOption,
  type UnplannedTripState,
} from '../services/unplannedData';
import type { ItineraryActivity, ItineraryDay, TripPurpose } from '../types';

const STEPS = [
  { id: 1, label: 'Budget', icon: Wallet },
  { id: 2, label: 'Members', icon: Users },
  { id: 3, label: 'Interests', icon: Heart },
  { id: 4, label: 'Transport', icon: Route },
  { id: 5, label: 'Location', icon: Navigation },
  { id: 6, label: 'Destinations', icon: Compass },
  { id: 7, label: 'Journey', icon: CalendarRange },
  { id: 8, label: 'Stays', icon: BedDouble },
  { id: 9, label: 'Food', icon: UtensilsCrossed },
  { id: 10, label: 'Weather', icon: CloudSun },
  { id: 11, label: 'AI Plan', icon: Sparkles },
  { id: 12, label: 'Finish', icon: CheckCircle2 },
] as const;

function mapGroupAndInterestsToPurpose(groupType: string, interests: string[]): TripPurpose {
  if (groupType === 'Solo') return 'Solo Travel';
  if (groupType === 'Couple') return 'Couple Trip';
  if (groupType === 'Family') return 'Family Vacation';
  if (groupType === 'Friends') return 'Friends Trip';
  if (interests.some((i) => i.toLowerCase().includes('nature'))) return 'Nature Exploration';
  if (interests.some((i) => i.toLowerCase().includes('spiritual') || i.toLowerCase().includes('religious'))) {
    return 'Religious Trip';
  }
  return 'Adventure';
}

function addDaysToIso(isoDate: string, days: number): string {
  const dt = new Date(`${isoDate}T00:00:00`);
  dt.setDate(dt.getDate() + days);
  return dt.toISOString().slice(0, 10);
}

export const UnplannedOnboardingPage: React.FC = () => {
  const { user } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const prefersReduced = useReducedMotion();

  const [step, setStep] = useState<number>(1);
  const [maxStepReached, setMaxStepReached] = useState<number>(1);
  const [state, setState] = useState<UnplannedTripState>(() => createInitialUnplannedState());
  const [submitting, setSubmitting] = useState(false);

  const breakdown = useMemo(() => calculateUnplannedBudget(state), [state]);

  const goToStep = useCallback((nextStep: number) => {
    const clamped = Math.max(1, Math.min(STEPS.length, nextStep));
    setStep(clamped);
    setMaxStepReached((prev) => Math.max(prev, clamped));
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const handleSelectDestination = useCallback((dest: RankedDestinationRecommendation) => {
    setState((prev) => {
      const exists = prev.stops.some((s) => s.destinationId === dest.id);
      if (exists) {
        const nextStops = prev.stops.filter((s) => s.destinationId !== dest.id);
        return { ...prev, stops: nextStops };
      }
      const newStop: ItineraryStop = {
        id: `stop-${dest.id}`,
        destinationId: dest.id,
        name: dest.name,
        location: dest.location,
        nights: Math.max(1, dest.recommendedNights || 1),
        imageUrl: dest.imageUrl,
      };
      return {
        ...prev,
        stops: [...prev.stops, newStop],
      };
    });
  }, []);

  const handleSelectHotel = useCallback((stopId: string, hotel: UnplannedHotelOption | null) => {
    setState((prev) => ({
      ...prev,
      selectedHotels: { ...prev.selectedHotels, [stopId]: hotel },
      skippedHotels: { ...prev.skippedHotels, [stopId]: false },
    }));
  }, []);

  const handleSkipHotel = useCallback((stopId: string, skipped: boolean) => {
    setState((prev) => ({
      ...prev,
      skippedHotels: { ...prev.skippedHotels, [stopId]: skipped },
      selectedHotels: skipped
        ? { ...prev.selectedHotels, [stopId]: null }
        : prev.selectedHotels,
    }));
  }, []);

  const handleToggleRestaurant = useCallback(
    (stopId: string, restaurant: UnplannedRestaurantOption) => {
      setState((prev) => {
        const current = prev.selectedRestaurants[stopId] ?? [];
        const exists = current.some((r) => r.id === restaurant.id);
        const updated = exists
          ? current.filter((r) => r.id !== restaurant.id)
          : [...current, restaurant];
        return {
          ...prev,
          selectedRestaurants: { ...prev.selectedRestaurants, [stopId]: updated },
        };
      });
    },
    []
  );

  const handleSkipToDashboard = () => {
    setOnboardingCompleted(true);
    navigate('/dashboard', { replace: true });
  };

  const handleGoDashboard = async () => {
    setSubmitting(true);
    try {
      const stops = state.stops;
      const totalNights = Math.max(
        1,
        stops.reduce((sum, s) => sum + Math.max(1, s.nights), 0)
      );
      const { startDate } = getUpcomingWeekendDates();
      const endDate = addDaysToIso(startDate, totalNights);

      const stopNames = stops.map((s) => s.name);
      const tripTitle =
        stopNames.length > 1
          ? `${stopNames.slice(0, 2).join(' & ')}${stopNames.length > 2 ? ' +' : ''} Adventure`
          : `${stopNames[0] ?? 'Weekend'} Discovery Trip`;
      const destinationChain = stopNames.join(' → ') || 'Weekend Destination';
      const purpose = mapGroupAndInterestsToPurpose(state.groupType, state.interests);

      const notes = `Unplanned AI Discovery Trip (${state.groupType}, ${
        state.adults + state.children
      } travelers). Interests: ${state.interests.slice(0, 4).join(', ')}. Travel via: ${state.travelMethods
        .slice(0, 3)
        .join(', ')}.`;

      const trip = await dataService.createTrip(user, {
        title: tripTitle,
        startingPoint: state.startingLocation.trim() || 'Home City',
        destination: destinationChain,
        purpose,
        startDate,
        endDate,
        totalBudget: Math.max(1, state.overallBudget),
        currency: state.currency || 'INR',
        notes,
      });

      await dataService.saveBudgetCategories(
        trip.id,
        [
          {
            category: 'transport',
            allocatedAmount: breakdown.transportation + breakdown.localTransport,
          },
          { category: 'accommodation', allocatedAmount: breakdown.hotel },
          { category: 'food', allocatedAmount: breakdown.food },
          { category: 'activities', allocatedAmount: breakdown.activities },
          { category: 'other', allocatedAmount: breakdown.other },
        ],
        user.id
      );

      for (const rawName of state.memberNames) {
        const cleanName = rawName.trim();
        if (!cleanName) continue;
        const slug = cleanName.toLowerCase().replace(/[^a-z0-9]+/g, '.') || 'traveler';
        try {
          await dataService.inviteMember(
            trip.id,
            {
              name: cleanName,
              email: `${slug}@weekora.app`,
              role: 'member',
            },
            user.id
          );
        } catch {
          // Ignore duplicate email entries
        }
      }

      // Persist selected hotels, restaurants, and top attractions, and build a multi-day itinerary
      const itineraryDays: ItineraryDay[] = [];
      let dayCounter = 1;

      for (const stop of stops) {
        const catalog = getDestinationCatalogEntry(stop.destinationId || stop.name);
        const selectedHotel = state.selectedHotels[stop.id];
        const selectedRests = state.selectedRestaurants[stop.id] ?? [];

        if (selectedHotel && !state.skippedHotels[stop.id]) {
          await dataService.addSavedHotel({
            tripId: trip.id,
            name: selectedHotel.name,
            address: selectedHotel.location,
            pricePerNight: selectedHotel.pricePerNight,
            currency: state.currency || 'INR',
            rating: selectedHotel.rating,
            availability: 'Available',
            amenities: [selectedHotel.category, 'Wi-Fi'],
            imageUrl: selectedHotel.imageUrl,
            isIndicative: true,
            source: 'demo',
            addedBy: user.id,
          });
        }

        for (const rest of selectedRests) {
          await dataService.addSavedPlace({
            tripId: trip.id,
            name: rest.name,
            address: rest.location,
            category: `Restaurant · ${rest.cuisine}`,
            description: rest.description,
            rating: rest.rating,
            imageUrl: rest.imageUrl,
            source: 'demo',
            addedBy: user.id,
          });
        }

        for (const attraction of catalog.popularAttractions.slice(0, 2)) {
          await dataService.addSavedPlace({
            tripId: trip.id,
            name: attraction,
            address: stop.location,
            category: 'Attraction',
            description: `Popular highlight in ${stop.name}.`,
            rating: 4.5,
            imageUrl: stop.imageUrl,
            source: 'demo',
            addedBy: user.id,
          });
        }

        // Create itinerary days for this stop
        const nightsForStop = Math.max(1, stop.nights);
        for (let n = 0; n < nightsForStop; n += 1) {
          const dayDate = addDaysToIso(startDate, dayCounter - 1);
          const activities: ItineraryActivity[] = [];

          const attractionA =
            catalog.popularAttractions[(n * 2) % catalog.popularAttractions.length] ??
            `${stop.name} Sightseeing`;
          const attractionB =
            catalog.popularAttractions[(n * 2 + 1) % catalog.popularAttractions.length];

          activities.push({
            id: `act-${stop.id}-${dayCounter}-1`,
            time: '09:00',
            endTime: '11:30',
            title: attractionA,
            description: `Explore ${attractionA} in ${stop.name}.`,
            location: stop.location,
            estimatedCost: Math.round(breakdown.activities / Math.max(1, totalNights * 2)),
            category: 'activities',
          });

          const restPick = selectedRests[n % Math.max(1, selectedRests.length)];
          activities.push({
            id: `act-${stop.id}-${dayCounter}-2`,
            time: '13:00',
            endTime: '14:30',
            title: restPick ? `Lunch at ${restPick.name}` : `Local Lunch in ${stop.name}`,
            description: restPick
              ? `${restPick.cuisine} specialty — ${restPick.description}`
              : `Try ${catalog.localFoods[0]?.name ?? 'regional specialties'}.`,
            location: restPick?.location ?? stop.location,
            estimatedCost: restPick
              ? restPick.estimatedPrice
              : Math.round(breakdown.food / Math.max(1, totalNights * 2)),
            category: 'food',
          });

          if (attractionB && attractionB !== attractionA) {
            activities.push({
              id: `act-${stop.id}-${dayCounter}-3`,
              time: '16:00',
              endTime: '18:30',
              title: attractionB,
              description: `Afternoon visit to ${attractionB}.`,
              location: stop.location,
              estimatedCost: Math.round(breakdown.activities / Math.max(1, totalNights * 2)),
              category: 'activities',
            });
          }

          if (selectedHotel && !state.skippedHotels[stop.id]) {
            activities.push({
              id: `act-${stop.id}-${dayCounter}-4`,
              time: '20:00',
              endTime: '21:30',
              title: `Stay at ${selectedHotel.name}`,
              description: `${selectedHotel.category} in ${selectedHotel.location}.`,
              location: selectedHotel.location,
              estimatedCost: selectedHotel.pricePerNight,
              category: 'accommodation',
            });
          }

          itineraryDays.push({
            dayNumber: dayCounter,
            date: dayDate,
            theme: `${stop.name} — Day ${n + 1}`,
            routeSummary:
              dayCounter === 1
                ? `${state.startingLocation} → ${stop.name}`
                : `${stop.name} Local Exploration`,
            activities,
          });
          dayCounter += 1;
        }
      }

      if (itineraryDays.length > 0) {
        await dataService.saveItinerary({
          id: `itin-unplanned-${Date.now()}`,
          tripId: trip.id,
          status: 'draft',
          source: 'demo',
          preferences: {
            pace: 'balanced',
            interests: state.interests,
            notes,
          },
          days: itineraryDays,
          tips: [
            `Preferred transit: ${state.travelMethods.join(', ')}.`,
            breakdown.isOverBudget
              ? 'Estimated spend exceeds your target budget — review cost-saving options in Budget & Expenses.'
              : 'Your estimated plan fits comfortably within your target budget.',
          ],
          estimatedTotalCost: breakdown.totalEstimated,
          costBreakdown: {
            transport: breakdown.transportation + breakdown.localTransport,
            accommodation: breakdown.hotel,
            food: breakdown.food,
            activities: breakdown.activities,
            emergency: breakdown.other,
          },
          generatedAt: new Date().toISOString(),
        });
      }

      saveUnplannedSummary({
        ...state,
        tripId: trip.id,
        mode: 'unplanned',
        budgetBreakdown: breakdown,
        completedAt: new Date().toISOString(),
      });
      setActiveTripMode('unplanned');
      setOnboardingCompleted(true);

      showToast(`"${trip.title}" created and added to your Dashboard!`, 'success');
      navigate('/dashboard', { replace: true });
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : 'Unable to save unplanned trip.',
        'error'
      );
    } finally {
      setSubmitting(false);
    }
  };

  const progressPercent = (step / STEPS.length) * 100;

  return (
    <div className="min-h-screen bg-transparent text-[var(--gw-ink)] flex flex-col">
      {/* Floating Glass Top Progress Header */}
      <div className="sticky top-0 z-30 max-w-6xl w-full mx-auto px-4 sm:px-6 pt-3">
        <header className="gw-glass rounded-[20px] overflow-visible">
          <div className="px-4 sm:px-5 h-16 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-[10px] bg-[var(--gw-accent)] text-[var(--gw-accent-ink)] shadow-xs">
                <Compass className="h-5 w-5" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-base font-bold tracking-tight font-display text-[var(--gw-ink)] leading-none">
                    Weekora
                  </span>
                  <Badge variant="accent" className="hidden sm:inline-flex text-[10px] py-0.5">
                    <Sparkles className="h-3 w-3" />
                    Unplanned AI Discovery
                  </Badge>
                </div>
                <span className="text-[11px] font-medium text-[var(--gw-muted)]">
                  Step {step} of {STEPS.length} · {STEPS[step - 1].label}
                </span>
              </div>
            </div>

            <div className="flex items-center gap-2 sm:gap-3">
              <GlassControls />
              <Link
                to="/plan-mode"
                className="inline-flex items-center gap-1 text-xs font-medium text-[var(--gw-muted)] hover:text-[var(--gw-ink)]"
              >
                <ArrowLeftRight className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Mode</span>
              </Link>
              <button
                type="button"
                onClick={handleSkipToDashboard}
                className="inline-flex items-center gap-1 text-xs font-medium text-[var(--gw-muted)] hover:text-[var(--gw-ink)] cursor-pointer"
              >
                <span className="hidden sm:inline">Skip</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>

          {/* Scrollable Step Pills Bar */}
          <div className="px-4 sm:px-5 py-2 border-t border-[var(--gw-border)] overflow-x-auto">
            <div className="flex items-center gap-1.5 min-w-max">
              {STEPS.map((s) => {
                const Icon = s.icon;
                const isCurrent = step === s.id;
                const isCompleted = step > s.id;
                const isReachable = s.id <= maxStepReached;

                return (
                  <button
                    key={s.id}
                    type="button"
                    disabled={!isReachable}
                    onClick={() => isReachable && goToStep(s.id)}
                    className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-medium transition-all whitespace-nowrap ${
                      isCurrent
                        ? 'bg-[var(--gw-accent)] text-[var(--gw-accent-ink)] shadow-xs'
                        : isCompleted
                          ? 'bg-[var(--gw-input-bg)] text-[var(--gw-ink)] border border-[var(--gw-border)] hover:opacity-90 cursor-pointer'
                          : isReachable
                            ? 'text-[var(--gw-muted)] hover:bg-[var(--gw-input-bg)] cursor-pointer'
                            : 'text-[var(--gw-muted)] opacity-45 cursor-not-allowed'
                    }`}
                  >
                    {isCompleted ? (
                      <Check className="h-3 w-3" />
                    ) : (
                      <Icon className="h-3 w-3" />
                    )}
                    <span>
                      {s.id}. {s.label}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Animated Progress Bar */}
          <div className="h-1 w-full bg-[var(--gw-border)] overflow-hidden rounded-b-[20px]">
            <motion.div
              className="h-full bg-[var(--gw-accent)]"
              initial={false}
              animate={{ width: `${progressPercent}%` }}
              transition={
                prefersReduced
                  ? { duration: 0 }
                  : { type: 'spring', stiffness: 280, damping: 30 }
              }
            />
          </div>
        </header>
      </div>

      {/* Main Centered Step Container */}
      <main className="flex-1 w-full max-w-5xl mx-auto px-4 sm:px-6 py-8 sm:py-10">
        <div className="mb-5 flex items-center justify-between text-xs font-medium text-slate-500">
          <span className="inline-flex items-center gap-1.5">
            <MapPin className="h-3.5 w-3.5 text-[#0F5C5C]" />
            Step <strong className="text-slate-900">{step}</strong> of {STEPS.length} ·{' '}
            {STEPS[step - 1].label}
          </span>
          <span>{Math.round(progressPercent)}% complete</span>
        </div>

        <AnimatePresence mode="wait">
          <motion.div
            key={step}
            initial={prefersReduced ? { opacity: 1 } : { opacity: 0, x: 18 }}
            animate={{ opacity: 1, x: 0 }}
            exit={prefersReduced ? { opacity: 0 } : { opacity: 0, x: -18 }}
            transition={
              prefersReduced ? { duration: 0 } : { duration: 0.24, ease: [0.22, 1, 0.36, 1] }
            }
          >
            {step === 1 && (
              <UnplannedStepBudget
                overallBudget={state.overallBudget}
                currency={state.currency as OnboardingCurrency}
                budgetTier={state.budgetTier}
                onChange={(patch) => setState((prev) => ({ ...prev, ...patch }))}
                onBack={() => navigate('/plan-mode')}
                onNext={() => goToStep(2)}
              />
            )}

            {step === 2 && (
              <UnplannedStepMembers
                groupType={state.groupType as OnboardingGroupType}
                adults={state.adults}
                children={state.children}
                memberNames={state.memberNames}
                onChange={(patch) => setState((prev) => ({ ...prev, ...patch }))}
                onBack={() => goToStep(1)}
                onNext={() => goToStep(3)}
              />
            )}

            {step === 3 && (
              <UnplannedStepInterests
                interests={state.interests}
                onChange={(interests) => setState((prev) => ({ ...prev, interests }))}
                onBack={() => goToStep(2)}
                onNext={() => goToStep(4)}
              />
            )}

            {step === 4 && (
              <UnplannedStepTransport
                travelMethods={state.travelMethods}
                onChange={(travelMethods) => setState((prev) => ({ ...prev, travelMethods }))}
                onBack={() => goToStep(3)}
                onNext={() => goToStep(5)}
              />
            )}

            {step === 5 && (
              <UnplannedStepLocation
                startingLocation={state.startingLocation}
                locationSource={state.locationSource}
                detectedCoords={state.detectedCoords}
                onChange={(patch) => setState((prev) => ({ ...prev, ...patch }))}
                onBack={() => goToStep(4)}
                onNext={() => goToStep(6)}
              />
            )}

            {step === 6 && (
              <UnplannedStepDestinations
                state={state}
                onSelectDestination={handleSelectDestination}
                onBack={() => goToStep(5)}
                onNext={() => goToStep(7)}
              />
            )}

            {step === 7 && (
              <UnplannedStepItinerary
                stops={state.stops}
                currency={state.currency as OnboardingCurrency}
                onChangeStops={(stops) => setState((prev) => ({ ...prev, stops }))}
                onBack={() => goToStep(6)}
                onNext={() => goToStep(8)}
              />
            )}

            {step === 8 && (
              <UnplannedStepStays
                stops={state.stops}
                currency={state.currency as OnboardingCurrency}
                selectedHotels={state.selectedHotels}
                skippedHotels={state.skippedHotels}
                onSelectHotel={handleSelectHotel}
                onSkipHotel={handleSkipHotel}
                onBack={() => goToStep(7)}
                onNext={() => goToStep(9)}
              />
            )}

            {step === 9 && (
              <UnplannedStepFood
                stops={state.stops}
                currency={state.currency as OnboardingCurrency}
                selectedRestaurants={state.selectedRestaurants}
                onToggleRestaurant={handleToggleRestaurant}
                onBack={() => goToStep(8)}
                onNext={() => goToStep(10)}
              />
            )}

            {step === 10 && (
              <UnplannedStepWeather
                stops={state.stops}
                onBack={() => goToStep(9)}
                onNext={() => goToStep(11)}
              />
            )}

            {step === 11 && (
              <UnplannedStepAiPlan
                state={state}
                breakdown={breakdown}
                onBack={() => goToStep(10)}
                onNext={() => goToStep(12)}
              />
            )}

            {step === 12 && (
              <UnplannedStepFinish
                state={state}
                breakdown={breakdown}
                submitting={submitting}
                onBack={() => goToStep(11)}
                onGoDashboard={handleGoDashboard}
              />
            )}
          </motion.div>
        </AnimatePresence>
      </main>
    </div>
  );
};
