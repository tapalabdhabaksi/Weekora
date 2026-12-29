import React, { useCallback, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import {
  ArrowLeftRight,
  ArrowRight,
  Check,
  CloudSun,
  Compass,
  MapPin,
  Sparkles,
  Users,
  Wallet,
} from 'lucide-react';
import { StepBudget } from '../components/onboarding/StepBudget';
import { StepExplore } from '../components/onboarding/StepExplore';
import { StepMembers } from '../components/onboarding/StepMembers';
import { StepReview } from '../components/onboarding/StepReview';
import { StepRoute } from '../components/onboarding/StepRoute';
import { StepWeather } from '../components/onboarding/StepWeather';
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
  type OnboardingWeatherPreview,
} from '../services/onboardingData';
import { setActiveTripMode } from '../services/unplannedData';
import type { TripPurpose } from '../types';

const STEPS = [
  { id: 1, label: 'Route', icon: MapPin },
  { id: 2, label: 'Budget', icon: Wallet },
  { id: 3, label: 'Travelers', icon: Users },
  { id: 4, label: 'Explore', icon: Compass },
  { id: 5, label: 'Weather', icon: CloudSun },
  { id: 6, label: 'Review', icon: Sparkles },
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

export const OnboardingPage: React.FC = () => {
  const { user } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const prefersReduced = useReducedMotion();

  const [step, setStep] = useState<number>(1);
  const [maxStepReached, setMaxStepReached] = useState<number>(1);
  const [state, setState] = useState<OnboardingState>(() => createInitialOnboardingState());
  const [submitting, setSubmitting] = useState(false);

  const goToStep = useCallback((nextStep: number) => {
    const clamped = Math.max(1, Math.min(STEPS.length, nextStep));
    setStep(clamped);
    setMaxStepReached((prev) => Math.max(prev, clamped));
    window.scrollTo({ top: 0, behavior: 'smooth' });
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

  const handleWeatherLoaded = useCallback((preview: OnboardingWeatherPreview) => {
    setState((prev) => ({ ...prev, weatherPreview: preview }));
  }, []);

  const handleSkip = () => {
    setOnboardingCompleted(true);
    navigate('/dashboard', { replace: true });
  };

  const handleFinish = async () => {
    setSubmitting(true);
    try {
      const destination = state.destination.trim() || 'Weekend Destination';
      const startingPoint = state.startingPlace.trim() || 'Home City';
      const purpose = GROUP_TYPE_TO_PURPOSE[state.groupType] ?? 'Friends Trip';
      const totalTravelers = state.adults + state.children;

      const weatherNote = state.weatherPreview
        ? ` Expected weather: ${state.weatherPreview.temperature}°C, ${state.weatherPreview.condition}.`
        : '';
      const notes = `${state.groupType} trip for ${totalTravelers} traveler${
        totalTravelers === 1 ? '' : 's'
      } (${state.adults} adult${state.adults === 1 ? '' : 's'}${
        state.children > 0
          ? `, ${state.children} child${state.children === 1 ? '' : 'ren'}`
          : ''
      }).${weatherNote}`;

      const trip = await dataService.createTrip(user, {
        title: `${destination} Weekend Trip`,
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

      for (const item of state.selectedItems) {
        if (item.isHotel) {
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

      const summaryRecord: StoredOnboardingSummary = {
        ...state,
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
      <div className="sticky top-0 z-30 max-w-5xl w-full mx-auto px-4 sm:px-6 pt-3">
        <header className="gw-glass rounded-[20px] overflow-visible">
          <div className="px-4 sm:px-5 h-16 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-[10px] bg-[var(--gw-accent)] text-[var(--gw-accent-ink)] shadow-xs">
                <Compass className="h-5 w-5" />
              </div>
              <div>
                <span className="block text-base font-bold tracking-tight font-display text-[var(--gw-ink)] leading-none">
                  Weekora
                </span>
                <span className="text-[11px] font-medium text-[var(--gw-muted)]">
                  Guided Trip Planner
                </span>
              </div>
            </div>

            <div className="hidden lg:flex items-center gap-1.5">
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
                    className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium transition-all ${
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
                    <span>{s.label}</span>
                  </button>
                );
              })}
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
      <main className="flex-1 w-full max-w-4xl mx-auto px-4 sm:px-6 py-8 sm:py-10">
        <div className="mb-5 flex items-center justify-between text-xs font-medium text-slate-500">
          <span>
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
              <StepRoute
                startingPlace={state.startingPlace}
                destination={state.destination}
                startDate={state.startDate}
                endDate={state.endDate}
                onChange={(patch) => setState((prev) => ({ ...prev, ...patch }))}
                onNext={() => goToStep(2)}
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
              <StepExplore
                destination={state.destination}
                currency={state.budget.currency}
                selectedItems={state.selectedItems}
                onToggleItem={handleToggleItem}
                onBack={() => goToStep(3)}
                onNext={() => goToStep(5)}
              />
            )}

            {step === 5 && (
              <StepWeather
                destination={state.destination}
                weatherPreview={state.weatherPreview}
                onWeatherLoaded={handleWeatherLoaded}
                onBack={() => goToStep(4)}
                onNext={() => goToStep(6)}
              />
            )}

            {step === 6 && (
              <StepReview
                state={state}
                submitting={submitting}
                onBack={() => goToStep(5)}
                onFinish={handleFinish}
              />
            )}
          </motion.div>
        </AnimatePresence>
      </main>
    </div>
  );
};
