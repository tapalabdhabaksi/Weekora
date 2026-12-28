import type {
  BudgetCategory,
  SavedHotel,
  SavedPlace,
  Trip,
  TripItinerary,
  TripMember,
} from '../types';
import {
  buildDemoWeather,
  type DemoWeatherDay,
} from './mockDiscoveryData';
import {
  getOnboardingSummary,
  type OnboardingBudgetCategories,
  type OnboardingExploreItem,
  type OnboardingState,
  type OnboardingWeatherPreview,
} from './onboardingData';
import {
  getActiveTripMode,
  getDestinationCatalogEntry,
  getRecommendedDestinations,
  getUnplannedSummary,
  type ItineraryStop,
  type RankedDestinationRecommendation,
  type UnplannedBudgetBreakdown,
  type UnplannedBudgetTier,
  type UnplannedHotelOption,
  type UnplannedRestaurantOption,
  type UnplannedTripSummary,
} from './unplannedData';

/* -------------------------------------------------------------------------- */
/* Types                                                                      */
/* -------------------------------------------------------------------------- */

export type WorkspaceJourneyType = 'planned' | 'unplanned' | 'standard';

export interface PlannedOnboardingContext {
  budgetCategories: OnboardingBudgetCategories;
  selectedItems: OnboardingExploreItem[];
  selectedPlaces: OnboardingExploreItem[];
  selectedHotels: OnboardingExploreItem[];
  weatherPreview: OnboardingWeatherPreview | null;
}

export interface UnplannedOnboardingContext {
  budgetTier: UnplannedBudgetTier;
  interests: string[];
  travelMethods: string[];
  locationSource: 'geolocation' | 'manual' | null;
  stops: ItineraryStop[];
  selectedHotels: Record<string, UnplannedHotelOption | null>;
  skippedHotels: Record<string, boolean>;
  selectedRestaurants: Record<string, UnplannedRestaurantOption[]>;
  budgetBreakdown: UnplannedBudgetBreakdown;
}

export interface WorkspaceContext {
  journeyType: WorkspaceJourneyType;
  tripId: string;
  tripTitle: string;
  startingLocation: string;
  destinations: string[];
  startDate: string;
  endDate: string;
  durationDays: number;
  durationNights: number;
  travelersCount: number;
  adults?: number;
  children?: number;
  groupType?: string;
  memberNames: string[];
  totalBudget: number;
  budgetPerPerson: number;
  currency: string;
  purpose: string;
  status: Trip['status'];
  budgetCategories: BudgetCategory[];
  savedPlaces: SavedPlace[];
  savedHotels: SavedHotel[];
  itinerary: TripItinerary | null;
  plannedOnboarding?: PlannedOnboardingContext;
  unplannedOnboarding?: UnplannedOnboardingContext;
}

export interface ResolveWorkspaceContextInput {
  trip: Trip;
  members: TripMember[];
  budgetCategories: BudgetCategory[];
  savedPlaces: SavedPlace[];
  savedHotels: SavedHotel[];
  itinerary: TripItinerary | null;
}

export interface DestinationWeatherInsight {
  destination: string;
  currentTemp: number;
  condition: string;
  description: string;
  humidity: number;
  windSpeed: number;
  rainProbability: number;
  forecast: DemoWeatherDay[];
  alerts: string[];
  travelRecommendation: string;
  essentialsToCarry: string[];
  indoorAlternatives: string[];
  isDemo: true;
}

export interface SmartPlaceRecommendation {
  name: string;
  location: string;
  category: string;
  description: string;
  rating: number;
}

export interface SmartHotelRecommendation {
  name: string;
  location: string;
  category: string;
  pricePerNight: number;
  rating: number;
  description: string;
}

export interface SmartRestaurantRecommendation {
  name: string;
  cuisine: string;
  location: string;
  estimatedPrice: number;
  rating: number;
  description: string;
}

export interface SmartLocalFoodRecommendation {
  name: string;
  description: string;
  destination: string;
}

export interface SmartRecommendations {
  bestPlaces: SmartPlaceRecommendation[];
  budgetHotels: SmartHotelRecommendation[];
  popularRestaurants: SmartRestaurantRecommendation[];
  localFoods: SmartLocalFoodRecommendation[];
  groupActivities: string[];
  transportSuggestions: string[];
  recommendedDestinations: RankedDestinationRecommendation[];
}

