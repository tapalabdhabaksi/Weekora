import {
  buildDemoHotels,
  buildDemoPlaces,
  buildDemoWeather,
} from './mockDiscoveryData';
import type {
  ItineraryStop,
  UnplannedHotelOption,
  UnplannedRestaurantOption,
} from './unplannedData';

export type OnboardingCurrency = 'INR' | 'USD' | 'EUR';

export interface OnboardingBudgetCategories {
  transportation: number;
  hotel: number;
  food: number;
  activities: number;
  localTransport: number;
  shopping: number;
  other: number;
}

export interface OnboardingBudget {
  totalBudget: number;
  currency: OnboardingCurrency;
  categories: OnboardingBudgetCategories;
}

export type OnboardingGroupType =
  | 'Solo'
  | 'Couple'
  | 'Family'
  | 'Friends'
  | 'Custom Group';

export type OnboardingExploreCategory =
  | 'Attractions'
  | 'Nature'
  | 'Historical Places'
  | 'Restaurants'
  | 'Hotels'
  | 'Adventure';

export interface OnboardingExploreItem {
  id: string;
  name: string;
  location: string;
  description: string;
  category: OnboardingExploreCategory;
  estimatedPrice: number;
  rating: number;
  imageUrl: string;
  isHotel: boolean;
}

export interface OnboardingWeatherPreview {
  destination: string;
  condition: string;
  temperature: number;
  icon: string;
  humidity: number;
  windSpeed: number;
  description: string;
  source: 'mock';
}

export interface OnboardingState {
  startingPlace: string;
  destination: string;
  startDate: string;
  endDate: string;
  budget: OnboardingBudget;
  groupType: OnboardingGroupType;
  adults: number;
  children: number;
  memberNames: string[];
  selectedItems: OnboardingExploreItem[];
  weatherPreview: OnboardingWeatherPreview | null;
  interests?: string[];
  travelMethods?: string[];
  stops?: ItineraryStop[];
  selectedHotelsByStop?: Record<string, UnplannedHotelOption | null>;
  skippedHotels?: Record<string, boolean>;
  selectedRestaurantsByStop?: Record<string, UnplannedRestaurantOption[]>;
  createdAt?: string;
}

export const ONBOARDING_COMPLETED_KEY = 'weekora_onboarding_completed';
export const ONBOARDING_SUMMARY_KEY = 'weekora_onboarding_summary';

export const POPULAR_LOCATIONS: readonly string[] = [
  'Darjeeling',
  'Gangtok',
  'Kalimpong',
  'Dooars',
  'Mirik',
  'Shillong',
  'Siliguri',
  'Kolkata',
  'Bengaluru',
  'Coorg',
  'Goa',
  'Manali',
  'Shimla',
  'Jaipur',
  'Udaipur',
  'Mumbai',
  'New Delhi',
  'Rishikesh',
  'Ooty',
  'Munnar',
] as const;

export const ONBOARDING_EXPLORE_CATEGORIES: readonly OnboardingExploreCategory[] = [
  'Attractions',
  'Nature',
  'Historical Places',
  'Restaurants',
  'Hotels',
  'Adventure',
] as const;

export const ONBOARDING_BUDGET_CATEGORY_META: ReadonlyArray<{
  key: keyof OnboardingBudgetCategories;
  label: string;
  defaultShare: number;
}> = [
  { key: 'transportation', label: 'Transportation', defaultShare: 0.2 },
  { key: 'hotel', label: 'Hotel / Accommodation', defaultShare: 0.3 },
  { key: 'food', label: 'Food & Dining', defaultShare: 0.18 },
  { key: 'activities', label: 'Activities & Attractions', defaultShare: 0.12 },
  { key: 'localTransport', label: 'Local Transportation / Driving', defaultShare: 0.08 },
  { key: 'shopping', label: 'Shopping', defaultShare: 0.07 },
  { key: 'other', label: 'Other Expenses', defaultShare: 0.05 },
];

