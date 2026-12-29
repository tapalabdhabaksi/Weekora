import React, { useMemo, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  CloudSun,
  Compass,
  Hotel,
  Lightbulb,
  MapPin,
  Navigation,
  RotateCcw,
  SkipForward,
  Sparkles,
  Utensils,
  Wallet,
} from 'lucide-react';
import type {
  BudgetCategory,
  BudgetCategoryType,
  SavedHotel,
  SavedPlace,
  Trip,
  TripItinerary,
  TripMember,
  UserProfile,
} from '../../types';
import {
  buildContextualAiAssistant,
  resolveWorkspaceContext,
  type WorkspaceContext,
} from '../../services/workspaceAssistant';
import { getDestinationCatalogEntry } from '../../services/unplannedData';
import {
  AlertBanner,
  Badge,
  Button,
  Card,
  ProgressBar,
  type BadgeVariant,
} from '../ui';

export interface AiAssistantTabProps {
  trip: Trip;
  currentUser: UserProfile;
  members: TripMember[];
  budgetCategories: BudgetCategory[];
  savedPlaces: SavedPlace[];
  savedHotels: SavedHotel[];
  itinerary: TripItinerary | null;
  workspaceContext?: WorkspaceContext;
  onAddPlace: (place: Omit<SavedPlace, 'id' | 'createdAt'>) => Promise<void>;
  onAddHotel: (hotel: Omit<SavedHotel, 'id' | 'createdAt'>) => Promise<void>;
  onAddActivityToItinerary: (activity: {
    title: string;
    description: string;
    location?: string;
    estimatedCost: number;
    category: BudgetCategoryType;
  }) => Promise<void>;
  onNavigateTab: (tab: string) => void;
}

type AssistantCategory =
  | 'All'
  | 'Places to Visit'
  | 'Hotels'
  | 'Restaurants'
  | 'Popular Local Food'
  | 'Budget Optimization'
  | 'Transportation'
  | 'Activities'
  | 'Weather-Based Suggestions';

type SuggestionPriority = 'High Priority' | 'Recommended' | 'Nice to Have';

interface AssistantSuggestionCard {
  id: string;
  category: Exclude<AssistantCategory, 'All'>;
  priority: SuggestionPriority;
  title: string;
  description: string;
  reason: string;
  location?: string;
  estimatedCost?: number;
  rating?: number;
  imageUrl?: string;
  actionType: 'place' | 'hotel' | 'itinerary';
  budgetCategory: BudgetCategoryType;
  targetTab: 'places' | 'hotels' | 'itinerary';
  hotelMeta?: {
    amenities: string[];
    stayCategory: string;
  };
}

const FILTER_CATEGORIES: readonly AssistantCategory[] = [
  'All',
  'Places to Visit',
  'Hotels',
  'Restaurants',
  'Popular Local Food',
  'Budget Optimization',
  'Transportation',
  'Activities',
  'Weather-Based Suggestions',
] as const;

const PRIORITY_BADGE_VARIANT: Record<SuggestionPriority, BadgeVariant> = {
  'High Priority': 'warning',
  Recommended: 'primary',
  'Nice to Have': 'default',
};

function normalize(val: string): string {
  return val.trim().toLowerCase();
}

function formatCurrency(amount: number, currency: string): string {
  const safeCurrency = currency || 'INR';
  const locale = safeCurrency === 'INR' ? 'en-IN' : 'en-US';
  try {
    return new Intl.NumberFormat(locale, {
      style: 'currency',
      currency: safeCurrency,
      maximumFractionDigits: 0,
    }).format(Math.round(amount));
  } catch {
    return `${safeCurrency} ${Math.round(amount).toLocaleString()}`;
  }
}