export interface ContextualBudgetCategoryItem {
  key: 'transport' | 'accommodation' | 'food' | 'activities' | 'other';
  label: string;
  actualAllocated: number;
  estimated: number;
}

export interface ContextualBudgetInsights {
  userBudget: number;
  estimatedTotal: number;
  remaining: number;
  isOverBudget: boolean;
  categories: ContextualBudgetCategoryItem[];
  savingsSuggestions: {
    title: string;
    detail: string;
    estimatedSavings?: number;
  }[];
}

export type TravelTipCategory =
  | 'Best Time'
  | 'Budget Saving'
  | 'Essentials'
  | 'Weather Precaution'
  | 'Local Insight';

export interface ContextualTravelTip {
  category: TravelTipCategory;
  title: string;
  detail: string;
}

export interface SuggestedItineraryActivity {
  time: string;
  title: string;
  description: string;
  category: 'transport' | 'accommodation' | 'food' | 'activities' | 'other';
}

export interface SuggestedItineraryDay {
  dayNumber: number;
  date: string;
  title: string;
  destination: string;
  activities: SuggestedItineraryActivity[];
}

export interface AiTravelAssistantData {
  weatherSections: DestinationWeatherInsight[];
  smartRecommendations: SmartRecommendations;
  budgetInsights: ContextualBudgetInsights;
  travelTips: ContextualTravelTip[];
  suggestedItineraryDays: SuggestedItineraryDay[];
}

/* -------------------------------------------------------------------------- */
/* Helpers                                                                    */
/* -------------------------------------------------------------------------- */

function computeDuration(startDate: string, endDate: string): { days: number; nights: number } {
  const start = new Date(startDate);
  const end = new Date(endDate);
  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) {
    return { days: 2, nights: 1 };
  }
  const diffMs = Math.max(0, end.getTime() - start.getTime());
  const nights = Math.max(1, Math.round(diffMs / 86400000));
  return { days: nights + 1, nights };
}

function addDaysIso(startDate: string, offsetDays: number): string {
  const base = new Date(startDate);
  if (Number.isNaN(base.getTime())) return startDate;
  const next = new Date(base.getTime() + offsetDays * 86400000);
  return next.toISOString().slice(0, 10);
}

function parseTripDestinations(destinationStr: string): string[] {
  const parts = destinationStr
    .split(/\s*(?:→|->|,|&|\+)\s*/)
    .map((s) => s.trim())
    .filter(Boolean);
  return parts.length > 0 ? Array.from(new Set(parts)) : ['Weekend Getaway'];
}

function cleanNames(names: string[]): string[] {
  return Array.from(
    new Set(names.map((n) => n.trim()).filter((n) => n.length > 0))
  );
}

/* -------------------------------------------------------------------------- */
/* 1. Resolve Workspace Context                                               */
/* -------------------------------------------------------------------------- */

