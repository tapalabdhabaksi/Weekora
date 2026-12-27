import type {
  ItineraryDay,
  ItineraryPace,
  WeatherForecast,
} from '../types';
import {
  buildDemoHotels,
  buildDemoItinerary,
  buildDemoPlaces,
  buildDemoWeather,
} from './mockDiscoveryData';

export interface DiscoveredPlace {
  name: string;
  address: string;
  category: string;
  description?: string;
  rating?: number;
  reviewsCount?: number;
  distanceText?: string;
  durationText?: string;
  notes?: string;
  imageUrl?: string;
  source: 'google_maps' | 'demo';
  lat?: number;
  lng?: number;
}

export interface RouteSummary {
  distanceText: string;
  durationText: string;
}

export interface PlacesSearchResponse {
  source: 'google_maps' | 'demo';
  notice?: string;
  query: string;
  origin?: string;
  routeSummary?: RouteSummary;
  places: DiscoveredPlace[];
}

export interface CurrentWeather {
  temp: number;
  condition: string;
  description: string;
  humidity: number;
  windSpeed: number;
  rainProbability: number;
}

export interface WeatherResponse {
  source: 'openweather' | 'demo';
  notice?: string;
  destination: string;
  current: CurrentWeather;
  forecast: WeatherForecast[];
  forecasts: WeatherForecast[];
  alerts: string[];
  indoorAlternatives: string[];
}

export interface SearchHotelsParams {
  destination: string;
  checkIn?: string;
  checkOut?: string;
  members?: number;
  rooms?: number;
  maxPrice?: number;
  minRating?: number;
  facilities?: string[];
}

export interface DiscoveredHotel {
  name: string;
  address: string;
  pricePerNight: number;
  currency: string;
  rating?: number;
  availability: string;
  amenities: string[];
  distanceFromCenter?: string;
  isIndicative?: boolean;
  imageUrl?: string;
  source: 'hotel_api' | 'demo';
}

export interface HotelsSearchResponse {
  source: 'hotel_api' | 'demo';
  isIndicative?: boolean;
  notice?: string;
  destination: string;
  checkIn?: string;
  checkOut?: string;
  members?: number;
  rooms?: number;
  hotels: DiscoveredHotel[];
}

export interface GenerateItineraryPayload {
  destination: string;
  startingPoint?: string;
  startDate: string;
  endDate: string;
  totalBudget?: number;
  currency?: string;
  purpose?: string;
  membersCount?: number;
  pace?: ItineraryPace;
  interests?: string[];
  preferredActivities?: string[];
  notes?: string;
  savedPlaces?: Array<{ name: string; category?: string; address?: string }>;
  savedHotels?: Array<{ name: string; pricePerNight?: number }>;
}

export interface ItineraryCostBreakdown {
  transport: number;
  accommodation: number;
  food: number;
  activities: number;
  emergency: number;
}

export interface GenerateItineraryResponse {
  source: 'gemini' | 'demo';
  notice?: string;
  days: ItineraryDay[];
  tips: string[];
  estimatedTotalCost: number;
  costBreakdown: ItineraryCostBreakdown;
  alternativeActivities: string[];
  generatedAt: string;
}

export class ApiClientError extends Error {
  status?: number;
  isNetworkError: boolean;

  constructor(message: string, options?: { status?: number; isNetworkError?: boolean }) {
    super(message);
    this.name = 'ApiClientError';
    this.status = options?.status;
    this.isNetworkError = Boolean(options?.isNetworkError);
  }
}

function delay(ms: number): Promise<void> {
  return new Promise((resolve) => window.setTimeout(resolve, ms));
}

/**
 * Searches tourist attractions and route distance/duration locally using curated presets.
 */
export async function searchPlaces(
  query: string,
  origin?: string
): Promise<PlacesSearchResponse> {
  const cleanQuery = query.trim();
  if (!cleanQuery) {
    throw new ApiClientError('Please enter a destination or place to search.');
  }

  await delay(320);
  const { places, routeSummary } = buildDemoPlaces(cleanQuery, origin?.trim() || undefined);

  return {
    source: 'demo',
    query: cleanQuery,
    origin: origin?.trim() || undefined,
    routeSummary,
    places,
  };
}