export function getUpcomingWeekendDates(): { startDate: string; endDate: string } {
  const now = new Date();
  const day = now.getDay(); // 0 = Sun, 6 = Sat
  const daysUntilSaturday = day === 6 ? 7 : (6 - day + 7) % 7;
  const saturday = new Date(now.getTime() + daysUntilSaturday * 86400000);
  const sunday = new Date(saturday.getTime() + 86400000);
  return {
    startDate: saturday.toISOString().slice(0, 10),
    endDate: sunday.toISOString().slice(0, 10),
  };
}

export function distributeBudgetCategories(
  totalBudget: number
): OnboardingBudgetCategories {
  const safeTotal = Math.max(0, Math.round(totalBudget));
  const transportation = Math.round(safeTotal * 0.2);
  const hotel = Math.round(safeTotal * 0.3);
  const food = Math.round(safeTotal * 0.18);
  const activities = Math.round(safeTotal * 0.12);
  const localTransport = Math.round(safeTotal * 0.08);
  const shopping = Math.round(safeTotal * 0.07);
  const used =
    transportation + hotel + food + activities + localTransport + shopping;
  const other = Math.max(0, safeTotal - used);

  return {
    transportation,
    hotel,
    food,
    activities,
    localTransport,
    shopping,
    other,
  };
}

export function createInitialOnboardingState(): OnboardingState {
  const { startDate, endDate } = getUpcomingWeekendDates();
  return {
    startingPlace: 'Siliguri',
    destination: 'Darjeeling',
    startDate,
    endDate,
    budget: {
      totalBudget: 15000,
      currency: 'INR',
      categories: distributeBudgetCategories(15000),
    },
    groupType: 'Friends',
    adults: 4,
    children: 0,
    memberNames: [],
    selectedItems: [],
    weatherPreview: null,
  };
}

export function formatOnboardingCurrency(
  amount: number,
  currency: OnboardingCurrency = 'INR'
): string {
  const locale = currency === 'INR' ? 'en-IN' : 'en-US';
  try {
    return new Intl.NumberFormat(locale, {
      style: 'currency',
      currency,
      maximumFractionDigits: 0,
    }).format(Math.round(amount));
  } catch {
    return `${currency} ${Math.round(amount).toLocaleString()}`;
  }
}

function mapPlaceCategoryToExplore(rawCategory: string): OnboardingExploreCategory {
  const lower = rawCategory.toLowerCase();
  if (lower.includes('heritage') || lower.includes('monastery') || lower.includes('fort') || lower.includes('temple') || lower.includes('palace') || lower.includes('culture')) {
    return 'Historical Places';
  }
  if (lower.includes('nature') || lower.includes('tea') || lower.includes('lake') || lower.includes('garden') || lower.includes('waterfall') || lower.includes('wildlife') || lower.includes('scenic')) {
    return 'Nature';
  }
  if (lower.includes('adventure') || lower.includes('trek') || lower.includes('raft') || lower.includes('mountaineering')) {
    return 'Adventure';
  }
  if (lower.includes('food') || lower.includes('cafe') || lower.includes('restaurant')) {
    return 'Restaurants';
  }
  return 'Attractions';
}

const EXPLORE_FALLBACK_IMAGES: Record<OnboardingExploreCategory, string> = {
  Attractions:
    'https://images.unsplash.com/photo-1544735716-392fe2489ffa?auto=format&fit=crop&w=900&q=80',
  Nature:
    'https://images.unsplash.com/photo-1506905925346-21bda4d32df4?auto=format&fit=crop&w=900&q=80',
  'Historical Places':
    'https://images.unsplash.com/photo-1524492412937-b28074a5d7da?auto=format&fit=crop&w=900&q=80',
  Restaurants:
    'https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?auto=format&fit=crop&w=900&q=80',
  Hotels:
    'https://images.unsplash.com/photo-1566073771259-6a8506099945?auto=format&fit=crop&w=900&q=80',
  Adventure:
    'https://images.unsplash.com/photo-1551632811-561732d1e306?auto=format&fit=crop&w=900&q=80',
};

function makeSlug(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 40);
}