export function resolveWorkspaceContext(
  input: ResolveWorkspaceContextInput
): WorkspaceContext {
  const { trip, members, budgetCategories, savedPlaces, savedHotels, itinerary } = input;

  const unplannedSummary: UnplannedTripSummary | null = getUnplannedSummary();
  const plannedSummary: (OnboardingState & { tripId?: string }) | null =
    getOnboardingSummary() as (OnboardingState & { tripId?: string }) | null;
  const activeMode = getActiveTripMode();

  const matchesUnplanned = Boolean(
    unplannedSummary &&
      (unplannedSummary.tripId
        ? unplannedSummary.tripId === trip.id
        : activeMode === 'unplanned' &&
          unplannedSummary.stops.some((s) =>
            trip.destination.toLowerCase().includes(s.name.toLowerCase())
          ))
  );

  const matchesPlanned = Boolean(
    !matchesUnplanned &&
      plannedSummary &&
      (plannedSummary.tripId
        ? plannedSummary.tripId === trip.id
        : activeMode === 'planned' &&
          plannedSummary.destination.trim().toLowerCase() ===
            trip.destination.trim().toLowerCase() &&
          plannedSummary.startDate === trip.startDate)
  );

  const journeyType: WorkspaceJourneyType = matchesUnplanned
    ? 'unplanned'
    : matchesPlanned
      ? 'planned'
      : 'standard';

  const dateDuration = computeDuration(trip.startDate, trip.endDate);

  let startingLocation = trip.startingPoint || '';
  let destinations = parseTripDestinations(trip.destination);
  let durationDays = dateDuration.days;
  let durationNights = dateDuration.nights;
  let travelersCount = Math.max(1, members.length);
  let adults: number | undefined;
  let children: number | undefined;
  let groupType: string | undefined;
  let memberNames = cleanNames(members.map((m) => m.name));
  let plannedOnboarding: PlannedOnboardingContext | undefined;
  let unplannedOnboarding: UnplannedOnboardingContext | undefined;

  if (journeyType === 'unplanned' && unplannedSummary) {
    if (unplannedSummary.startingLocation.trim()) {
      startingLocation = unplannedSummary.startingLocation.trim();
    }
    if (unplannedSummary.stops.length > 0) {
      destinations = Array.from(
        new Set(unplannedSummary.stops.map((s) => s.name.trim()).filter(Boolean))
      );
      const stopNights = unplannedSummary.stops.reduce(
        (sum, s) => sum + Math.max(1, s.nights),
        0
      );
      if (stopNights > 0) {
        durationNights = stopNights;
        durationDays = stopNights + 1;
      }
    }
    adults = unplannedSummary.adults;
    children = unplannedSummary.children;
    travelersCount = Math.max(1, unplannedSummary.adults + unplannedSummary.children);
    groupType = unplannedSummary.groupType || undefined;

    const collectedNames = cleanNames(unplannedSummary.memberNames);
    if (collectedNames.length > 0) {
      memberNames = collectedNames;
    }

    unplannedOnboarding = {
      budgetTier: unplannedSummary.budgetTier,
      interests: unplannedSummary.interests,
      travelMethods: unplannedSummary.travelMethods,
      locationSource: unplannedSummary.locationSource,
      stops: unplannedSummary.stops,
      selectedHotels: unplannedSummary.selectedHotels,
      skippedHotels: unplannedSummary.skippedHotels,
      selectedRestaurants: unplannedSummary.selectedRestaurants,
      budgetBreakdown: unplannedSummary.budgetBreakdown,
    };
  } else if (journeyType === 'planned' && plannedSummary) {
    if (plannedSummary.startingPlace.trim()) {
      startingLocation = plannedSummary.startingPlace.trim();
    }
    if (plannedSummary.destination.trim()) {
      destinations = parseTripDestinations(plannedSummary.destination);
    }
    adults = plannedSummary.adults;
    children = plannedSummary.children;
    travelersCount = Math.max(1, plannedSummary.adults + plannedSummary.children);
    groupType = plannedSummary.groupType;

    const collectedNames = cleanNames(plannedSummary.memberNames);
    if (collectedNames.length > 0) {
      memberNames = collectedNames;
    }

    const selectedPlaces = plannedSummary.selectedItems.filter((i) => !i.isHotel);
    const selectedHotels = plannedSummary.selectedItems.filter((i) => i.isHotel);

    plannedOnboarding = {
      budgetCategories: plannedSummary.budget.categories,
      selectedItems: plannedSummary.selectedItems,
      selectedPlaces,
      selectedHotels,
      weatherPreview: plannedSummary.weatherPreview,
    };
  }

  const totalBudget = Math.max(0, trip.totalBudget);
  const budgetPerPerson =
    travelersCount > 0 ? Math.round(totalBudget / travelersCount) : totalBudget;

  return {
    journeyType,
    tripId: trip.id,
    tripTitle: trip.title,
    startingLocation,
    destinations,
    startDate: trip.startDate,
    endDate: trip.endDate,
    durationDays,
    durationNights,
    travelersCount,
    adults,
    children,
    groupType,
    memberNames,
    totalBudget,
    budgetPerPerson,
    currency: trip.currency || 'INR',
    purpose: trip.purpose || 'Weekend Getaway',
    status: trip.status,
    budgetCategories,
    savedPlaces,
    savedHotels,
    itinerary,
    plannedOnboarding,
    unplannedOnboarding,
  };
}

/* -------------------------------------------------------------------------- */
/* 2. Build Contextual AI Travel Assistant Data                               */
/* -------------------------------------------------------------------------- */