function CategoryIcon({ category }: { category: Exclude<AssistantCategory, 'All'> }) {
  const cls = 'h-3.5 w-3.5';
  switch (category) {
    case 'Places to Visit':
      return <Compass className={cls} />;
    case 'Hotels':
      return <Hotel className={cls} />;
    case 'Restaurants':
    case 'Popular Local Food':
      return <Utensils className={cls} />;
    case 'Budget Optimization':
      return <Wallet className={cls} />;
    case 'Transportation':
      return <Navigation className={cls} />;
    case 'Weather-Based Suggestions':
      return <CloudSun className={cls} />;
    default:
      return <Lightbulb className={cls} />;
  }
}

export const AiAssistantTab: React.FC<AiAssistantTabProps> = ({
  trip,
  currentUser,
  members,
  budgetCategories,
  savedPlaces,
  savedHotels,
  itinerary,
  workspaceContext,
  onAddPlace,
  onAddHotel,
  onAddActivityToItinerary,
  onNavigateTab,
}) => {
  const prefersReduced = useReducedMotion();

  const context = useMemo(
    () =>
      workspaceContext ??
      resolveWorkspaceContext({
        trip,
        members,
        budgetCategories,
        savedPlaces,
        savedHotels,
        itinerary,
      }),
    [
      workspaceContext,
      trip,
      members,
      budgetCategories,
      savedPlaces,
      savedHotels,
      itinerary,
    ]
  );

  const assistant = useMemo(
    () => buildContextualAiAssistant(context),
    [context]
  );

  // Build the unified suggestion deck across all 8 categories
  const allSuggestions = useMemo<AssistantSuggestionCard[]>(() => {
    const primaryDest = context.destinations[0] || trip.destination;
    const catalog = getDestinationCatalogEntry(primaryDest);
    const deck: AssistantSuggestionCard[] = [];

    // 1. Weather-Based Suggestions (High Priority when rain/alert)
    assistant.weatherSections.slice(0, 2).forEach((w, idx) => {
      const highRain = w.rainProbability >= 50 || w.alerts.length > 0;
      const indoorPick = w.indoorAlternatives[0];
      deck.push({
        id: `weather-${idx}-${w.destination}`,
        category: 'Weather-Based Suggestions',
        priority: highRain ? 'High Priority' : 'Recommended',
        title: highRain && indoorPick
          ? `Rain Backup: ${indoorPick}`
          : `Weather-Ready Plan for ${w.destination}`,
        description: w.travelRecommendation,
        reason: highRain
          ? `${w.rainProbability}% rain probability forecast in ${w.destination} (${w.currentTemp}°C). Carry: ${w.essentialsToCarry.slice(0, 3).join(', ')}.`
          : `Forecast shows ${w.condition} around ${w.currentTemp}°C — pack ${w.essentialsToCarry.slice(0, 2).join(' & ')}.`,
        location: w.destination,
        estimatedCost: highRain ? 400 : 0,
        imageUrl: catalog.imageUrl,
        actionType: 'itinerary',
        budgetCategory: 'activities',
        targetTab: 'itinerary',
      });
    });

    // 2. Places to Visit
    assistant.smartRecommendations.bestPlaces.slice(0, 4).forEach((p, idx) => {
      deck.push({
        id: `place-${idx}-${p.name}`,
        category: 'Places to Visit',
        priority: idx === 0 ? 'High Priority' : 'Recommended',
        title: p.name,
        description: p.description,
        reason: `Top-rated ${p.category.toLowerCase()} stop (${p.rating.toFixed(1)}★) matching your ${context.purpose.toLowerCase()} in ${p.location}.`,
        location: p.location,
        estimatedCost: 300,
        rating: p.rating,
        imageUrl: catalog.imageUrl,
        actionType: 'place',
        budgetCategory: 'activities',
        targetTab: 'places',
      });
    });

    // 3. Hotels
    assistant.smartRecommendations.budgetHotels.slice(0, 3).forEach((h, idx) => {
      const matchedHotel = catalog.hotels.find(
        (ch) => normalize(ch.name) === normalize(h.name)
      );
      deck.push({
        id: `hotel-${idx}-${h.name}`,
        category: 'Hotels',
        priority: idx === 0 ? 'High Priority' : 'Recommended',
        title: h.name,
        description: h.description,
        reason: `Fits your ${formatCurrency(context.budgetPerPerson, context.currency)}/person budget target with a ${h.rating.toFixed(1)}★ rating in ${h.location}.`,
        location: h.location,
        estimatedCost: h.pricePerNight,
        rating: h.rating,
        imageUrl: matchedHotel?.imageUrl ?? catalog.hotels[0]?.imageUrl,
        actionType: 'hotel',
        budgetCategory: 'accommodation',
        targetTab: 'hotels',
        hotelMeta: {
          amenities: ['Wi-Fi', h.category],
          stayCategory: h.category,
        },
      });
    });

    // 4. Restaurants
    assistant.smartRecommendations.popularRestaurants
      .slice(0, 3)
      .forEach((r, idx) => {
        const matchedRest = catalog.restaurants.find(
          (cr) => normalize(cr.name) === normalize(r.name)
        );
        deck.push({
          id: `rest-${idx}-${r.name}`,
          category: 'Restaurants',
          priority: idx === 0 ? 'Recommended' : 'Nice to Have',
          title: r.name,
          description: r.description,
          reason: `Popular ${r.cuisine} dining spot (${r.rating.toFixed(1)}★) ideal for ${context.travelersCount} ${context.travelersCount === 1 ? 'traveler' : 'travelers'}.`,
          location: r.location,
          estimatedCost: r.estimatedPrice,
          rating: r.rating,
          imageUrl: matchedRest?.imageUrl ?? catalog.restaurants[0]?.imageUrl,
          actionType: 'place',
          budgetCategory: 'food',
          targetTab: 'places',
        });
      });

    // 5. Popular Local Food
    assistant.smartRecommendations.localFoods.slice(0, 3).forEach((f, idx) => {
      deck.push({
        id: `food-${idx}-${f.name}`,
        category: 'Popular Local Food',
        priority: 'Nice to Have',
        title: `Try ${f.name}`,
        description: f.description,
        reason: `Signature culinary specialty of ${f.destination} that adds authentic local flavor without stretching your food budget.`,
        location: f.destination,
        estimatedCost: 250,
        imageUrl: catalog.restaurants[1]?.imageUrl ?? catalog.restaurants[0]?.imageUrl,
        actionType: 'itinerary',
        budgetCategory: 'food',
        targetTab: 'itinerary',
      });
    });

    // 6. Budget Optimization
    assistant.budgetInsights.savingsSuggestions.slice(0, 2).forEach((s, idx) => {
      deck.push({
        id: `budget-${idx}-${s.title}`,
        category: 'Budget Optimization',
        priority: assistant.budgetInsights.isOverBudget
          ? 'High Priority'
          : 'Recommended',
        title: s.title,
        description: s.detail,
        reason: assistant.budgetInsights.isOverBudget
          ? `Estimated costs exceed your ${formatCurrency(context.totalBudget, context.currency)} budget — this helps close the gap.`
          : `Keeps your group comfortably under the ${formatCurrency(context.totalBudget, context.currency)} trip cap.`,
        estimatedCost: s.estimatedSavings ? 0 : undefined,
        actionType: 'itinerary',
        budgetCategory: 'other',
        targetTab: 'itinerary',
      });
    });

    // 7. Transportation
    assistant.smartRecommendations.transportSuggestions
      .slice(0, 2)
      .forEach((t, idx) => {
        deck.push({
          id: `transport-${idx}`,
          category: 'Transportation',
          priority: 'Recommended',
          title: `Transit Tip: ${context.startingLocation} → ${primaryDest}`,
          description: t,
          reason: `Tailored for ${context.travelersCount} ${context.travelersCount === 1 ? 'traveler' : 'travelers'} traveling from ${context.startingLocation}.`,
          location: `${context.startingLocation} → ${primaryDest}`,
          estimatedCost: 0,
          actionType: 'itinerary',
          budgetCategory: 'transport',
          targetTab: 'itinerary',
        });
      });

    // 8. Activities
    assistant.smartRecommendations.groupActivities.slice(0, 3).forEach((a, idx) => {
      deck.push({
        id: `activity-${idx}`,
        category: 'Activities',
        priority: idx === 0 ? 'Recommended' : 'Nice to Have',
        title: a,
        description: `Curated group experience tailored for your ${context.durationDays}-day ${context.purpose.toLowerCase()} in ${primaryDest}.`,
        reason: `Matches your group size (${context.travelersCount}) and keeps the weekend pace engaging.`,
        location: primaryDest,
        estimatedCost: 500,
        imageUrl: catalog.imageUrl,
        actionType: 'itinerary',
        budgetCategory: 'activities',
        targetTab: 'itinerary',
      });
    });

    return deck;
  }, [assistant, context, trip.destination]);

  const [activeCategory, setActiveCategory] = useState<AssistantCategory>('All');
  const [currentIndex, setCurrentIndex] = useState(0);
  const [direction, setDirection] = useState<1 | -1>(1);
  const [skippedIds, setSkippedIds] = useState<Set<string>>(() => new Set());
  const [acceptedIds, setAcceptedIds] = useState<Set<string>>(() => new Set());
  const [accepting, setAccepting] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const filteredDeck = useMemo(() => {
    const byCat =
      activeCategory === 'All'
        ? allSuggestions
        : allSuggestions.filter((s) => s.category === activeCategory);
    return byCat.filter((s) => !skippedIds.has(s.id));
  }, [allSuggestions, activeCategory, skippedIds]);

  const safeIndex =
    filteredDeck.length > 0
      ? Math.min(currentIndex, filteredDeck.length - 1)
      : 0;
  const activeCard = filteredDeck[safeIndex] ?? null;

  // Duplicate checks against live trip data
  const savedPlaceNameSet = useMemo(
    () => new Set(savedPlaces.map((p) => normalize(p.name))),
    [savedPlaces]
  );
  const savedHotelNameSet = useMemo(
    () => new Set(savedHotels.map((h) => normalize(h.name))),
    [savedHotels]
  );
  const itineraryTitleSet = useMemo(() => {
    const set = new Set<string>();
    for (const day of itinerary?.days ?? []) {
      for (const act of day.activities) {
        set.add(normalize(act.title));
      }
    }
    return set;
  }, [itinerary]);

  const isCardAlreadyAccepted = (card: AssistantSuggestionCard): boolean => {
    if (acceptedIds.has(card.id)) return true;
    const key = normalize(card.title);
    if (card.actionType === 'place') return savedPlaceNameSet.has(key);
    if (card.actionType === 'hotel') return savedHotelNameSet.has(key);
    return itineraryTitleSet.has(key);
  };

  const handleSelectCategory = (cat: AssistantCategory) => {
    setActiveCategory(cat);
    setCurrentIndex(0);
    setDirection(1);
    setFeedback(null);
    setErrorMsg(null);
  };

  const handlePrevious = () => {
    if (filteredDeck.length <= 1) return;
    setDirection(-1);
    setCurrentIndex((prev) =>
      prev <= 0 ? filteredDeck.length - 1 : prev - 1
    );
    setFeedback(null);
  };

  const handleNext = () => {
    if (filteredDeck.length <= 1) return;
    setDirection(1);
    setCurrentIndex((prev) =>
      prev >= filteredDeck.length - 1 ? 0 : prev + 1
    );
    setFeedback(null);
  };

  const handleSkip = () => {
    if (!activeCard) return;
    setDirection(1);
    setSkippedIds((prev) => {
      const next = new Set(prev);
      next.add(activeCard.id);
      return next;
    });
    setFeedback(null);
  };

  const handleAccept = async () => {
    if (!activeCard || isCardAlreadyAccepted(activeCard)) return;
    setAccepting(true);
    setErrorMsg(null);
    setFeedback(null);

    try {
      if (activeCard.actionType === 'place') {
        await onAddPlace({
          tripId: trip.id,
          name: activeCard.title,
          address: activeCard.location || trip.destination,
          category: activeCard.category,
          description: activeCard.description,
          rating: activeCard.rating,
          imageUrl: activeCard.imageUrl,
          notes: activeCard.reason,
          source: 'demo',
          addedBy: currentUser.id,
        });
        setFeedback(`Added "${activeCard.title}" to your Places shortlist.`);
      } else if (activeCard.actionType === 'hotel') {
        await onAddHotel({
          tripId: trip.id,
          name: activeCard.title,
          address: activeCard.location || trip.destination,
          pricePerNight: activeCard.estimatedCost ?? 2500,
          currency: trip.currency || 'INR',
          rating: activeCard.rating,
          availability: 'Available',
          amenities: activeCard.hotelMeta?.amenities ?? ['Wi-Fi'],
          imageUrl: activeCard.imageUrl,
          isIndicative: true,
          source: 'demo',
          addedBy: currentUser.id,
        });
        setFeedback(`Added "${activeCard.title}" to your Hotels shortlist.`);
      } else {
        await onAddActivityToItinerary({
          title: activeCard.title,
          description: activeCard.description,
          location: activeCard.location || trip.destination,
          estimatedCost: activeCard.estimatedCost ?? 0,
          category: activeCard.budgetCategory,
        });
        setFeedback(`Added "${activeCard.title}" to your Trip Itinerary.`);
      }

      setAcceptedIds((prev) => {
        const next = new Set(prev);
        next.add(activeCard.id);
        return next;
      });
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Could not apply suggestion.'
      );
    } finally {
      setAccepting(false);
    }
  };

  const handleResetDeck = () => {
    setSkippedIds(new Set());
    setCurrentIndex(0);
    setDirection(1);
    setFeedback(null);
  };

  const alreadyAccepted = activeCard ? isCardAlreadyAccepted(activeCard) : false;

  return (
    <div className="space-y-6">
      {/* Header Card */}
      <Card padding="lg" className="space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#0F5C5C] text-white shrink-0">
                <Sparkles className="h-4 w-4" />
              </div>
              <h2 className="text-lg sm:text-xl font-bold text-slate-900 font-display">
                Your AI Travel Assistant
              </h2>
              <Badge variant="accent">Simulated Frontend Logic · Demo</Badge>
            </div>
            <p className="text-xs sm:text-sm text-slate-500">
              Smart recommendations to make your trip better — review one suggestion at a time and accept only what fits your plan.
            </p>
          </div>

          <div className="flex items-center gap-2 text-xs text-slate-600">
            <Badge variant="success">{acceptedIds.size} Accepted</Badge>
            {skippedIds.size > 0 && (
              <Button
                variant="ghost"
                size="sm"
                onClick={handleResetDeck}
                leftIcon={<RotateCcw className="h-3.5 w-3.5" />}
              >
                Reset Skipped
              </Button>
            )}
          </div>
        </div>

        {/* Scrollable Category Filter Pills */}
        <div className="flex items-center gap-2 overflow-x-auto pb-1">
          {FILTER_CATEGORIES.map((cat) => {
            const active = activeCategory === cat;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => handleSelectCategory(cat)}
                className={`relative shrink-0 rounded-full px-3.5 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                  active
                    ? 'text-[var(--gw-accent-ink)]'
                    : 'bg-[var(--gw-input-bg)] text-[var(--gw-muted)] border border-[var(--gw-border)] hover:text-[var(--gw-ink)]'
                }`}
              >
                {active && (
                  <motion.span
                    layoutId="aiAssistantCategoryPill"
                    transition={
                      prefersReduced
                        ? { duration: 0 }
                        : { type: 'spring', stiffness: 420, damping: 32 }
                    }
                    className="absolute inset-0 rounded-full bg-[var(--gw-accent)]"
                  />
                )}
                <span className="relative z-10">{cat}</span>
              </button>
            );
          })}
        </div>
      </Card>

      {errorMsg && (
        <AlertBanner variant="danger" onDismiss={() => setErrorMsg(null)}>
          {errorMsg}
        </AlertBanner>
      )}

      {feedback && (
        <AlertBanner variant="success" onDismiss={() => setFeedback(null)}>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span>{feedback}</span>
            {activeCard && (
              <Button
                variant="outline"
                size="sm"
                onClick={() => onNavigateTab(activeCard.targetTab)}
                rightIcon={<ArrowRight className="h-3.5 w-3.5" />}
              >
                View in{' '}
                {activeCard.targetTab === 'places'
                  ? 'Places'
                  : activeCard.targetTab === 'hotels'
                    ? 'Hotels'
                    : 'Itinerary'}
              </Button>
            )}
          </div>
        </AlertBanner>
      )}

      {/* =================================================================== */}
      {/* One-at-a-Time Suggestion Card Deck                                  */}
      {/* =================================================================== */}
      {!activeCard ? (
        <Card padding="lg" className="text-center py-12 space-y-4">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-700">
            <CheckCircle2 className="h-7 w-7" />
          </div>
          <div className="space-y-1 max-w-md mx-auto">
            <h3 className="text-lg font-bold text-slate-900 font-display">
              You&apos;ve reviewed all suggestions here!
            </h3>
            <p className="text-sm text-slate-500">
              Switch to another category above or reset the deck to review all recommendations again.
            </p>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-2.5">
            <Button
              variant="primary"
              onClick={handleResetDeck}
              leftIcon={<RotateCcw className="h-4 w-4" />}
            >
              Review All Again
            </Button>
            {activeCategory !== 'All' && (
              <Button
                variant="outline"
                onClick={() => handleSelectCategory('All')}
              >
                Show All Categories
              </Button>
            )}
          </div>
        </Card>
      ) : (
        <div className="max-w-3xl mx-auto space-y-4">
          {/* Progress Bar + Counter */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-xs font-medium text-slate-600">
              <span>
                Suggestion <strong className="text-slate-900">{safeIndex + 1}</strong>{' '}
                of <strong className="text-slate-900">{filteredDeck.length}</strong>
              </span>
              <span className="text-slate-500">{activeCard.category}</span>
            </div>
            <ProgressBar
              value={safeIndex + 1}
              max={filteredDeck.length}
              size="sm"
              variant="primary"
            />
          </div>

          {/* Animated Single Suggestion Card */}
          <AnimatePresence mode="wait" initial={false}>
            <motion.div
              key={activeCard.id}
              initial={
                prefersReduced
                  ? { opacity: 1 }
                  : { opacity: 0, x: direction * 28 }
              }
              animate={{ opacity: 1, x: 0 }}
              exit={
                prefersReduced
                  ? { opacity: 0 }
                  : { opacity: 0, x: direction * -28 }
              }
              transition={
                prefersReduced
                  ? { duration: 0 }
                  : { duration: 0.24, ease: [0.22, 1, 0.36, 1] }
              }
            >
              <Card
                padding="none"
                className="overflow-hidden border-[#E7E5E0] shadow-sm"
              >
                {activeCard.imageUrl && (
                  <div className="relative h-52 sm:h-60 w-full bg-slate-100 overflow-hidden">
                    <img
                      src={activeCard.imageUrl}
                      alt={activeCard.title}
                      className="h-full w-full object-cover"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-slate-900/55 via-transparent to-transparent" />
                    <div className="absolute top-3.5 left-3.5 flex flex-wrap items-center gap-2">
                      <Badge
                        variant="primary"
                        className="bg-[var(--gw-surface-strong)] backdrop-blur-md shadow-xs"
                      >
                        <CategoryIcon category={activeCard.category} />
                        {activeCard.category}
                      </Badge>
                      <Badge
                        variant={PRIORITY_BADGE_VARIANT[activeCard.priority]}
                        className="bg-[var(--gw-surface-strong)] backdrop-blur-md shadow-xs"
                      >
                        {activeCard.priority}
                      </Badge>
                    </div>
                  </div>
                )}

                <div className="p-6 space-y-5">
                  {!activeCard.imageUrl && (
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge variant="primary">
                        <CategoryIcon category={activeCard.category} />
                        {activeCard.category}
                      </Badge>
                      <Badge variant={PRIORITY_BADGE_VARIANT[activeCard.priority]}>
                        {activeCard.priority}
                      </Badge>
                    </div>
                  )}

                  <div className="space-y-2">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div>
                        <h3 className="text-xl font-bold text-slate-900 font-display">
                          {activeCard.title}
                        </h3>
                        {activeCard.location && (
                          <p className="mt-0.5 text-xs text-slate-500 flex items-center gap-1">
                            <MapPin className="h-3.5 w-3.5 text-[#0F5C5C]" />
                            {activeCard.location}
                          </p>
                        )}
                      </div>

                      {typeof activeCard.estimatedCost === 'number' &&
                        activeCard.estimatedCost > 0 && (
                          <div className="rounded-xl border border-[#E7E5E0] bg-[#FAFAF8] px-3 py-1.5 text-right shrink-0">
                            <p className="text-[10px] uppercase tracking-wide text-slate-500">
                              Est. Cost
                            </p>
                            <p className="text-sm font-bold text-slate-900">
                              {formatCurrency(
                                activeCard.estimatedCost,
                                context.currency
                              )}
                              {activeCard.actionType === 'hotel' ? '/night' : ''}
                            </p>
                          </div>
                        )}
                    </div>

                    <p className="text-sm text-slate-700 leading-relaxed">
                      {activeCard.description}
                    </p>
                  </div>

                  {/* Why We Recommend This */}
                  <div className="rounded-xl border border-teal-200/80 bg-teal-50/45 px-4 py-3 space-y-1">
                    <p className="text-xs font-semibold text-[#0F5C5C] flex items-center gap-1.5">
                      <Sparkles className="h-3.5 w-3.5" />
                      Why we recommend this
                    </p>
                    <p className="text-xs text-slate-700 leading-relaxed">
                      {activeCard.reason}
                    </p>
                  </div>

                  {/* 4 Action Buttons */}
                  <div className="pt-3 border-t border-[#E7E5E0] flex flex-wrap items-center justify-between gap-2.5">
                    <Button
                      variant="outline"
                      size="sm"
                      disabled={filteredDeck.length <= 1}
                      onClick={handlePrevious}
                      leftIcon={<ArrowLeft className="h-3.5 w-3.5" />}
                    >
                      Previous Suggestion
                    </Button>

                    <div className="flex flex-wrap items-center gap-2">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={handleSkip}
                        leftIcon={<SkipForward className="h-3.5 w-3.5" />}
                      >
                        Skip Suggestion
                      </Button>

                      <Button
                        variant={alreadyAccepted ? 'outline' : 'primary'}
                        size="sm"
                        disabled={alreadyAccepted}
                        loading={accepting}
                        onClick={() => void handleAccept()}
                        leftIcon={
                          alreadyAccepted ? (
                            <Check className="h-3.5 w-3.5 text-emerald-600" />
                          ) : (
                            <Sparkles className="h-3.5 w-3.5" />
                          )
                        }
                      >
                        {alreadyAccepted ? 'Accepted' : 'Accept Suggestion'}
                      </Button>

                      <Button
                        variant="outline"
                        size="sm"
                        disabled={filteredDeck.length <= 1}
                        onClick={handleNext}
                        rightIcon={<ArrowRight className="h-3.5 w-3.5" />}
                      >
                        Next Suggestion
                      </Button>
                    </div>
                  </div>
                </div>
              </Card>
            </motion.div>
          </AnimatePresence>
        </div>
      )}
    </div>
  );
};