/**
 * Returns 10–12 destination-aware Explore cards spanning all 6 categories:
 * Attractions, Nature, Historical Places, Restaurants, Hotels, Adventure.
 */
export function getExploreItemsForDestination(
  destination: string
): OnboardingExploreItem[] {
  const cleanDest = destination.trim() || 'Darjeeling';
  const destSlug = makeSlug(cleanDest);
  const { places } = buildDemoPlaces(cleanDest);
  const hotels = buildDemoHotels(cleanDest);

  const items: OnboardingExploreItem[] = [];
  const usedNames = new Set<string>();

  const pushUnique = (item: OnboardingExploreItem) => {
    const key = item.name.trim().toLowerCase();
    if (usedNames.has(key)) return;
    usedNames.add(key);
    items.push(item);
  };

  // 1. Add top places from mockDiscoveryData
  places.slice(0, 5).forEach((p, idx) => {
    const mappedCat = mapPlaceCategoryToExplore(p.category);
    pushUnique({
      id: `${destSlug}-place-${idx + 1}`,
      name: p.name,
      location: p.address,
      description: p.description || p.notes,
      category: mappedCat,
      estimatedPrice: idx === 0 ? 350 : 250 + idx * 120,
      rating: p.rating,
      imageUrl: p.imageUrl || EXPLORE_FALLBACK_IMAGES[mappedCat],
      isHotel: false,
    });
  });

  // 2. Add top 3 hotels from mockDiscoveryData
  hotels.slice(0, 3).forEach((h, idx) => {
    pushUnique({
      id: `${destSlug}-hotel-${idx + 1}`,
      name: h.name,
      location: h.address,
      description: `${h.distanceFromCenter}. Includes ${h.amenities.slice(0, 3).join(', ')}.`,
      category: 'Hotels',
      estimatedPrice: h.pricePerNight,
      rating: h.rating,
      imageUrl: h.imageUrl || EXPLORE_FALLBACK_IMAGES.Hotels,
      isHotel: true,
    });
  });

  // 3. Ensure all 6 categories are richly represented (especially Restaurants, Adventure, Historical Places, Nature, Attractions)
  const lowerDest = cleanDest.toLowerCase();
  const isDarjeeling = lowerDest.includes('darjeeling');

  const supplementary: OnboardingExploreItem[] = [
    {
      id: `${destSlug}-rest-1`,
      name: isDarjeeling
        ? "Glenary's Bakery & Heritage Cafe"
        : `${cleanDest} Heritage Kitchen & Cafe`,
      location: `Central Promenade, ${cleanDest}`,
      description: isDarjeeling
        ? 'Iconic colonial-era bakery and hillside restaurant serving fresh bakes, Darjeeling tea, and hearty breakfasts.'
        : `Popular local dining spot in ${cleanDest} celebrated for authentic regional dishes and artisan coffee.`,
      category: 'Restaurants',
      estimatedPrice: 650,
      rating: 4.6,
      imageUrl: EXPLORE_FALLBACK_IMAGES.Restaurants,
      isHotel: false,
    },
    {
      id: `${destSlug}-rest-2`,
      name: isDarjeeling
        ? 'Keventers Rooftop Terrace'
        : `${cleanDest} Spice & Courtyard Bistro`,
      location: `Mall Square, ${cleanDest}`,
      description: isDarjeeling
        ? 'Open-air terrace breakfast favorite with panoramic Kanchenjunga views, hot chocolate, and classic platters.'
        : `Relaxed evening bistro in ${cleanDest} ideal for group dinners and local specialties.`,
      category: 'Restaurants',
      estimatedPrice: 550,
      rating: 4.5,
      imageUrl:
        'https://images.unsplash.com/photo-1555396273-367ea4eb4db5?auto=format&fit=crop&w=900&q=80',
      isHotel: false,
    },
    {
      id: `${destSlug}-adv-1`,
      name: isDarjeeling
        ? 'Rangeet Valley Ropeway & Ridge Trail'
        : `${cleanDest} Scenic Ridge & Outdoor Trail`,
      location: `Upper Ridge, ${cleanDest}`,
      description: isDarjeeling
        ? 'Thrilling cable car glide over lush tea slopes paired with a guided ridge walk.'
        : `Guided half-day outdoor excursion with sweeping viewpoints and photo stops around ${cleanDest}.`,
      category: 'Adventure',
      estimatedPrice: 900,
      rating: 4.6,
      imageUrl: EXPLORE_FALLBACK_IMAGES.Adventure,
      isHotel: false,
    },
    {
      id: `${destSlug}-hist-1`,
      name: `${cleanDest} Old Quarter Heritage Walk`,
      location: `Historic Center, ${cleanDest}`,
      description: `Discover storied architecture, shrines, and local craft lanes across ${cleanDest}.`,
      category: 'Historical Places',
      estimatedPrice: 300,
      rating: 4.5,
      imageUrl: EXPLORE_FALLBACK_IMAGES['Historical Places'],
      isHotel: false,
    },
    {
      id: `${destSlug}-nat-1`,
      name: `${cleanDest} Botanical & Valley Overlook`,
      location: `Scenic Loop, ${cleanDest}`,
      description: `Peaceful morning nature trail with lush greenery and golden-hour vistas.`,
      category: 'Nature',
      estimatedPrice: 200,
      rating: 4.5,
      imageUrl: EXPLORE_FALLBACK_IMAGES.Nature,
      isHotel: false,
    },
    {
      id: `${destSlug}-att-1`,
      name: `${cleanDest} Town Square & Artisan Market`,
      location: `Main Promenade, ${cleanDest}`,
      description: `Lively weekend hub for souvenirs, street treats, and evening strolls.`,
      category: 'Attractions',
      estimatedPrice: 400,
      rating: 4.4,
      imageUrl: EXPLORE_FALLBACK_IMAGES.Attractions,
      isHotel: false,
    },
  ];

  // Add Restaurants & Adventure first, then fill any missing categories up to 12 items
  for (const extra of supplementary) {
    const hasCategory = items.some((i) => i.category === extra.category);
    if (!hasCategory || items.length < 11) {
      pushUnique(extra);
    }
    if (items.length >= 12) break;
  }

  return items.slice(0, 12);
}