function buildWeatherSection(
  destination: string,
  startDate: string,
  endDate: string
): DestinationWeatherInsight {
  const bundle = buildDemoWeather(destination, startDate, endDate);
  const { current, forecast, alerts, indoorAlternatives } = bundle;
  const maxRain = Math.max(
    current.rainProbability,
    ...forecast.map((d) => d.rainProbability)
  );
  const minTemp = Math.min(current.temp, ...forecast.map((d) => d.tempMin));
  const maxTemp = Math.max(current.temp, ...forecast.map((d) => d.tempMax));

  const essentials: string[] = [];
  if (maxRain >= 40) {
    essentials.push('Compact umbrella or waterproof rain jacket');
    essentials.push('Water-resistant footwear with good grip');
  }
  if (minTemp <= 16) {
    essentials.push('Warm fleece or layered woollen jacket for mornings & evenings');
  }
  if (maxTemp >= 26) {
    essentials.push('Breathable cotton clothing, sunglasses & SPF 30+ sunscreen');
  }
  if (essentials.length < 3) {
    essentials.push('Comfortable walking shoes for sightseeing');
    essentials.push('Reusable water bottle & power bank');
  }

  let travelRecommendation: string;
  if (maxRain >= 60) {
    travelRecommendation = `High rain chance (${maxRain}%) during your stay in ${destination}. Schedule scenic outdoor viewpoints in the clearer morning window and keep indoor cafés or museums ready for afternoons.`;
  } else if (minTemp <= 14) {
    travelRecommendation = `Cool mountain weather (${minTemp}°C–${maxTemp}°C) in ${destination}. Start early for crisp sunrise visibility and layer up after sunset.`;
  } else if (maxTemp >= 29) {
    travelRecommendation = `Warm daytime temperatures up to ${maxTemp}°C in ${destination}. Plan outdoor exploration early morning or late afternoon and rest indoors around midday.`;
  } else {
    travelRecommendation = `Pleasant ${current.condition.toLowerCase()} conditions (${minTemp}°C–${maxTemp}°C) in ${destination} — well-suited for full-day sightseeing and local walks.`;
  }

  return {
    destination,
    currentTemp: current.temp,
    condition: current.condition,
    description: current.description,
    humidity: current.humidity,
    windSpeed: current.windSpeed,
    rainProbability: current.rainProbability,
    forecast,
    alerts,
    travelRecommendation,
    essentialsToCarry: essentials,
    indoorAlternatives,
    isDemo: true,
  };
}