/**
 * Fetches current weather, multi-day forecast, rain alerts, and indoor alternatives locally.
 */
export async function fetchWeather(
  destination: string,
  startDate: string,
  endDate: string
): Promise<WeatherResponse> {
  const cleanDestination = destination.trim();
  if (!cleanDestination) {
    throw new ApiClientError('A trip destination is required to fetch weather.');
  }

  await delay(320);
  const bundle = buildDemoWeather(
    cleanDestination,
    startDate.trim() || undefined,
    endDate.trim() || undefined
  );

  return {
    source: 'demo',
    destination: cleanDestination,
    current: bundle.current,
    forecast: bundle.forecast,
    forecasts: bundle.forecast,
    alerts: bundle.alerts,
    indoorAlternatives: bundle.indoorAlternatives,
  };
}

/**
 * Searches hotels locally with filters (dates, members, rooms, price, rating, facilities).
 */
export async function searchHotels(
  paramsOrDestination: SearchHotelsParams | string,
  checkIn?: string,
  checkOut?: string,
  maxPrice?: number
): Promise<HotelsSearchResponse> {
  const opts: SearchHotelsParams =
    typeof paramsOrDestination === 'string'
      ? { destination: paramsOrDestination, checkIn, checkOut, maxPrice }
      : paramsOrDestination;

  const cleanDestination = opts.destination.trim();
  if (!cleanDestination) {
    throw new ApiClientError('Please enter a destination to search hotels.');
  }

  await delay(340);
  const hotels = buildDemoHotels(cleanDestination, {
    maxPrice:
      typeof opts.maxPrice === 'number' && Number.isFinite(opts.maxPrice) && opts.maxPrice > 0
        ? Math.round(opts.maxPrice)
        : undefined,
    minRating:
      typeof opts.minRating === 'number' && Number.isFinite(opts.minRating) && opts.minRating > 0
        ? opts.minRating
        : undefined,
    facilities: opts.facilities && opts.facilities.length > 0 ? opts.facilities : undefined,
  });

  return {
    source: 'demo',
    isIndicative: true,
    notice: 'Showing indicative weekend hotel pricing and availability.',
    destination: cleanDestination,
    checkIn: opts.checkIn?.trim() || undefined,
    checkOut: opts.checkOut?.trim() || undefined,
    members: opts.members,
    rooms: opts.rooms,
    hotels,
  };
}

/**
 * Generates a structured day-by-day weekend itinerary locally with cost breakdown and backup ideas.
 */
export async function generateAiItinerary(
  payload: GenerateItineraryPayload
): Promise<GenerateItineraryResponse> {
  if (!payload.destination.trim() || !payload.startDate.trim() || !payload.endDate.trim()) {
    throw new ApiClientError(
      'Destination, start date, and end date are required to generate an itinerary.'
    );
  }

  await delay(550);
  const result = buildDemoItinerary({
    destination: payload.destination.trim(),
    startingPoint: payload.startingPoint?.trim(),
    startDate: payload.startDate.trim(),
    endDate: payload.endDate.trim(),
    totalBudget: payload.totalBudget,
    currency: payload.currency,
    purpose: payload.purpose,
    membersCount: payload.membersCount,
    pace: payload.pace,
    interests: payload.interests,
    preferredActivities: payload.preferredActivities,
    notes: payload.notes,
    savedPlaces: payload.savedPlaces,
    savedHotels: payload.savedHotels,
  });

  return {
    source: 'demo',
    days: result.days,
    tips: result.tips,
    estimatedTotalCost: result.estimatedTotalCost,
    costBreakdown: result.costBreakdown,
    alternativeActivities: result.alternativeActivities,
    generatedAt: new Date().toISOString(),
  };
}