/**
 * Clean async weather preview provider structured so a live Weather API
 * can be swapped in later without changing any onboarding UI components.
 */
export async function getWeatherPreviewForDestination(
  destination: string
): Promise<OnboardingWeatherPreview> {
  const cleanDest = destination.trim() || 'Darjeeling';
  await new Promise((resolve) => setTimeout(resolve, 250));

  const bundle = buildDemoWeather(cleanDest);
  const firstDay = bundle.forecast[0];

  return {
    destination: cleanDest,
    condition: bundle.current.condition,
    temperature: bundle.current.temp,
    icon: firstDay?.icon ?? '02d',
    humidity: bundle.current.humidity,
    windSpeed: bundle.current.windSpeed,
    description: bundle.current.description,
    source: 'mock',
  };
}

export function hasCompletedOnboarding(): boolean {
  try {
    return localStorage.getItem(ONBOARDING_COMPLETED_KEY) === 'true';
  } catch {
    return false;
  }
}

export function setOnboardingCompleted(val: boolean): void {
  try {
    localStorage.setItem(ONBOARDING_COMPLETED_KEY, val ? 'true' : 'false');
  } catch {
    // ignore storage errors in restricted environments
  }
}

export function saveOnboardingSummary(summary: OnboardingState): void {
  try {
    const payload: OnboardingState = {
      ...summary,
      createdAt: summary.createdAt ?? new Date().toISOString(),
    };
    localStorage.setItem(ONBOARDING_SUMMARY_KEY, JSON.stringify(payload));
  } catch {
    // ignore storage errors
  }
}

export function getOnboardingSummary(): OnboardingState | null {
  try {
    const raw = localStorage.getItem(ONBOARDING_SUMMARY_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as OnboardingState;
  } catch {
    return null;
  }
}