function buildSmartRecommendations(
  context: WorkspaceContext
): SmartRecommendations {
  const primaryDests = context.destinations.slice(0, 3);
  const catalogEntries = primaryDests.map((d) => getDestinationCatalogEntry(d));
  const rooms = Math.max(1, Math.ceil(context.travelersCount / 2));
  const nightlyBudgetCeiling =
    context.totalBudget > 0 && context.durationNights > 0
      ? Math.round((context.totalBudget * 0.42) / (context.durationNights * rooms))
      : 3500;

  // Best places
  const bestPlaces: SmartPlaceRecommendation[] = [];
  const seenPlaceNames = new Set<string>();
  for (const entry of catalogEntries) {
    for (const attraction of entry.popularAttractions.slice(0, 4)) {
      const key = attraction.toLowerCase();
      if (seenPlaceNames.has(key)) continue;
      seenPlaceNames.add(key);
      bestPlaces.push({
        name: attraction,
        location: `${entry.name}, ${entry.location}`,
        category: entry.interests[0] ?? 'Sightseeing',
        description: `Top-rated highlight in ${entry.name} suited for your ${context.durationDays}-day ${context.purpose.toLowerCase()}.`,
        rating: 4.6,
      });
    }
  }

  // Budget-aligned hotels
  const budgetHotels: SmartHotelRecommendation[] = [];
  for (const entry of catalogEntries) {
    const sorted = [...entry.hotels].sort((a, b) => {
      const aFits = a.pricePerNight <= nightlyBudgetCeiling ? 0 : 1;
      const bFits = b.pricePerNight <= nightlyBudgetCeiling ? 0 : 1;
      if (aFits !== bFits) return aFits - bFits;
      return a.pricePerNight - b.pricePerNight;
    });
    for (const h of sorted.slice(0, 3)) {
      budgetHotels.push({
        name: h.name,
        location: h.location,
        category: h.category,
        pricePerNight: h.pricePerNight,
        rating: h.rating,
        description: h.description,
      });
    }
  }

  // Popular restaurants
  const popularRestaurants: SmartRestaurantRecommendation[] = [];
  for (const entry of catalogEntries) {
    for (const r of entry.restaurants.slice(0, 3)) {
      popularRestaurants.push({
        name: r.name,
        cuisine: r.cuisine,
        location: r.location,
        estimatedPrice: r.estimatedPrice,
        rating: r.rating,
        description: r.description,
      });
    }
  }

  // Local foods
  const localFoods: SmartLocalFoodRecommendation[] = [];
  for (const entry of catalogEntries) {
    for (const f of entry.localFoods) {
      localFoods.push({
        name: f.name,
        description: f.description,
        destination: entry.name,
      });
    }
  }

  // Group / interest activities
  const groupActivities: string[] = [];
  const groupLabel = (context.groupType || context.purpose || '').toLowerCase();
  if (context.unplannedOnboarding?.interests.length) {
    for (const interest of context.unplannedOnboarding.interests.slice(0, 3)) {
      groupActivities.push(
        `Curated ${interest} session in ${primaryDests[0] ?? 'your destination'}`
      );
    }
  }
  if (groupLabel.includes('family') || (context.children ?? 0) > 0) {
    groupActivities.push(
      'Relaxed morning sightseeing with kid-friendly parks, scenic viewpoints, and flexible rest breaks'
    );
  } else if (groupLabel.includes('couple') || groupLabel.includes('romantic')) {
    groupActivities.push(
      'Golden-hour viewpoint walk followed by a cozy candlelit local dinner'
    );
  } else if (groupLabel.includes('solo')) {
    groupActivities.push(
      'Guided local walking tour & café hopping for easy navigation and cultural immersion'
    );
  } else {
    groupActivities.push(
      `Group sunrise viewpoint outing and evening market food crawl in ${primaryDests[0] ?? 'town'}`
    );
  }
  groupActivities.push(
    `Local craft & souvenir stroll before departing ${primaryDests[primaryDests.length - 1] ?? 'your stop'}`
  );

  // Transport suggestions
  const transportSuggestions: string[] = [];
  const origin = context.startingLocation || 'your starting city';
  const destLabel = primaryDests.join(' → ');
  const methods = context.unplannedOnboarding?.travelMethods ?? [];
  if (methods.length > 0 && !methods.includes('Any Available Option')) {
    transportSuggestions.push(
      `Preferred transit (${methods.join(', ')}): Book onward & return tickets from ${origin} to ${destLabel} at least 3–5 days ahead.`
    );
  } else if (context.travelersCount >= 4) {
    transportSuggestions.push(
      `For ${context.travelersCount} travelers from ${origin} to ${destLabel}, splitting a shared SUV or private cab keeps per-person transit cost low and schedules flexible.`
    );
  } else {
    transportSuggestions.push(
      `From ${origin} to ${destLabel}, overnight train/bus plus local shared taxis offers the best balance of comfort and budget.`
    );
  }
  transportSuggestions.push(
    `Within ${primaryDests[0] ?? 'the destination'}, group nearby attractions into morning and afternoon loops to minimize local cab fare.`
  );

  // Ranked alternative / companion destinations (especially for unplanned)
  let recommendedDestinations: RankedDestinationRecommendation[] = [];
  if (context.journeyType === 'unplanned' && context.unplannedOnboarding) {
    const fullUnplanned = getUnplannedSummary();
    if (fullUnplanned) {
      recommendedDestinations = getRecommendedDestinations(fullUnplanned).slice(0, 4);
    }
  }

  return {
    bestPlaces: bestPlaces.slice(0, 6),
    budgetHotels: budgetHotels.slice(0, 6),
    popularRestaurants: popularRestaurants.slice(0, 6),
    localFoods: localFoods.slice(0, 6),
    groupActivities: Array.from(new Set(groupActivities)).slice(0, 5),
    transportSuggestions,
    recommendedDestinations,
  };
}

