import React, { useCallback, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import {
  ArrowLeftRight,
  ArrowRight,
  BedDouble,
  CalendarRange,
  Check,
  CloudSun,
  Compass,
  Heart,
  MapPin,
  Route,
  Sparkles,
  Users,
  UtensilsCrossed,
  Wallet,
} from 'lucide-react';
import { StepBudget } from '../components/onboarding/StepBudget';
import { StepExplore } from '../components/onboarding/StepExplore';
import { StepMembers } from '../components/onboarding/StepMembers';
import { StepRoute } from '../components/onboarding/StepRoute';
import { UnplannedStepFood } from '../components/unplanned/UnplannedStepFood';
import { UnplannedStepInterests } from '../components/unplanned/UnplannedStepInterests';
import { UnplannedStepItinerary } from '../components/unplanned/UnplannedStepItinerary';
import { UnplannedStepStays } from '../components/unplanned/UnplannedStepStays';
import { UnplannedStepTransport } from '../components/unplanned/UnplannedStepTransport';
import { UnplannedStepWeather } from '../components/unplanned/UnplannedStepWeather';
import { Badge } from '../components/ui';
import { useAuth } from '../context/AuthContext';
import { GlassControls } from '../context/GlassThemeContext';
import { useToast } from '../context/ToastContext';
import * as dataService from '../services/dataService';
import {
  createInitialOnboardingState,
  saveOnboardingSummary,
  setOnboardingCompleted,
  type OnboardingExploreItem,
  type OnboardingGroupType,
  type OnboardingState,
} from '../services/onboardingData';
import {
  getDestinationCatalogEntry,
  setActiveTripMode,
  type ItineraryStop,
  type UnplannedHotelOption,
  type UnplannedRestaurantOption,
} from '../services/unplannedData';
import type { TripPurpose } from '../types';

const STEPS = [
  { id: 1, label: 'Route', icon: MapPin },
  { id: 2, label: 'Budget', icon: Wallet },
  { id: 3, label: 'Members', icon: Users },
  { id: 4, label: 'Interests', icon: Heart },
  { id: 5, label: 'Transport', icon: Route },
  { id: 6, label: 'Destinations', icon: Compass },
  { id: 7, label: 'Journey', icon: CalendarRange },
  { id: 8, label: 'Stays', icon: BedDouble },
  { id: 9, label: 'Food', icon: UtensilsCrossed },
  { id: 10, label: 'Weather', icon: CloudSun },
] as const;

const GROUP_TYPE_TO_PURPOSE: Record<OnboardingGroupType, TripPurpose> = {
  Solo: 'Solo Travel',
  Couple: 'Couple Trip',
  Family: 'Family Vacation',
  Friends: 'Friends Trip',
  'Custom Group': 'Adventure',
};

export interface StoredOnboardingSummary extends OnboardingState {
  tripId?: string;
  completedAt?: string;
}

function computeNights(startDate: string, endDate: string): number {
  try {
    const s = new Date(`${startDate}T00:00:00`);
    const e = new Date(`${endDate}T00:00:00`);
    const diff = Math.round((e.getTime() - s.getTime()) / (1000 * 60 * 60 * 24));
    return Math.max(1, diff);
  } catch {
    return 1;
  }
}

function buildPrimaryStop(destination: string, nights: number): ItineraryStop {
  const cleanName = destination.trim() || 'Darjeeling';
  const catalog = getDestinationCatalogEntry(cleanName);
  return {
    id: `stop-planned-${cleanName.toLowerCase().replace(/[^a-z0-9]+/g, '-') || 'main'}`,
    destinationId: catalog.id,
    name: cleanName,
    location: catalog.location,
    nights: Math.max(1, nights),
    imageUrl: catalog.imageUrl,
  };
}

export const OnboardingPage: React.FC = () => {
  const { user } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const prefersReduced = useReducedMotion();

  const [step, setStep] = useState<number>(1);
  const [maxStepReached, setMaxStepReached] = useState<number>(1);
  const [state, setState] = useState<OnboardingState>(() => ({
    ...createInitialOnboardingState(),
    interests: ['Weekend Escape', 'Nature & Mountains'],
    travelMethods: ['Any Available Option'],
    stops: [],
    selectedHotelsByStop: {},
    skippedHotels: {},
    selectedRestaurantsByStop: {},
  }));
  const [submitting, setSubmitting] = useState(false);

  const effectiveStops = useMemo<ItineraryStop[]>(() => {
    if (state.stops && state.stops.length > 0) return state.stops;
    const nights = computeNights(state.startDate, state.endDate);
    return [buildPrimaryStop(state.destination, nights)];
  }, [state.stops, state.destination, state.startDate, state.endDate]);

  const goToStep = useCallback((nextStep: number) => {
    const clamped = Math.max(1, Math.min(STEPS.length, nextStep));
    setStep(clamped);
    setMaxStepReached((prev) => Math.max(prev, clamped));
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const handleRouteNext = useCallback(() => {
    setState((prev) => {
      const nights = computeNights(prev.startDate, prev.endDate);
      const primary = buildPrimaryStop(prev.destination, nights);
      const existing = prev.stops ?? [];
      const nextStops =
        existing.length === 0
          ? [primary]
          : [
              {
                ...existing[0],
                destinationId: primary.destinationId,
                name: primary.name,
                location: primary.location,
                imageUrl: primary.imageUrl,
              },
              ...existing.slice(1),
            ];
      return { ...prev, stops: nextStops };
    });
    goToStep(2);
  }, [goToStep]);

  const handleChangeStops = useCallback((stops: ItineraryStop[]) => {
    setState((prev) => ({
      ...prev,
      stops,
      destination:
        stops.length > 0
          ? stops.map((s) => s.name).join(' → ')
          : prev.destination,
    }));
  }, []);

  const handleToggleItem = useCallback((item: OnboardingExploreItem) => {
    setState((prev) => {
      const exists = prev.selectedItems.some((i) => i.id === item.id);
      return {
        ...prev,
        selectedItems: exists
          ? prev.selectedItems.filter((i) => i.id !== item.id)
          : [...prev.selectedItems, item],
      };
    });
  }, []);

  const handleSelectHotel = useCallback((stopId: string, hotel: UnplannedHotelOption | null) => {
    setState((prev) => ({
      ...prev,
      selectedHotelsByStop: { ...(prev.selectedHotelsByStop ?? {}), [stopId]: hotel },
      skippedHotels: { ...(prev.skippedHotels ?? {}), [stopId]: false },
    }));
  }, []);

  const handleSkipHotel = useCallback((stopId: string, skipped: boolean) => {
    setState((prev) => ({
      ...prev,
      skippedHotels: { ...(prev.skippedHotels ?? {}), [stopId]: skipped },
      selectedHotelsByStop: skipped
        ? { ...(prev.selectedHotelsByStop ?? {}), [stopId]: null }
        : prev.selectedHotelsByStop ?? {},
    }));
  }, []);

  const handleToggleRestaurant = useCallback(
    (stopId: string, restaurant: UnplannedRestaurantOption) => {
      setState((prev) => {
        const map = prev.selectedRestaurantsByStop ?? {};
        const current = map[stopId] ?? [];
        const exists = current.some((r) => r.id === restaurant.id);
        const updated = exists
          ? current.filter((r) => r.id !== restaurant.id)
          : [...current, restaurant];
        return {
          ...prev,
          selectedRestaurantsByStop: { ...map, [stopId]: updated },
        };
      });
    },
    []
  );

  const handleSkip = () => {
    setOnboardingCompleted(true);
    navigate('/dashboard', { replace: true });
  };

  const handleFinish = async () => {
    setSubmitting(true);
    try {
      const destination =
        effectiveStops.length > 1
          ? effectiveStops.map((s) => s.name).join(' → ')
          : state.destination.trim() || 'Weekend Destination';
      const startingPoint = state.startingPlace.trim() || 'Home City';
      const purpose = GROUP_TYPE_TO_PURPOSE[state.groupType] ?? 'Friends Trip';
      const totalTravelers = state.adults + state.children;

      const interestsNote =
        state.interests && state.interests.length > 0
          ? ` Interests: ${state.interests.slice(0, 4).join(', ')}.`
          : '';
      const transportNote =
        state.travelMethods && state.travelMethods.length > 0
          ? ` Travel via: ${state.travelMethods.slice(0, 3).join(', ')}.`
          : '';
      const weatherNote = state.weatherPreview
        ? ` Expected weather: ${state.weatherPreview.temperature}°C, ${state.weatherPreview.condition}.`
        : '';
      const notes = `${state.groupType} trip for ${totalTravelers} traveler${
        totalTravelers === 1 ? '' : 's'
      } (${state.adults} adult${state.adults === 1 ? '' : 's'}${
        state.children > 0
          ? `, ${state.children} child${state.children === 1 ? '' : 'ren'}`
          : ''
      }).${interestsNote}${transportNote}${weatherNote}`;

      const trip = await dataService.createTrip(user, {
        title:
          effectiveStops.length > 1
            ? `${effectiveStops[0].name} & ${effectiveStops[1].name} Weekend Trip`
            : `${destination} Weekend Trip`,
        startingPoint,
        destination,
        purpose,
        startDate: state.startDate,
        endDate: state.endDate,
        totalBudget: Math.max(1, state.budget.totalBudget),
        currency: state.budget.currency,
        notes,
      });

      const cats = state.budget.categories;
      await dataService.saveBudgetCategories(
        trip.id,
        [
          { category: 'transport', allocatedAmount: cats.transportation + cats.localTransport },
          { category: 'accommodation', allocatedAmount: cats.hotel },
          { category: 'food', allocatedAmount: cats.food },
          { category: 'activities', allocatedAmount: cats.activities },
          { category: 'other', allocatedAmount: cats.shopping + cats.other },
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
          // Ignore duplicate emails if the user entered the same name twice
        }
      }

      const savedHotelNames = new Set<string>();
      const savedPlaceNames = new Set<string>();

      for (const item of state.selectedItems) {
        if (item.isHotel) {
          const key = item.name.trim().toLowerCase();
          if (savedHotelNames.has(key)) continue;
          savedHotelNames.add(key);
          await dataService.addSavedHotel({
            tripId: trip.id,
            name: item.name,
            address: item.location,
            pricePerNight: item.estimatedPrice,
            currency: state.budget.currency,
            rating: item.rating,
            availability: 'Available',
            amenities: ['Wi-Fi', 'Breakfast'],
            imageUrl: item.imageUrl,
            isIndicative: true,
            source: 'demo',
            addedBy: user.id,
          });
        } else {
          const key = item.name.trim().toLowerCase();
          if (savedPlaceNames.has(key)) continue;
          savedPlaceNames.add(key);
          await dataService.addSavedPlace({
            tripId: trip.id,
            name: item.name,
            address: item.location,
            category: item.category,
            description: item.description,
            rating: item.rating,
            imageUrl: item.imageUrl,
            source: 'demo',
            addedBy: user.id,
          });
        }
      }

      // Save hotels selected in Step 8 (Stays)
      const hotelsByStop = state.selectedHotelsByStop ?? {};
      const skipped = state.skippedHotels ?? {};
      for (const [stopId, hotel] of Object.entries(hotelsByStop)) {
        if (!hotel || skipped[stopId]) continue;
        const key = hotel.name.trim().toLowerCase();
        if (savedHotelNames.has(key)) continue;
        savedHotelNames.add(key);
        await dataService.addSavedHotel({
          tripId: trip.id,
          name: hotel.name,
          address: hotel.location,
          pricePerNight: hotel.pricePerNight,
          currency: state.budget.currency,
          rating: hotel.rating,
          availability: 'Available',
          amenities: [hotel.category, 'Wi-Fi'],
          imageUrl: hotel.imageUrl,
          isIndicative: true,
          source: 'demo',
          addedBy: user.id,
        });
      }

      // Save restaurants selected in Step 9 (Food)
      const restsByStop = state.selectedRestaurantsByStop ?? {};
      for (const list of Object.values(restsByStop)) {
        for (const rest of list) {
          const key = rest.name.trim().toLowerCase();
          if (savedPlaceNames.has(key)) continue;
          savedPlaceNames.add(key);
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
      }

      const summaryRecord: StoredOnboardingSummary = {
        ...state,
        stops: effectiveStops,
        destination,
        tripId: trip.id,
        completedAt: new Date().toISOString(),
        createdAt: new Date().toISOString(),
      };
      saveOnboardingSummary(summaryRecord);
      setActiveTripMode('planned');
      setOnboardingCompleted(true);

      showToast(`"${trip.title}" is ready on your Dashboard!`, 'success');
      navigate('/dashboard', { replace: true });
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to save trip plan.', 'error');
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
                  <Badge variant="primary" className="hidden sm:inline-flex text-[10px] py-0.5">
                    <Sparkles className="h-3 w-3" />
                    Planned Trip Organizer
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
                onClick={handleSkip}
                className="inline-flex items-center gap-1 text-xs font-medium text-[var(--gw-muted)] hover:text-[var(--gw-ink)] cursor-pointer"
              >
                <span className="hidden sm:inline">Skip</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>

          {/* Scrollable Numbered Step Pills Bar */}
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
        <div className="mb-5 flex items-center justify-between text-xs font-medium text-[var(--gw-muted)]">
          <span className="inline-flex items-center gap-1.5">
            <MapPin className="h-3.5 w-3.5 text-[var(--gw-accent)]" />
            Step <strong className="text-[var(--gw-ink)]">{step}</strong> of {STEPS.length} ·{' '}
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
              <StepRoute
                startingPlace={state.startingPlace}
                destination={state.destination}
                startDate={state.startDate}
                endDate={state.endDate}
                onChange={(patch) => setState((prev) => ({ ...prev, ...patch }))}
                onNext={handleRouteNext}
              />
            )}

            {step === 2 && (
              <StepBudget
                budget={state.budget}
                onChange={(budget) => setState((prev) => ({ ...prev, budget }))}
                onBack={() => goToStep(1)}
                onNext={() => goToStep(3)}
              />
            )}

            {step === 3 && (
              <StepMembers
                groupType={state.groupType}
                adults={state.adults}
                children={state.children}
                memberNames={state.memberNames}
                onChange={(patch) => setState((prev) => ({ ...prev, ...patch }))}
                onBack={() => goToStep(2)}
                onNext={() => goToStep(4)}
              />
            )}

            {step === 4 && (
              <UnplannedStepInterests
                interests={state.interests ?? []}
                onChange={(interests) => setState((prev) => ({ ...prev, interests }))}
                onBack={() => goToStep(3)}
                onNext={() => goToStep(5)}
              />
            )}

            {step === 5 && (
              <UnplannedStepTransport
                travelMethods={state.travelMethods ?? []}
                onChange={(travelMethods) => setState((prev) => ({ ...prev, travelMethods }))}
                onBack={() => goToStep(4)}
                onNext={() => goToStep(6)}
              />
            )}

            {step === 6 && (
              <StepExplore
                destination={effectiveStops[0]?.name || state.destination}
                stops={effectiveStops}
                currency={state.budget.currency}
                selectedItems={state.selectedItems}
                onToggleItem={handleToggleItem}
                onBack={() => goToStep(5)}
                onNext={() => goToStep(7)}
              />
            )}

            {step === 7 && (
              <UnplannedStepItinerary
                stops={effectiveStops}
                currency={state.budget.currency}
                onChangeStops={handleChangeStops}
                onBack={() => goToStep(6)}
                onNext={() => goToStep(8)}
              />
            )}

            {step === 8 && (
              <UnplannedStepStays
                stops={effectiveStops}
                currency={state.budget.currency}
                selectedHotels={state.selectedHotelsByStop ?? {}}
                skippedHotels={state.skippedHotels ?? {}}
                onSelectHotel={handleSelectHotel}
                onSkipHotel={handleSkipHotel}
                onBack={() => goToStep(7)}
                onNext={() => goToStep(9)}
              />
            )}

            {step === 9 && (
              <UnplannedStepFood
                stops={effectiveStops}
                currency={state.budget.currency}
                selectedRestaurants={state.selectedRestaurantsByStop ?? {}}
                onToggleRestaurant={handleToggleRestaurant}
                onBack={() => goToStep(8)}
                onNext={() => goToStep(10)}
              />
            )}

            {step === 10 && (
              <UnplannedStepWeather
                stops={effectiveStops}
                nextLabel="Go Dashboard"
                submitting={submitting}
                onBack={() => goToStep(9)}
                onNext={handleFinish}
              />
            )}
          </motion.div>
        </AnimatePresence>
      </main>
    </div>
  );
};