function buildBudgetInsights(context: WorkspaceContext): ContextualBudgetInsights {
  const userBudget = context.totalBudget;

  // Map actual allocated categories from trip budgetCategories (or planned onboarding 7-category breakdown)
  const actualMap: Record<'transport' | 'accommodation' | 'food' | 'activities' | 'other', number> = {
    transport: 0,
    accommodation: 0,
    food: 0,
    activities: 0,
    other: 0,
  };

  for (const cat of context.budgetCategories) {
    actualMap[cat.category] = (actualMap[cat.category] ?? 0) + Math.max(0, cat.allocatedAmount);
  }

  const hasActualAllocations = Object.values(actualMap).some((v) => v > 0);
  if (!hasActualAllocations && context.plannedOnboarding) {
    const p = context.plannedOnboarding.budgetCategories;
    actualMap.transport = p.transportation + p.localTransport;
    actualMap.accommodation = p.hotel;
    actualMap.food = p.food;
    actualMap.activities = p.activities;
    actualMap.other = p.shopping + p.other;
  }

  let estTransport = 0;
  let estAccommodation = 0;
  let estFood = 0;
  let estActivities = 0;
  let estOther = 0;
  const savingsSuggestions: ContextualBudgetInsights['savingsSuggestions'] = [];

  if (context.journeyType === 'unplanned' && context.unplannedOnboarding) {
    const b = context.unplannedOnboarding.budgetBreakdown;
    estTransport = b.transportation + b.localTransport;
    estAccommodation = b.hotel;
    estFood = b.food;
    estActivities = b.activities;
    estOther = b.other;

    for (const alt of b.alternatives) {
      savingsSuggestions.push({
        title: alt.title,
        detail: alt.description,
        estimatedSavings: alt.estimatedSavings,
      });
    }
  } else {
    // Estimate realistic expenses from catalog & travelers for planned / standard trips
    const primaryEntry = getDestinationCatalogEntry(context.destinations[0] ?? '');
    const rooms = Math.max(1, Math.ceil(context.travelersCount / 2));

    const avgSavedHotelRate =
      context.savedHotels.length > 0
        ? context.savedHotels.reduce((s, h) => s + h.pricePerNight, 0) /
          context.savedHotels.length
        : primaryEntry.baseAccommodationPerNight;

    estTransport =
      Math.round((primaryEntry.baseTransportCost * context.travelersCount) / 100) * 100;
    estAccommodation =
      Math.round((avgSavedHotelRate * context.durationNights * rooms) / 100) * 100;
    estFood =
      Math.round((650 * context.durationDays * context.travelersCount) / 100) * 100;
    estActivities =
      Math.round((450 * context.durationDays * context.travelersCount) / 100) * 100;
    estOther =
      Math.round(
        ((estTransport + estAccommodation + estFood + estActivities) * 0.08) / 100
      ) * 100;
  }

  const estimatedTotal =
    estTransport + estAccommodation + estFood + estActivities + estOther;
  const remaining = userBudget - estimatedTotal;
  const isOverBudget = userBudget > 0 && estimatedTotal > userBudget;

  if (savingsSuggestions.length === 0) {
    if (isOverBudget) {
      const overBy = estimatedTotal - userBudget;
      savingsSuggestions.push({
        title: 'Choose a Homestay or Budget Hotel',
        detail: `Switching to a top-rated homestay can trim lodging spend and help close the ${context.currency} ${overBy.toLocaleString()} gap.`,
        estimatedSavings: Math.round((estAccommodation * 0.28) / 100) * 100,
      });
      savingsSuggestions.push({
        title: 'Share Local Sightseeing Transport',
        detail: 'Pooling cabs or using local shared jeeps for sightseeing cuts transport overhead.',
        estimatedSavings: Math.round((estTransport * 0.25) / 100) * 100,
      });
    } else {
      savingsSuggestions.push({
        title: 'Pre-Book Early-Bird Stays & Transit',
        detail: `Your estimated spend sits comfortably within your ${context.currency} ${userBudget.toLocaleString()} budget. Booking stays early locks in lower weekend rates.`,
      });
      savingsSuggestions.push({
        title: 'Keep a 10% Emergency Buffer',
        detail: 'Reserve a small cushion for weather-related detours, local tips, or spontaneous café stops.',
      });
    }
  }

  const categories: ContextualBudgetCategoryItem[] = [
    {
      key: 'transport',
      label: 'Transportation',
      actualAllocated: actualMap.transport,
      estimated: estTransport,
    },
    {
      key: 'accommodation',
      label: 'Accommodation',
      actualAllocated: actualMap.accommodation,
      estimated: estAccommodation,
    },
    {
      key: 'food',
      label: 'Food & Dining',
      actualAllocated: actualMap.food,
      estimated: estFood,
    },
    {
      key: 'activities',
      label: 'Activities & Sightseeing',
      actualAllocated: actualMap.activities,
      estimated: estActivities,
    },
    {
      key: 'other',
      label: 'Local & Emergency Buffer',
      actualAllocated: actualMap.other,
      estimated: estOther,
    },
  ];

  return {
    userBudget,
    estimatedTotal,
    remaining,
    isOverBudget,
    categories,
    savingsSuggestions,
  };
}

function buildTravelTips(
  context: WorkspaceContext,
  weatherSections: DestinationWeatherInsight[],
  budgetInsights: ContextualBudgetInsights
): ContextualTravelTip[] {
  const primaryDest = context.destinations[0] ?? 'your destination';
  const primaryWeather = weatherSections[0];
  const tips: ContextualTravelTip[] = [
    {
      category: 'Best Time',
      title: `Start Early in ${primaryDest}`,
      detail: `Begin outdoor sightseeing by 7:00–8:00 AM in ${primaryDest} to beat weekend crowds and catch the clearest morning light.`,
    },
    {
      category: 'Weather Precaution',
      title: primaryWeather && primaryWeather.rainProbability >= 50
        ? `Rain-Ready Backup Plan (${primaryWeather.rainProbability}% chance)`
        : `Pack Smart for ${primaryWeather?.currentTemp ?? 20}°C Weather`,
      detail: primaryWeather
        ? primaryWeather.travelRecommendation
        : `Check local morning forecasts and keep one indoor café or museum as an afternoon fallback.`,
    },
    {
      category: 'Budget Saving',
      title: budgetInsights.isOverBudget
        ? 'Optimize Lodging & Shared Transit'
        : 'Track Shared Expenses as You Go',
      detail: budgetInsights.isOverBudget
        ? `Estimated trip spend exceeds your ${context.currency} ${context.totalBudget.toLocaleString()} budget — log every shared bill in Expenses and consider homestays or shared cabs.`
        : `At roughly ${context.currency} ${context.budgetPerPerson.toLocaleString()} per traveler, logging expenses in real time keeps group splits transparent and stress-free.`,
    },
    {
      category: 'Essentials',
      title: 'Weekend Packing Checklist',
      detail: primaryWeather
        ? `Key items for ${primaryDest}: ${primaryWeather.essentialsToCarry.slice(0, 3).join(', ')}. Carry digital + physical ID copies.`
        : 'Carry comfortable walking shoes, a portable power bank, reusable water bottle, and valid photo ID.',
    },
    {
      category: 'Local Insight',
      title: `Authentic Flavors of ${primaryDest}`,
      detail: `Ask locals for neighborhood eateries away from the main tourist square — regional staples in ${primaryDest} are fresher and more budget-friendly.`,
    },
  ];

  if (context.travelersCount >= 3) {
    tips.push({
      category: 'Local Insight',
      title: `Group Coordination (${context.travelersCount} Travelers)`,
      detail: `Use Group Polls before locking hotel rooms and sightseeing timings so everyone in your ${context.groupType || 'group'} stays aligned.`,
    });
  }

  return tips;
}

function buildSuggestedItineraryDays(
  context: WorkspaceContext
): SuggestedItineraryDay[] {
  const days: SuggestedItineraryDay[] = [];
  const totalDays = Math.max(2, Math.min(7, context.durationDays));
  const dests = context.destinations;
  const primaryDest = dests[0] ?? 'Destination';

  for (let d = 1; d <= totalDays; d++) {
    const destIndex = Math.min(
      dests.length - 1,
      Math.floor(((d - 1) / totalDays) * dests.length)
    );
    const destName = dests[destIndex] ?? primaryDest;
    const entry = getDestinationCatalogEntry(destName);
    const date = addDaysIso(context.startDate, d - 1);

    const pickedHotel =
      context.savedHotels[0]?.name ||
      entry.hotels[1]?.name ||
      `${destName} Central Stay`;
    const pickedRest = entry.restaurants[0]?.name || `${destName} Local Kitchen`;
    const secondRest = entry.restaurants[1]?.name || pickedRest;
    const spotA = entry.popularAttractions[0] || `${destName} Main Viewpoint`;
    const spotB = entry.popularAttractions[1] || `${destName} Heritage Walk`;
    const spotC = entry.popularAttractions[2] || `${destName} Scenic Park`;
    const spotD = entry.popularAttractions[3] || `${destName} Local Market`;

    if (d === 1) {
      days.push({
        dayNumber: d,
        date,
        title: `Arrival in ${destName} & Evening Promenade`,
        destination: destName,
        activities: [
          {
            time: '09:30 AM',
            title: `Depart ${context.startingLocation || 'Origin'} → ${destName}`,
            description: `Scenic journey to ${destName} with a refreshing tea/breakfast break along the route.`,
            category: 'transport',
          },
          {
            time: '01:30 PM',
            title: `Check-in at ${pickedHotel}`,
            description: 'Settle in, freshen up, and enjoy a relaxed regional lunch nearby.',
            category: 'accommodation',
          },
          {
            time: '04:00 PM',
            title: `Explore ${spotA}`,
            description: `Easy first-day sightseeing and sunset photography around ${spotA}.`,
            category: 'activities',
          },
          {
            time: '07:30 PM',
            title: `Welcome Dinner at ${pickedRest}`,
            description: `Sample signature ${entry.localFoods[0]?.name ?? 'local specialties'} with your group.`,
            category: 'food',
          },
        ],
      });
    } else if (d === totalDays) {
      days.push({
        dayNumber: d,
        date,
        title: `Local Shopping, Café Brunch & Return`,
        destination: destName,
        activities: [
          {
            time: '08:30 AM',
            title: `Morning Stroll & ${spotD}`,
            description: 'Pick up local souvenirs, artisanal teas/crafts, and final scenic snapshots.',
            category: 'activities',
          },
          {
            time: '11:00 AM',
            title: `Farewell Brunch at ${secondRest}`,
            description: 'Enjoy a unhurried last meal before checking out of your stay.',
            category: 'food',
          },
          {
            time: '01:00 PM',
            title: `Return Journey to ${context.startingLocation || 'Home'}`,
            description: `Depart ${destName} with buffer time for smooth evening arrival.`,
            category: 'transport',
          },
        ],
      });
    } else {
      days.push({
        dayNumber: d,
        date,
        title: `${destName} Highlights & Local Culture`,
        destination: destName,
        activities: [
          {
            time: '07:30 AM',
            title: `Morning Visit to ${spotB}`,
            description: `Beat the crowds and enjoy crisp morning views at ${spotB}.`,
            category: 'activities',
          },
          {
            time: '12:30 PM',
            title: `Local Lunch at ${secondRest}`,
            description: `Refuel with authentic ${entry.localFoods[1]?.name ?? entry.localFoods[0]?.name ?? 'regional dishes'}.`,
            category: 'food',
          },
          {
            time: '02:30 PM',
            title: `Afternoon Discovery: ${spotC}`,
            description: `Leisurely exploration of ${spotC} and surrounding scenic lanes.`,
            category: 'activities',
          },
          {
            time: '07:00 PM',
            title: `Evening Dinner & Group Wind-Down`,
            description: `Unwind at ${pickedRest} and review tomorrow’s schedule.`,
            category: 'food',
          },
        ],
      });
    }
  }

  return days;
}

export function buildContextualAiAssistant(
  context: WorkspaceContext
): AiTravelAssistantData {
  const weatherSections = context.destinations
    .slice(0, 3)
    .map((dest) => buildWeatherSection(dest, context.startDate, context.endDate));

  const smartRecommendations = buildSmartRecommendations(context);
  const budgetInsights = buildBudgetInsights(context);
  const travelTips = buildTravelTips(context, weatherSections, budgetInsights);
  const suggestedItineraryDays = buildSuggestedItineraryDays(context);

  return {
    weatherSections,
    smartRecommendations,
    budgetInsights,
    travelTips,
    suggestedItineraryDays,
  };
}
