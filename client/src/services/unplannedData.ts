/* -------------------------------------------------------------------------- */
/* Weekora — Unplanned Trip Discovery Catalog, Geo Mapper & AI Budget Engine  */
/* 100% Frontend-Only (Zero Backend / Zero API Keys)                          */
/* -------------------------------------------------------------------------- */

export type UnplannedBudgetTier = 'low' | 'moderate' | 'premium';

export type AccommodationCategory =
  | 'Budget Hotel'
  | 'Hostel'
  | 'Homestay'
  | 'Resort'
  | 'Premium Hotel'
  | 'Mountain View Stay';

export const ACCOMMODATION_CATEGORIES: readonly AccommodationCategory[] = [
  'Budget Hotel',
  'Hostel',
  'Homestay',
  'Resort',
  'Premium Hotel',
  'Mountain View Stay',
] as const;

export interface TravelInterestOption {
  id: string;
  title: string;
  description: string;
  icon: string;
}

export const TRAVEL_INTERESTS: readonly TravelInterestOption[] = [
  {
    id: 'adventure',
    title: 'Adventure',
    description: 'Paragliding, river rafting, zip-lining, and adrenaline-packed outings.',
    icon: 'Compass',
  },
  {
    id: 'hiking',
    title: 'Hiking',
    description: 'Scenic day hikes, ridge walks, and forest trails.',
    icon: 'Footprints',
  },
  {
    id: 'trekking',
    title: 'Trekking',
    description: 'High-altitude mountain trails, sunrise summits, and valley treks.',
    icon: 'Mountain',
  },
  {
    id: 'nature-mountains',
    title: 'Nature & Mountains',
    description: 'Misty peaks, tea estates, waterfalls, and serene mountain vistas.',
    icon: 'Trees',
  },
  {
    id: 'beach-relaxation',
    title: 'Beach & Relaxation',
    description: 'Sunlit coastlines, calm waters, and slow sunset evenings.',
    icon: 'Waves',
  },
  {
    id: 'historical-places',
    title: 'Historical Places',
    description: 'Royal forts, heritage palaces, museums, and colonial landmarks.',
    icon: 'Landmark',
  },
  {
    id: 'cultural-experiences',
    title: 'Cultural Experiences',
    description: 'Local traditions, folk arts, bustling bazaars, and authentic crafts.',
    icon: 'Sparkles',
  },
  {
    id: 'wildlife-safari',
    title: 'Wildlife & Safari',
    description: 'National parks, forest watchtowers, jeep safaris, and birding.',
    icon: 'Binoculars',
  },
  {
    id: 'photography',
    title: 'Photography',
    description: 'Golden-hour viewpoints, misty landscapes, and vibrant street scenes.',
    icon: 'Camera',
  },
  {
    id: 'camping',
    title: 'Camping',
    description: 'Riverside tents, stargazing bonfires, and hillside camps.',
    icon: 'Tent',
  },
  {
    id: 'spiritual-religious',
    title: 'Spiritual & Religious',
    description: 'Peaceful monasteries, ancient temples, and riverside ghats.',
    icon: 'Sun',
  },
  {
    id: 'food-local-culture',
    title: 'Food & Local Culture',
    description: 'Regional street eats, iconic bakeries, and traditional thalis.',
    icon: 'Utensils',
  },
  {
    id: 'romantic-getaway',
    title: 'Romantic Getaway',
    description: 'Cozy hillside stays, candlelit cafes, and scenic viewpoints.',
    icon: 'Heart',
  },
  {
    id: 'family-vacation',
    title: 'Family Vacation',
    description: 'Comfortable paces, kid-friendly attractions, and memorable bonding.',
    icon: 'Users',
  },
  {
    id: 'weekend-escape',
    title: 'Weekend Escape',
    description: 'Short, refreshing 2–3 day getaways with minimal transit stress.',
    icon: 'Calendar',
  },
] as const;

export interface TravelMethodOption {
  id: string;
  title: string;
  description: string;
  icon: string;
  costFactor: number;
}

export const TRAVEL_METHODS: readonly TravelMethodOption[] = [
  {
    id: 'bike',
    title: 'Bike',
    description: 'Scenic two-wheeler road trip with maximum route freedom.',
    icon: 'Bike',
    costFactor: 0.65,
  },
  {
    id: 'car',
    title: 'Car',
    description: 'Flexible self-drive or group road trip at your own pace.',
    icon: 'Car',
    costFactor: 0.95,
  },
  {
    id: 'bus',
    title: 'Bus',
    description: 'Budget-friendly intercity Volvo or state-run coaches.',
    icon: 'Bus',
    costFactor: 0.55,
  },
  {
    id: 'train',
    title: 'Train',
    description: 'Comfortable overnight or scenic rail journeys.',
    icon: 'Train',
    costFactor: 0.6,
  },
  {
    id: 'flight',
    title: 'Flight',
    description: 'Fastest option for distant regions and short weekends.',
    icon: 'Plane',
    costFactor: 2.1,
  },
  {
    id: 'shared-taxi',
    title: 'Shared Taxi',
    description: 'Popular hill-station shared jeeps and point-to-point cabs.',
    icon: 'Users',
    costFactor: 0.75,
  },
  {
    id: 'private-taxi',
    title: 'Private Taxi',
    description: 'Door-to-door dedicated cab with driver for effortless sightseeing.',
    icon: 'CarTaxiFront',
    costFactor: 1.45,
  },
  {
    id: 'public-transportation',
    title: 'Public Transportation',
    description: 'Mix of local trains, buses, and shared transit for ultra-low cost.',
    icon: 'TramFront',
    costFactor: 0.5,
  },
  {
    id: 'any-available',
    title: 'Any Available Option',
    description: 'Let Weekora pick the best value-for-time transit mix.',
    icon: 'Route',
    costFactor: 1.0,
  },
] as const;

export interface UnplannedHotelOption {
  id: string;
  name: string;
  location: string;
  rating: number;
  pricePerNight: number;
  category: AccommodationCategory;
  description: string;
  imageUrl: string;
}

export interface UnplannedRestaurantOption {
  id: string;
  name: string;
  cuisine: string;
  location: string;
  rating: number;
  estimatedPrice: number;
  description: string;
  imageUrl: string;
}

export interface UnplannedDestinationCatalogItem {
  id: string;
  name: string;
  location: string;
  region: string;
  description: string;
  approxDistanceKm: number;
  distanceLabel: string;
  baseTransportCost: number;
  baseAccommodationPerNight: number;
  popularAttractions: string[];
  recommendedNights: number;
  recommendedDurationLabel: string;
  interests: string[];
  imageUrl: string;
  nearbyIds: string[];
  hotels: UnplannedHotelOption[];
  restaurants: UnplannedRestaurantOption[];
  localFoods: { name: string; description: string }[];
}

export interface RankedDestinationRecommendation extends UnplannedDestinationCatalogItem {
  matchScore: number;
  matchReasons: string[];
  estimatedTransportCost: number;
  estimatedAccommodationCost: number;
  estimatedOverallCost: number;
}

export interface ItineraryStop {
  id: string;
  destinationId: string;
  name: string;
  location: string;
  nights: number;
  imageUrl: string;
  isCustom?: boolean;
}

export interface UnplannedBudgetBreakdown {
  transportation: number;
  hotel: number;
  food: number;
  activities: number;
  localTransport: number;
  other: number;
  totalEstimated: number;
  userBudget: number;
  remaining: number;
  isOverBudget: boolean;
  alternatives: {
    title: string;
    description: string;
    estimatedSavings: number;
  }[];
}

export interface UnplannedTripState {
  overallBudget: number;
  currency: string;
  budgetTier: UnplannedBudgetTier;
  groupType: string;
  adults: number;
  children: number;
  memberNames: string[];
  interests: string[];
  travelMethods: string[];
  startingLocation: string;
  locationSource: 'geolocation' | 'manual' | null;
  detectedCoords?: { lat: number; lng: number };
  stops: ItineraryStop[];
  selectedHotels: Record<string, UnplannedHotelOption | null>;
  selectedRestaurants: Record<string, UnplannedRestaurantOption[]>;
  skippedHotels: Record<string, boolean>;
}

export interface UnplannedTripSummary extends UnplannedTripState {
  tripId?: string;
  mode: 'unplanned';
  budgetBreakdown: UnplannedBudgetBreakdown;
  completedAt: string;
}

/* -------------------------------------------------------------------------- */
/* Curated Unsplash Imagery                                                   */
/* -------------------------------------------------------------------------- */

const IMG = {
  darjeeling: 'https://images.unsplash.com/photo-1544735716-392fe2489ffa?auto=format&fit=crop&w=900&q=80',
  gangtok: 'https://images.unsplash.com/photo-1626621341517-bbf3d9990a23?auto=format&fit=crop&w=900&q=80',
  pelling: 'https://images.unsplash.com/photo-1506905925346-21bda4d32df4?auto=format&fit=crop&w=900&q=80',
  kalimpong: 'https://images.unsplash.com/photo-1597074866923-dc0589150358?auto=format&fit=crop&w=900&q=80',
  dooars: 'https://images.unsplash.com/photo-1441974231531-c6227db76b6e?auto=format&fit=crop&w=900&q=80',
  mirik: 'https://images.unsplash.com/photo-1501785888041-af3ef285b470?auto=format&fit=crop&w=900&q=80',
  shillong: 'https://images.unsplash.com/photo-1432405972618-c60b0225b8f9?auto=format&fit=crop&w=900&q=80',
  coorg: 'https://images.unsplash.com/photo-1593693397690-362cb9666fc2?auto=format&fit=crop&w=900&q=80',
  goa: 'https://images.unsplash.com/photo-1512343879784-a960bf40e7f2?auto=format&fit=crop&w=900&q=80',
  manali: 'https://images.unsplash.com/photo-1519681393784-d120267933ba?auto=format&fit=crop&w=900&q=80',
  rishikesh: 'https://images.unsplash.com/photo-1589308078059-be1415eab4c3?auto=format&fit=crop&w=900&q=80',
  jaipur: 'https://images.unsplash.com/photo-1599661046289-e31897846e41?auto=format&fit=crop&w=900&q=80',
  hotelBudget: 'https://images.unsplash.com/photo-1590490360182-c33d57733427?auto=format&fit=crop&w=800&q=80',
  hotelHostel: 'https://images.unsplash.com/photo-1555854877-bab0e564b8d5?auto=format&fit=crop&w=800&q=80',
  hotelHomestay: 'https://images.unsplash.com/photo-1520250497591-112f2f40a3f4?auto=format&fit=crop&w=800&q=80',
  hotelResort: 'https://images.unsplash.com/photo-1571896349842-33c89424de2d?auto=format&fit=crop&w=800&q=80',
  hotelPremium: 'https://images.unsplash.com/photo-1542314831-068cd1dbfeeb?auto=format&fit=crop&w=800&q=80',
  hotelMountain: 'https://images.unsplash.com/photo-1566073771259-6a8506099945?auto=format&fit=crop&w=800&q=80',
  foodCafe: 'https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?auto=format&fit=crop&w=800&q=80',
  foodLocal: 'https://images.unsplash.com/photo-1555396273-367ea4eb4db5?auto=format&fit=crop&w=800&q=80',
  foodDining: 'https://images.unsplash.com/photo-1414235077428-338989a2e8c0?auto=format&fit=crop&w=800&q=80',
};

/* -------------------------------------------------------------------------- */
/* Destination Coordinates (for proximity scoring)                            */
/* -------------------------------------------------------------------------- */

const DESTINATION_COORDS: Record<string, { lat: number; lng: number }> = {
  darjeeling: { lat: 27.041, lng: 88.2663 },
  gangtok: { lat: 27.3389, lng: 88.6065 },
  pelling: { lat: 27.319, lng: 88.24 },
  kalimpong: { lat: 27.0594, lng: 88.4695 },
  dooars: { lat: 26.758, lng: 88.817 },
  mirik: { lat: 26.8855, lng: 88.1846 },
  shillong: { lat: 25.5788, lng: 91.8933 },
  coorg: { lat: 12.3375, lng: 75.8069 },
  goa: { lat: 15.2993, lng: 74.124 },
  manali: { lat: 32.2432, lng: 77.1892 },
  rishikesh: { lat: 30.0869, lng: 78.2676 },
  jaipur: { lat: 26.9124, lng: 75.7873 },
};

/* -------------------------------------------------------------------------- */
/* Built-in 16 Indian Cities for Client-Side Geolocation Mapping              */
/* -------------------------------------------------------------------------- */

export interface MockIndianCity {
  city: string;
  state: string;
  label: string;
  lat: number;
  lng: number;
}

export const INDIAN_CITIES: readonly MockIndianCity[] = [
  { city: 'Kolkata', state: 'West Bengal', label: 'Kolkata, West Bengal', lat: 22.5726, lng: 88.3639 },
  { city: 'Siliguri', state: 'West Bengal', label: 'Siliguri, West Bengal', lat: 26.7271, lng: 88.3953 },
  { city: 'Bengaluru', state: 'Karnataka', label: 'Bengaluru, Karnataka', lat: 12.9716, lng: 77.5946 },
  { city: 'Mumbai', state: 'Maharashtra', label: 'Mumbai, Maharashtra', lat: 19.076, lng: 72.8777 },
  { city: 'New Delhi', state: 'Delhi', label: 'New Delhi, Delhi', lat: 28.6139, lng: 77.209 },
  { city: 'Guwahati', state: 'Assam', label: 'Guwahati, Assam', lat: 26.1445, lng: 91.7362 },
  { city: 'Darjeeling', state: 'West Bengal', label: 'Darjeeling, West Bengal', lat: 27.041, lng: 88.2663 },
  { city: 'Gangtok', state: 'Sikkim', label: 'Gangtok, Sikkim', lat: 27.3389, lng: 88.6065 },
  { city: 'Pune', state: 'Maharashtra', label: 'Pune, Maharashtra', lat: 18.5204, lng: 73.8567 },
  { city: 'Hyderabad', state: 'Telangana', label: 'Hyderabad, Telangana', lat: 17.385, lng: 78.4867 },
  { city: 'Chennai', state: 'Tamil Nadu', label: 'Chennai, Tamil Nadu', lat: 13.0827, lng: 80.2707 },
  { city: 'Jaipur', state: 'Rajasthan', label: 'Jaipur, Rajasthan', lat: 26.9124, lng: 75.7873 },
  { city: 'Chandigarh', state: 'Chandigarh', label: 'Chandigarh, Punjab', lat: 30.7333, lng: 76.7794 },
  { city: 'Kochi', state: 'Kerala', label: 'Kochi, Kerala', lat: 9.9312, lng: 76.2673 },
  { city: 'Ahmedabad', state: 'Gujarat', label: 'Ahmedabad, Gujarat', lat: 23.0225, lng: 72.5714 },
  { city: 'Lucknow', state: 'Uttar Pradesh', label: 'Lucknow, Uttar Pradesh', lat: 26.8467, lng: 80.9462 },
] as const;

function haversineKm(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const R = 6371;
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) *
      Math.cos(toRad(lat2)) *
      Math.sin(dLng / 2) *
      Math.sin(dLng / 2);
  return Math.round(R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a)));
}

export interface MappedGeoLocation extends MockIndianCity {
  distanceKm: number;
}

/**
 * Purely client-side geolocation mapper: finds the nearest Indian city
 * from browser coordinates with zero external API calls.
 */
export function mapCoordinatesToMockLocation(lat: number, lng: number): MappedGeoLocation {
  let nearest = INDIAN_CITIES[0];
  let minDistance = haversineKm(lat, lng, nearest.lat, nearest.lng);

  for (let i = 1; i < INDIAN_CITIES.length; i++) {
    const candidate = INDIAN_CITIES[i];
    const dist = haversineKm(lat, lng, candidate.lat, candidate.lng);
    if (dist < minDistance) {
      minDistance = dist;
      nearest = candidate;
    }
  }

  return {
    ...nearest,
    distanceKm: minDistance,
  };
}

function resolveOriginCoords(
  startingLocation: string,
  detectedCoords?: { lat: number; lng: number }
): { lat: number; lng: number } | null {
  if (detectedCoords) return detectedCoords;
  const clean = startingLocation.trim().toLowerCase();
  if (!clean) return null;

  const cityMatch = INDIAN_CITIES.find(
    (c) =>
      clean.includes(c.city.toLowerCase()) ||
      c.label.toLowerCase().includes(clean)
  );
  if (cityMatch) return { lat: cityMatch.lat, lng: cityMatch.lng };

  const destMatch = Object.entries(DESTINATION_COORDS).find(([key]) =>
    clean.includes(key)
  );
  return destMatch ? destMatch[1] : null;
}

/* -------------------------------------------------------------------------- */
/* Helper to build 6-category hotel lineup for a destination                  */
/* -------------------------------------------------------------------------- */

function buildHotelsFor(
  destId: string,
  destName: string,
  area: string,
  basePrice: number,
  overrides?: Partial<Record<AccommodationCategory, { name: string; price?: number; rating?: number; desc?: string }>>
): UnplannedHotelOption[] {
  const specs: Array<{
    category: AccommodationCategory;
    suffix: string;
    multiplier: number;
    rating: number;
    desc: string;
    imageUrl: string;
  }> = [
    {
      category: 'Hostel',
      suffix: 'Backpacker Social Hostel',
      multiplier: 0.45,
      rating: 4.2,
      desc: 'Lively dorms and private bunks with common lounge, Wi-Fi, and travel desk.',
      imageUrl: IMG.hotelHostel,
    },
    {
      category: 'Budget Hotel',
      suffix: 'Central Comfort Inn',
      multiplier: 0.75,
      rating: 4.1,
      desc: 'Clean, well-located rooms with hot water, Wi-Fi, and easy market access.',
      imageUrl: IMG.hotelBudget,
    },
    {
      category: 'Homestay',
      suffix: 'Hearth & Heritage Homestay',
      multiplier: 0.85,
      rating: 4.6,
      desc: 'Warm family-run stay offering home-cooked regional breakfast and local tips.',
      imageUrl: IMG.hotelHomestay,
    },
    {
      category: 'Mountain View Stay',
      suffix: 'Ridge Panorama Lodge',
      multiplier: 1.15,
      rating: 4.5,
      desc: 'Balcony rooms framed by sweeping sunrise vistas and serene hillside air.',
      imageUrl: IMG.hotelMountain,
    },
    {
      category: 'Resort',
      suffix: 'Nature Mist Resort',
      multiplier: 1.7,
      rating: 4.7,
      desc: 'Spacious cottages with garden lawns, multi-cuisine dining, and curated tours.',
      imageUrl: IMG.hotelResort,
    },
    {
      category: 'Premium Hotel',
      suffix: 'Grand Heritage Suites',
      multiplier: 2.6,
      rating: 4.8,
      desc: 'Luxury suites with concierge service, spa lounge, and fine dining.',
      imageUrl: IMG.hotelPremium,
    },
  ];

  return specs.map((spec, idx) => {
    const custom = overrides?.[spec.category];
    const price = custom?.price ?? Math.round((basePrice * spec.multiplier) / 50) * 50;
    return {
      id: `${destId}-hotel-${idx + 1}`,
      name: custom?.name ?? `${destName} ${spec.suffix}`,
      location: `${area}, ${destName}`,
      rating: custom?.rating ?? spec.rating,
      pricePerNight: Math.max(650, price),
      category: spec.category,
      description: custom?.desc ?? spec.desc,
      imageUrl: spec.imageUrl,
    };
  });
}

/* -------------------------------------------------------------------------- */
/* Rich 12-Destination Mock Catalog                                           */
/* -------------------------------------------------------------------------- */

export const UNPLANNED_DESTINATIONS: readonly UnplannedDestinationCatalogItem[] = [
  {
    id: 'darjeeling',
    name: 'Darjeeling',
    location: 'West Bengal',
    region: 'Eastern Himalayas',
    description:
      'Misty colonial hill station celebrated for Tiger Hill sunrises over Kanchenjunga, emerald tea gardens, and the UNESCO Toy Train.',
    approxDistanceKm: 65,
    distanceLabel: '65 km from Siliguri (~2h 45m)',
    baseTransportCost: 1400,
    baseAccommodationPerNight: 2200,
    popularAttractions: [
      'Tiger Hill Sunrise',
      'Batasia Loop',
      'Ghoom Monastery',
      'Mall Road (Chowrasta)',
      'Happy Valley Tea Estate',
      'Himalayan Mountaineering Institute',
    ],
    recommendedNights: 2,
    recommendedDurationLabel: '2 Nights / 3 Days',
    interests: [
      'Nature & Mountains',
      'Photography',
      'Food & Local Culture',
      'Cultural Experiences',
      'Romantic Getaway',
      'Family Vacation',
      'Weekend Escape',
      'Historical Places',
    ],
    imageUrl: IMG.darjeeling,
    nearbyIds: ['mirik', 'kalimpong', 'gangtok', 'pelling'],
    hotels: buildHotelsFor('darjeeling', 'Darjeeling', 'Chowrasta & Gandhi Road', 2200, {
      'Mountain View Stay': {
        name: 'Mountain View Resort',
        price: 2000,
        rating: 4.4,
        desc: 'Cozy hillside rooms with Kanchenjunga sunrise views, Wi-Fi, and parking.',
      },
      Homestay: {
        name: 'Pinecrest Heritage Homestay',
        price: 1650,
        rating: 4.6,
        desc: 'Warm Darjeeling hospitality near Observatory Hill with fresh estate tea.',
      },
      'Premium Hotel': {
        name: 'Windamere Colonial Villa',
        price: 6800,
        rating: 4.8,
        desc: 'Iconic Victorian hill-station charm with fireplace lounges and high tea.',
      },
    }),
    restaurants: [
      {
        id: 'darjeeling-rest-1',
        name: "Glenary's Bakery & Cafe",
        cuisine: 'Bakery, Continental & Tea',
        location: 'Nehru Road, Mall Road',
        rating: 4.6,
        estimatedPrice: 550,
        description: 'Century-old Darjeeling landmark famous for pastries, scones, and valley views.',
        imageUrl: IMG.foodCafe,
      },
      {
        id: 'darjeeling-rest-2',
        name: 'Kunga Restaurant',
        cuisine: 'Tibetan & Himalayan',
        location: 'Gandhi Road, Darjeeling',
        rating: 4.7,
        estimatedPrice: 350,
        description: 'Beloved cozy eatery serving steaming hand-folded momos and hearty thukpa.',
        imageUrl: IMG.foodLocal,
      },
      {
        id: 'darjeeling-rest-3',
        name: "Keventer's Terrace",
        cuisine: 'Breakfast & Cafe',
        location: 'Nehru Road, Darjeeling',
        rating: 4.5,
        estimatedPrice: 450,
        description: 'Open-air heritage terrace ideal for mountain-view breakfast platters and hot chocolate.',
        imageUrl: IMG.foodDining,
      },
    ],
    localFoods: [
      {
        name: 'Darjeeling Momos',
        description: 'Delicate steamed or pan-fried dumplings served with fiery tomato-sesame chutney.',
      },
      {
        name: 'Himalayan Thukpa',
        description: 'Warm, aromatic Tibetan noodle soup packed with mountain herbs and broth.',
      },
      {
        name: 'Tibetan Cuisine & Shaphaley',
        description: 'Crispy stuffed Tibetan bread paired with traditional butter tea and first-flush Darjeeling brew.',
      },
    ],
  },
  {
    id: 'gangtok',
    name: 'Gangtok',
    location: 'Sikkim',
    region: 'Eastern Himalayas',
    description:
      'Vibrant Sikkimese capital blending Buddhist monasteries, vehicle-free MG Marg promenades, and alpine excursions to Tsomgo Lake.',
    approxDistanceKm: 115,
    distanceLabel: '115 km from Siliguri (~4h)',
    baseTransportCost: 1800,
    baseAccommodationPerNight: 2500,
    popularAttractions: [
      'MG Marg Promenade',
      'Tsomgo (Changu) Lake',
      'Rumtek Monastery',
      'Tashi Viewpoint',
      'Namgyal Institute of Tibetology',
    ],
    recommendedNights: 2,
    recommendedDurationLabel: '2–3 Nights',
    interests: [
      'Nature & Mountains',
      'Cultural Experiences',
      'Spiritual & Religious',
      'Food & Local Culture',
      'Photography',
      'Adventure',
      'Family Vacation',
      'Weekend Escape',
    ],
    imageUrl: IMG.gangtok,
    nearbyIds: ['pelling', 'kalimpong', 'darjeeling'],
    hotels: buildHotelsFor('gangtok', 'Gangtok', 'MG Marg & Tibet Road', 2500, {
      'Budget Hotel': {
        name: 'MG Marg Boutique Residency',
        price: 2100,
        rating: 4.3,
        desc: 'Steps from the pedestrian promenade with cozy rooms and breakfast.',
      },
      'Mountain View Stay': {
        name: 'Sikkim Valley View Hotel',
        price: 3100,
        rating: 4.5,
        desc: 'Panoramic mountain balconies overlooking the misty Gangtok ridge.',
      },
      Resort: {
        name: 'Himalayan Orchid Resort',
        price: 4900,
        rating: 4.7,
        desc: 'Tranquil hillside resort with Sikkimese dining, garden terrace, and spa.',
      },
    }),
    restaurants: [
      {
        id: 'gangtok-rest-1',
        name: 'Taste of Tibet',
        cuisine: 'Sikkimese & Tibetan',
        location: 'MG Marg, Gangtok',
        rating: 4.6,
        estimatedPrice: 400,
        description: 'Iconic MG Marg dining room known for authentic Tibetan noodles and momos.',
        imageUrl: IMG.foodLocal,
      },
      {
        id: 'gangtok-rest-2',
        name: 'Nimtho Traditional Kitchen',
        cuisine: 'Authentic Sikkimese',
        location: 'MG Marg, Gangtok',
        rating: 4.7,
        estimatedPrice: 550,
        description: 'Warm heritage eatery serving traditional Sikkimese thalis and local delicacies.',
        imageUrl: IMG.foodDining,
      },
      {
        id: 'gangtok-rest-3',
        name: "Baker's Cafe",
        cuisine: 'Cafe & Bakery',
        location: 'MG Marg, Gangtok',
        rating: 4.5,
        estimatedPrice: 420,
        description: 'Glass-walled cafe with artisan coffee, cakes, and sweeping valley views.',
        imageUrl: IMG.foodCafe,
      },
    ],
    localFoods: [
      {
        name: 'Phagshapa',
        description: 'Signature Sikkimese slow-cooked dish with radishes, dried red chillies, and bold mountain spices.',
      },
      {
        name: 'Local Noodles (Thenthuk & Gyathuk)',
        description: 'Hand-pulled Sikkimese broth noodles ideal for crisp Himalayan evenings.',
      },
      {
        name: 'Sikkimese Cuisine & Gundruk',
        description: 'Traditional fermented leafy greens, kinema curry, and steamed sel roti.',
      },
    ],
  },
  {
    id: 'pelling',
    name: 'Pelling',
    location: 'West Sikkim',
    region: 'Eastern Himalayas',
    description:
      'Quiet high-ridge Himalayan hamlet offering the closest unobstructed views of Kanchenjunga, glass skywalks, and ancient monasteries.',
    approxDistanceKm: 135,
    distanceLabel: '135 km from Siliguri (~5h)',
    baseTransportCost: 2200,
    baseAccommodationPerNight: 2400,
    popularAttractions: [
      'Pelling Skywalk & Chenrezig Statue',
      'Pemayangtse Monastery',
      'Rabdentse Ruins',
      'Khecheopalri Sacred Lake',
      'Kanchenjunga Falls',
    ],
    recommendedNights: 2,
    recommendedDurationLabel: '2 Nights / 3 Days',
    interests: [
      'Nature & Mountains',
      'Trekking',
      'Hiking',
      'Spiritual & Religious',
      'Photography',
      'Romantic Getaway',
      'Historical Places',
    ],
    imageUrl: IMG.pelling,
    nearbyIds: ['gangtok', 'darjeeling', 'kalimpong'],
    hotels: buildHotelsFor('pelling', 'Pelling', 'Upper Pelling Ridge', 2400, {
      'Mountain View Stay': {
        name: 'Kanchenjunga Crest Lodge',
        price: 2900,
        rating: 4.6,
        desc: 'Direct snow-peak views right from your sunrise balcony in Upper Pelling.',
      },
    }),
    restaurants: [
      {
        id: 'pelling-rest-1',
        name: 'Melting Point Kitchen',
        cuisine: 'Sikkimese & Indian',
        location: 'Upper Pelling',
        rating: 4.4,
        estimatedPrice: 400,
        description: 'Comforting Himalayan bowls, hot thukpa, and local organic teas.',
        imageUrl: IMG.foodLocal,
      },
      {
        id: 'pelling-rest-2',
        name: 'Lotus Bakery & Cafe',
        cuisine: 'Bakery & Cafe',
        location: 'Upper Pelling',
        rating: 4.5,
        estimatedPrice: 350,
        description: 'Freshly baked cinnamon rolls, mountain coffee, and monastery trail views.',
        imageUrl: IMG.foodCafe,
      },
    ],
    localFoods: [
      {
        name: 'Chhurpi & Ningro Curry',
        description: 'Artisanal Himalayan cottage cheese cooked with wild fiddlehead ferns.',
      },
      {
        name: 'Kinema & Red Rice',
        description: 'Protein-rich fermented soybean curry served with fragrant Sikkimese red rice.',
      },
    ],
  },
  {
    id: 'kalimpong',
    name: 'Kalimpong',
    location: 'West Bengal',
    region: 'Eastern Himalayas',
    description:
      'Laid-back orchid and monastery town perched above the Teesta gorge, famed for Deolo Hill paragliding and colonial bungalows.',
    approxDistanceKm: 70,
    distanceLabel: '70 km from Siliguri (~2h 30m)',
    baseTransportCost: 1350,
    baseAccommodationPerNight: 2100,
    popularAttractions: [
      'Deolo Hill & Paragliding',
      'Durpin Monastery',
      'Pine View Cactus Nursery',
      'Morgan House',
      'Teesta River Rafting Point',
    ],
    recommendedNights: 2,
    recommendedDurationLabel: '2 Nights / 3 Days',
    interests: [
      'Adventure',
      'Nature & Mountains',
      'Cultural Experiences',
      'Photography',
      'Romantic Getaway',
      'Weekend Escape',
      'Hiking',
    ],
    imageUrl: IMG.kalimpong,
    nearbyIds: ['darjeeling', 'gangtok', 'dooars', 'mirik'],
    hotels: buildHotelsFor('kalimpong', 'Kalimpong', 'Deolo & Ringkingpong Road', 2100, {
      Homestay: {
        name: 'Deolo Ridge Homestay',
        price: 1950,
        rating: 4.6,
        desc: 'Orchid-garden cottage stay overlooking the Teesta valley.',
      },
    }),
    restaurants: [
      {
        id: 'kalimpong-rest-1',
        name: 'Art Cafe Kalimpong',
        cuisine: 'Cafe & Continental',
        location: 'Main Road, Kalimpong',
        rating: 4.6,
        estimatedPrice: 420,
        description: 'Bohemian hillside cafe known for wood-fired snacks, coffee, and valley views.',
        imageUrl: IMG.foodCafe,
      },
      {
        id: 'kalimpong-rest-2',
        name: 'Gompu’s Hotel & Kitchen',
        cuisine: 'Tibetan & Nepali',
        location: 'Rishi Road, Kalimpong',
        rating: 4.4,
        estimatedPrice: 360,
        description: 'Classic town institution serving authentic shaphaley, momos, and curries.',
        imageUrl: IMG.foodLocal,
      },
    ],
    localFoods: [
      {
        name: 'Kalimpong Cheese',
        description: 'Signature creamy local hillside cheese made since colonial times.',
      },
      {
        name: 'Shaphaley & Thukpa',
        description: 'Golden crisp meat-or-veg stuffed pastries paired with steaming noodle soup.',
      },
    ],
  },
  {
    id: 'dooars',
    name: 'Dooars',
    location: 'North Bengal',
    region: 'Eastern Foothills',
    description:
      'Lush Himalayan foothills of sal forests, Murti riverside retreats, and Gorumara wildlife safaris home to one-horned rhinos.',
    approxDistanceKm: 78,
    distanceLabel: '78 km from Siliguri (~2h 15m)',
    baseTransportCost: 1300,
    baseAccommodationPerNight: 2300,
    popularAttractions: [
      'Gorumara National Park Safari',
      'Samsing & Suntalekhola',
      'Murti River Bank',
      'Chapramari Watchtower',
      'Jhalong & Bindu',
    ],
    recommendedNights: 2,
    recommendedDurationLabel: '2 Nights / 3 Days',
    interests: [
      'Wildlife & Safari',
      'Nature & Mountains',
      'Camping',
      'Photography',
      'Family Vacation',
      'Weekend Escape',
      'Adventure',
    ],
    imageUrl: IMG.dooars,
    nearbyIds: ['kalimpong', 'mirik', 'darjeeling'],
    hotels: buildHotelsFor('dooars', 'Dooars', 'Lataguri & Murti Riverside', 2300, {
      Resort: {
        name: 'Murti Riverside Eco Resort',
        price: 3800,
        rating: 4.6,
        desc: 'Forest-edge cottages beside the Murti river with safari desk and bonfires.',
      },
    }),
    restaurants: [
      {
        id: 'dooars-rest-1',
        name: 'Murti Riverside Kitchen',
        cuisine: 'Bengali & Terai',
        location: 'Murti Bridge Road, Dooars',
        rating: 4.4,
        estimatedPrice: 380,
        description: 'Fresh local thalis, river fish curries, and forest-view veranda dining.',
        imageUrl: IMG.foodLocal,
      },
      {
        id: 'dooars-rest-2',
        name: 'Jungle Canopy Cafe',
        cuisine: 'Indian & Tea Lounge',
        location: 'Lataguri, Dooars',
        rating: 4.3,
        estimatedPrice: 320,
        description: 'Relaxed post-safari stop for hot Dooars tea, pakoras, and north Indian meals.',
        imageUrl: IMG.foodCafe,
      },
    ],
    localFoods: [
      {
        name: 'Bengali-Terai Thali',
        description: 'Hearty spread of fragrant rice, seasonal forest greens, dal, and spiced curries.',
      },
      {
        name: 'Dooars Estate Tea & Bamboo Shoot Curry',
        description: 'Aromatic foothill tea paired with earthy local bamboo-shoot delicacies.',
      },
    ],
  },
  {
    id: 'mirik',
    name: 'Mirik',
    location: 'West Bengal',
    region: 'Eastern Himalayas',
    description:
      'Peaceful pine-ringed lakeside retreat with Sumendu Lake boating, Bokar Monastery, orange orchards, and rolling Soureni tea estates.',
    approxDistanceKm: 52,
    distanceLabel: '52 km from Siliguri (~2h)',
    baseTransportCost: 1100,
    baseAccommodationPerNight: 1900,
    popularAttractions: [
      'Sumendu Lake & Indreni Pull',
      'Bokar Monastery',
      'Tingling Tea Viewpoint',
      'Thurbo Tea Estate',
      'Bungkulung Orange Orchards',
    ],
    recommendedNights: 1,
    recommendedDurationLabel: '1–2 Nights',
    interests: [
      'Nature & Mountains',
      'Weekend Escape',
      'Romantic Getaway',
      'Family Vacation',
      'Photography',
      'Spiritual & Religious',
    ],
    imageUrl: IMG.mirik,
    nearbyIds: ['darjeeling', 'kalimpong', 'dooars'],
    hotels: buildHotelsFor('mirik', 'Mirik', 'Sumendu Lakefront', 1900, {
      Homestay: {
        name: 'Orange Orchard Hill Homestay',
        price: 2200,
        rating: 4.6,
        desc: 'Serene eco-homestay nestled among Bungkulung streams and tea slopes.',
      },
    }),
    restaurants: [
      {
        id: 'mirik-rest-1',
        name: 'Lakeside Tibetan Kitchen',
        cuisine: 'Tibetan & Nepali',
        location: 'Krishnanagar Lake Road',
        rating: 4.4,
        estimatedPrice: 300,
        description: 'Cozy lakefront dining for momos, Wai-Wai sadeko, and hot ginger tea.',
        imageUrl: IMG.foodLocal,
      },
      {
        id: 'mirik-rest-2',
        name: 'Soureni Tea Terrace Cafe',
        cuisine: 'Tea & Snacks',
        location: 'Tingling Viewpoint',
        rating: 4.5,
        estimatedPrice: 280,
        description: 'Scenic garden-side stall serving fresh orthodox Mirik tea and warm bites.',
        imageUrl: IMG.foodCafe,
      },
    ],
    localFoods: [
      {
        name: 'Wai-Wai Sadeko & Momos',
        description: 'Zesty Himalayan noodle salad tossed with lime, chillies, and fresh herbs.',
      },
      {
        name: 'Mirik Oranges & Orthodox Tea',
        description: 'Sweet hillside mandarin oranges alongside single-estate Darjeeling-Mirik tea.',
      },
    ],
  },
  {
    id: 'shillong',
    name: 'Shillong',
    location: 'Meghalaya',
    region: 'Northeast India',
    description:
      'Scotland of the East—misty pine ridges, roaring waterfalls, Laitlum Canyons, and India’s liveliest acoustic cafe culture.',
    approxDistanceKm: 100,
    distanceLabel: '100 km from Guwahati (~3h)',
    baseTransportCost: 1900,
    baseAccommodationPerNight: 2600,
    popularAttractions: [
      'Umiam Lake',
      'Laitlum Canyons',
      'Elephant Falls',
      'Don Bosco Museum',
      'Police Bazar & Ward’s Lake',
    ],
    recommendedNights: 2,
    recommendedDurationLabel: '2–3 Nights',
    interests: [
      'Nature & Mountains',
      'Hiking',
      'Photography',
      'Cultural Experiences',
      'Food & Local Culture',
      'Adventure',
      'Weekend Escape',
    ],
    imageUrl: IMG.shillong,
    nearbyIds: ['dooars', 'gangtok'],
    hotels: buildHotelsFor('shillong', 'Shillong', 'Laitumkhrah & Umiam', 2600, {
      Resort: {
        name: 'Ri Kynjai Lakeside Resort',
        price: 5600,
        rating: 4.8,
        desc: 'Khasi-inspired luxury timber cottages overlooking tranquil Umiam Lake.',
      },
    }),
    restaurants: [
      {
        id: 'shillong-rest-1',
        name: 'Dylan’s Cafe',
        cuisine: 'Cafe & Continental',
        location: 'Risa Colony, Shillong',
        rating: 4.7,
        estimatedPrice: 500,
        description: 'Iconic Bob Dylan-themed music cafe with artisanal coffee and gourmet burgers.',
        imageUrl: IMG.foodCafe,
      },
      {
        id: 'shillong-rest-2',
        name: 'Trattoria & Khasi Kitchen',
        cuisine: 'Khasi Traditional',
        location: 'Police Bazar, Shillong',
        rating: 4.6,
        estimatedPrice: 380,
        description: 'Authentic Khasi rice bowls, jadoh, and smoky bamboo-shoot sides.',
        imageUrl: IMG.foodLocal,
      },
    ],
    localFoods: [
      {
        name: 'Jadoh',
        description: 'Fragrant Khasi spiced red rice cooked with herbs, ginger, and savory toppings.',
      },
      {
        name: 'Dohneiiong & Tungrymbai',
        description: 'Rich black-sesame Khasi delicacy paired with fermented soybean chutney.',
      },
    ],
  },
  {
    id: 'coorg',
    name: 'Coorg',
    location: 'Karnataka',
    region: 'Western Ghats',
    description:
      'Aromatic coffee plantations, misty Abbey Falls, Raja’s Seat sunsets, and tranquil Kodava estate homestays in the Western Ghats.',
    approxDistanceKm: 265,
    distanceLabel: '265 km from Bengaluru (~5h 30m)',
    baseTransportCost: 1900,
    baseAccommodationPerNight: 2800,
    popularAttractions: [
      'Abbey Falls',
      'Raja’s Seat Sunset Point',
      'Mandalpatti Jeep Ridge',
      'Dubare Elephant Camp',
      'Namdroling Golden Temple',
    ],
    recommendedNights: 2,
    recommendedDurationLabel: '2 Nights / 3 Days',
    interests: [
      'Nature & Mountains',
      'Hiking',
      'Food & Local Culture',
      'Romantic Getaway',
      'Family Vacation',
      'Weekend Escape',
      'Photography',
    ],
    imageUrl: IMG.coorg,
    nearbyIds: ['goa'],
    hotels: buildHotelsFor('coorg', 'Coorg', 'Madikeri & Coffee Estates', 2800, {
      Homestay: {
        name: 'Silverbrook Coffee Estate Stay',
        price: 2600,
        rating: 4.7,
        desc: 'Authentic Kodava plantation bungalow with guided coffee walks and home meals.',
      },
    }),
    restaurants: [
      {
        id: 'coorg-rest-1',
        name: 'Coorg Cuisine',
        cuisine: 'Authentic Kodava',
        location: 'Madikeri Town',
        rating: 4.6,
        estimatedPrice: 480,
        description: 'Renowned local dining hall for pandi curry, kadambuttu, and bamboo shoot fry.',
        imageUrl: IMG.foodLocal,
      },
      {
        id: 'coorg-rest-2',
        name: 'Ainmane Cafe & Specialty Coffee',
        cuisine: 'Coffee & Artisanal Cafe',
        location: 'Madikeri',
        rating: 4.7,
        estimatedPrice: 360,
        description: 'Single-estate Coorg pour-overs, honey-glazed cakes, and local spices.',
        imageUrl: IMG.foodCafe,
      },
    ],
    localFoods: [
      {
        name: 'Kadambuttu & Pandi Curry',
        description: 'Steamed rice dumplings served with slow-simmered dark Kodava spiced curry.',
      },
      {
        name: 'Coorg Filter Coffee & Wild Honey',
        description: 'Freshly roasted estate Arabica paired with forest honey and cardamom treats.',
      },
    ],
  },
  {
    id: 'goa',
    name: 'Goa',
    location: 'Goa',
    region: 'West Coast',
    description:
      'Golden beaches, Portuguese heritage quarters in Fontainhas, sunset cliffside shacks, and laid-back coastal road trips.',
    approxDistanceKm: 580,
    distanceLabel: '580 km from Mumbai / Bengaluru',
    baseTransportCost: 2600,
    baseAccommodationPerNight: 2700,
    popularAttractions: [
      'Palolem & Agonda Beaches',
      'Chapora Fort Sunset',
      'Fontainhas Latin Quarter',
      'Dudhsagar Waterfalls',
      'Anjuna Flea Market',
    ],
    recommendedNights: 3,
    recommendedDurationLabel: '3 Nights / 4 Days',
    interests: [
      'Beach & Relaxation',
      'Food & Local Culture',
      'Photography',
      'Historical Places',
      'Romantic Getaway',
      'Adventure',
      'Weekend Escape',
    ],
    imageUrl: IMG.goa,
    nearbyIds: ['coorg'],
    hotels: buildHotelsFor('goa', 'Goa', 'Assagao & South Goa Coast', 2700, {
      Hostel: {
        name: 'Zostel Coastal Vagator',
        price: 1100,
        rating: 4.5,
        desc: 'Social beachside hostel with pool courtyard and scooter rentals.',
      },
    }),
    restaurants: [
      {
        id: 'goa-rest-1',
        name: 'Gunpowder Assagao',
        cuisine: 'Coastal & South Indian',
        location: 'Assagao, North Goa',
        rating: 4.7,
        estimatedPrice: 700,
        description: 'Lush Portuguese-villa garden serving bold coastal curries and appams.',
        imageUrl: IMG.foodDining,
      },
      {
        id: 'goa-rest-2',
        name: 'Vinayak Family Restaurant',
        cuisine: 'Authentic Goan',
        location: 'Assagao, Goa',
        rating: 4.6,
        estimatedPrice: 450,
        description: 'Iconic Goan fish thali, kokum solkadhi, and crispy rava-fried specialties.',
        imageUrl: IMG.foodLocal,
      },
    ],
    localFoods: [
      {
        name: 'Goan Fish Curry & Xacuti',
        description: 'Tangy coconut-kokum coastal curries paired with warm Poi bread.',
      },
      {
        name: 'Bebinca & Solkadhi',
        description: 'Traditional layered Goan coconut dessert and cooling pink kokum drink.',
      },
    ],
  },
  {
    id: 'manali',
    name: 'Manali',
    location: 'Himachal Pradesh',
    region: 'Western Himalayas',
    description:
      'Alpine cedar valleys, Solang adventure slopes, riverside cafes in Old Manali, and scenic mountain passes via Atal Tunnel.',
    approxDistanceKm: 310,
    distanceLabel: '310 km from Chandigarh (~7h)',
    baseTransportCost: 2400,
    baseAccommodationPerNight: 2400,
    popularAttractions: [
      'Solang Valley & Paragliding',
      'Old Manali Riverside Cafes',
      'Hadimba Devi Temple',
      'Atal Tunnel & Sissu Waterfall',
      'Jogini Falls Trek',
    ],
    recommendedNights: 3,
    recommendedDurationLabel: '3 Nights / 4 Days',
    interests: [
      'Adventure',
      'Trekking',
      'Hiking',
      'Nature & Mountains',
      'Camping',
      'Photography',
      'Romantic Getaway',
    ],
    imageUrl: IMG.manali,
    nearbyIds: ['rishikesh'],
    hotels: buildHotelsFor('manali', 'Manali', 'Old Manali & Vashisht', 2400, {
      'Mountain View Stay': {
        name: 'Cedar Snowview Chalet',
        price: 2700,
        rating: 4.6,
        desc: 'Timber-lined mountain rooms with apple-orchard balconies and bonfire nights.',
      },
    }),
    restaurants: [
      {
        id: 'manali-rest-1',
        name: 'Cafe 1947',
        cuisine: 'Italian & Riverside Cafe',
        location: 'Old Manali',
        rating: 4.6,
        estimatedPrice: 550,
        description: 'Live acoustic evenings beside the Manalsu river with wood-fired pizzas.',
        imageUrl: IMG.foodCafe,
      },
      {
        id: 'manali-rest-2',
        name: 'Johnson’s Cafe',
        cuisine: 'Himachali & Trout Grill',
        location: 'Circuit House Road, Manali',
        rating: 4.5,
        estimatedPrice: 650,
        description: 'Orchard-set bistro famous for fresh Himalayan river trout and apple crumble.',
        imageUrl: IMG.foodDining,
      },
    ],
    localFoods: [
      {
        name: 'Himachali Siddu',
        description: 'Steamed stuffed wheat buns served warm with walnut chutney and mountain ghee.',
      },
      {
        name: 'Himalayan Trout & Dham',
        description: 'Herb-grilled river trout and festive slow-cooked Himachali lentils.',
      },
    ],
  },
  {
    id: 'rishikesh',
    name: 'Rishikesh',
    location: 'Uttarakhand',
    region: 'Himalayan Foothills',
    description:
      'Adventure and yoga capital along the emerald Ganga—white-water rafting, riverside camping, Laxman Jhula cafes, and sunset aarti.',
    approxDistanceKm: 240,
    distanceLabel: '240 km from New Delhi (~5h)',
    baseTransportCost: 1500,
    baseAccommodationPerNight: 2000,
    popularAttractions: [
      'Shivpuri White-Water Rafting',
      'Triveni Ghat Ganga Aarti',
      'Beatles Ashram',
      'Neer Garh Waterfall Hike',
      'Tapovan Riverside Cafes',
    ],
    recommendedNights: 2,
    recommendedDurationLabel: '2 Nights / 3 Days',
    interests: [
      'Adventure',
      'Camping',
      'Spiritual & Religious',
      'Hiking',
      'Weekend Escape',
      'Food & Local Culture',
    ],
    imageUrl: IMG.rishikesh,
    nearbyIds: ['manali', 'jaipur'],
    hotels: buildHotelsFor('rishikesh', 'Rishikesh', 'Tapovan & Shivpuri', 2000, {
      Hostel: {
        name: 'Ganga Breeze Backpackers',
        price: 900,
        rating: 4.5,
        desc: 'Rooftop yoga deck and social terrace steps from Tapovan cafes.',
      },
    }),
    restaurants: [
      {
        id: 'rishikesh-rest-1',
        name: 'Little Buddha Cafe',
        cuisine: 'Cafe, Tibetan & Healthy Bowls',
        location: 'Laxman Jhula, Rishikesh',
        rating: 4.5,
        estimatedPrice: 380,
        description: 'Treehouse-style river-view dining with smoothie bowls, momos, and masala chai.',
        imageUrl: IMG.foodCafe,
      },
      {
        id: 'rishikesh-rest-2',
        name: 'Chotiwala Iconic Kitchen',
        cuisine: 'North Indian & Garhwali',
        location: 'Swarg Ashram, Rishikesh',
        rating: 4.3,
        estimatedPrice: 320,
        description: 'Historic vegetarian thali spot right beside Ram Jhula.',
        imageUrl: IMG.foodLocal,
      },
    ],
    localFoods: [
      {
        name: 'Garhwali Thali & Kafuli',
        description: 'Wholesome Himalayan greens curry, mandua roti, and spiced lentil stew.',
      },
      {
        name: 'Aloo Puri & Masala Chai',
        description: 'Crisp morning street breakfast enjoyed by the river ghats.',
      },
    ],
  },
  {
    id: 'jaipur',
    name: 'Jaipur',
    location: 'Rajasthan',
    region: 'Royal Rajasthan',
    description:
      'The Pink City of hilltop Amber Fort, Hawa Mahal facades, jewel-toned bazaars, rooftop heritage dining, and desert sunsets.',
    approxDistanceKm: 280,
    distanceLabel: '280 km from New Delhi (~5h)',
    baseTransportCost: 1600,
    baseAccommodationPerNight: 2400,
    popularAttractions: [
      'Amber Fort & Maota Lake',
      'Hawa Mahal & Johari Bazaar',
      'Nahargarh Fort Sunset',
      'City Palace & Jantar Mantar',
      'Patrika Gate',
    ],
    recommendedNights: 2,
    recommendedDurationLabel: '2 Nights / 3 Days',
    interests: [
      'Historical Places',
      'Cultural Experiences',
      'Food & Local Culture',
      'Photography',
      'Family Vacation',
      'Weekend Escape',
      'Romantic Getaway',
    ],
    imageUrl: IMG.jaipur,
    nearbyIds: ['rishikesh'],
    hotels: buildHotelsFor('jaipur', 'Jaipur', 'MI Road & Bani Park', 2400, {
      'Premium Hotel': {
        name: 'Haveli Courtyard Suites',
        price: 5800,
        rating: 4.8,
        desc: 'Restored Rajputana haveli with sandstone arches, pool, and folk music nights.',
      },
    }),
    restaurants: [
      {
        id: 'jaipur-rest-1',
        name: 'Laxmi Mishtan Bhandar (LMB)',
        cuisine: 'Rajasthani Heritage',
        location: 'Johari Bazaar, Jaipur',
        rating: 4.5,
        estimatedPrice: 480,
        description: 'Legendary Pink City institution for Dal Baati Churma and royal sweets.',
        imageUrl: IMG.foodLocal,
      },
      {
        id: 'jaipur-rest-2',
        name: 'Tapri Central',
        cuisine: 'Tea House & Fusion',
        location: 'C-Scheme, Jaipur',
        rating: 4.7,
        estimatedPrice: 420,
        description: 'Breezy rooftop tea lounge beloved for masala chai, bun maska, and city views.',
        imageUrl: IMG.foodCafe,
      },
    ],
    localFoods: [
      {
        name: 'Dal Baati Churma',
        description: 'Iconic Rajasthani baked wheat dumplings dipped in ghee with spiced five-lentil dal.',
      },
      {
        name: 'Pyaaz Kachori & Ghewar',
        description: 'Flaky spiced onion kachoris and honeycomb festive sweet from old-city halwais.',
      },
    ],
  },
];

/* -------------------------------------------------------------------------- */
/* Catalog Lookup (with Dynamic Generator for Custom Manual Destinations)     */
/* -------------------------------------------------------------------------- */

export function getDestinationCatalogEntry(
  stopNameOrId: string
): UnplannedDestinationCatalogItem {
  const clean = stopNameOrId.trim();
  const lower = clean.toLowerCase();

  const exact = UNPLANNED_DESTINATIONS.find(
    (d) =>
      d.id.toLowerCase() === lower ||
      d.name.toLowerCase() === lower ||
      lower.includes(d.name.toLowerCase())
  );
  if (exact) return exact;

  const displayName = clean || 'Custom Destination';
  const slug =
    displayName
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '') || 'custom-stop';

  return {
    id: slug,
    name: displayName,
    location: 'Custom Stop',
    region: 'Explorer Route',
    description: `Curated self-guided weekend stop in ${displayName} with scenic landmarks, cozy stays, and authentic local dining.`,
    approxDistanceKm: 160,
    distanceLabel: 'Custom route distance',
    baseTransportCost: 1600,
    baseAccommodationPerNight: 2200,
    popularAttractions: [
      `${displayName} Sunrise Viewpoint`,
      `${displayName} Heritage Walk`,
      `${displayName} Local Bazaar`,
      `${displayName} Scenic Park`,
    ],
    recommendedNights: 2,
    recommendedDurationLabel: '2 Nights / 3 Days',
    interests: ['Weekend Escape', 'Nature & Mountains', 'Food & Local Culture', 'Photography'],
    imageUrl: IMG.pelling,
    nearbyIds: ['darjeeling', 'gangtok', 'kalimpong'],
    hotels: buildHotelsFor(slug, displayName, 'City Centre', 2200),
    restaurants: [
      {
        id: `${slug}-rest-1`,
        name: `${displayName} Heritage Kitchen`,
        cuisine: 'Regional & Local Specialties',
        location: `Main Market, ${displayName}`,
        rating: 4.5,
        estimatedPrice: 400,
        description: `Popular local dining room serving fresh regional thalis and specialties of ${displayName}.`,
        imageUrl: IMG.foodLocal,
      },
      {
        id: `${slug}-rest-2`,
        name: `The ${displayName} Terrace Cafe`,
        cuisine: 'Cafe, Bakery & Coffee',
        location: `Central Promenade, ${displayName}`,
        rating: 4.4,
        estimatedPrice: 350,
        description: 'Relaxed cafe with freshly brewed coffee, warm snacks, and scenic views.',
        imageUrl: IMG.foodCafe,
      },
      {
        id: `${slug}-rest-3`,
        name: `${displayName} Courtyard Bistro`,
        cuisine: 'Multi-Cuisine & Grills',
        location: `Station Road, ${displayName}`,
        rating: 4.6,
        estimatedPrice: 550,
        description: 'Cozy evening dinner spot ideal for groups and families.',
        imageUrl: IMG.foodDining,
      },
    ],
    localFoods: [
      {
        name: `${displayName} Traditional Thali`,
        description: 'Seasonal local platter featuring home-style curries, breads, and chutneys.',
      },
      {
        name: 'Artisanal Street Snacks & Tea',
        description: 'Evening market favorites paired with freshly brewed local chai.',
      },
    ],
  };
}

/* -------------------------------------------------------------------------- */
/* AI Recommendation Engine                                                   */
/* -------------------------------------------------------------------------- */

function getAverageTravelCostFactor(selectedMethods: string[]): number {
  if (selectedMethods.length === 0) return 1.0;
  const factors = selectedMethods
    .map((key) => {
      const lower = key.toLowerCase();
      const found = TRAVEL_METHODS.find(
        (m) => m.id === lower || m.title.toLowerCase() === lower
      );
      return found ? found.costFactor : 1.0;
    });
  return factors.reduce((sum, f) => sum + f, 0) / factors.length;
}

function getTierAccommodationMultiplier(tier: UnplannedBudgetTier): number {
  if (tier === 'low') return 0.72;
  if (tier === 'premium') return 1.65;
  return 1.0;
}

export function getRecommendedDestinations(
  state: UnplannedTripState
): RankedDestinationRecommendation[] {
  const travelers = Math.max(1, state.adults + state.children);
  const rooms = Math.max(1, Math.ceil(travelers / 2));
  const methodFactor = getAverageTravelCostFactor(state.travelMethods);
  const tierMultiplier = getTierAccommodationMultiplier(state.budgetTier);
  const originCoords = resolveOriginCoords(state.startingLocation, state.detectedCoords);

  const normalizedUserInterests = state.interests.map((i) => i.toLowerCase());

  const ranked = UNPLANNED_DESTINATIONS.map((dest) => {
    const destCoords = DESTINATION_COORDS[dest.id];
    const dynamicDistanceKm =
      originCoords && destCoords
        ? Math.max(25, haversineKm(originCoords.lat, originCoords.lng, destCoords.lat, destCoords.lng))
        : dest.approxDistanceKm;

    const distanceFactor = Math.max(0.7, Math.min(2.4, dynamicDistanceKm / 140));
    const estimatedTransportCost =
      Math.round((dest.baseTransportCost * distanceFactor * methodFactor * travelers) / 100) * 100;

    const nightlyRate = dest.baseAccommodationPerNight * tierMultiplier;
    const estimatedAccommodationCost =
      Math.round((nightlyRate * dest.recommendedNights * rooms) / 100) * 100;

    const estimatedFoodAndActivities =
      Math.round(((650 + 450) * (dest.recommendedNights + 1) * travelers) / 100) * 100;

    const estimatedOverallCost =
      estimatedTransportCost + estimatedAccommodationCost + estimatedFoodAndActivities;

    // 1. Interest overlap score (0–45 pts)
    const matchedInterests = dest.interests.filter((interestTitle) => {
      const lowerTitle = interestTitle.toLowerCase();
      const matchingOption = TRAVEL_INTERESTS.find(
        (opt) => opt.title.toLowerCase() === lowerTitle
      );
      return (
        normalizedUserInterests.includes(lowerTitle) ||
        (matchingOption ? normalizedUserInterests.includes(matchingOption.id) : false)
      );
    });

    const interestScore =
      normalizedUserInterests.length === 0
        ? 30
        : Math.min(45, Math.round((matchedInterests.length / Math.min(3, normalizedUserInterests.length)) * 45));

    // 2. Budget fit score (0–35 pts)
    const budget = Math.max(1000, state.overallBudget);
    const budgetRatio = estimatedOverallCost / budget;
    let budgetScore = 35;
    if (budgetRatio <= 0.85) budgetScore = 35;
    else if (budgetRatio <= 1.0) budgetScore = 32;
    else if (budgetRatio <= 1.2) budgetScore = 22;
    else if (budgetRatio <= 1.5) budgetScore = 12;
    else budgetScore = 5;

    // 3. Proximity score (0–18 pts)
    let proximityScore = 10;
    if (dynamicDistanceKm <= 150) proximityScore = 18;
    else if (dynamicDistanceKm <= 350) proximityScore = 14;
    else if (dynamicDistanceKm <= 700) proximityScore = 9;
    else proximityScore = 4;

    const matchScore = Math.min(99, Math.max(42, interestScore + budgetScore + proximityScore));

    const matchReasons: string[] = [];
    if (matchedInterests.length > 0) {
      matchReasons.push(`Matches ${matchedInterests.slice(0, 2).join(' & ')}`);
    }
    if (estimatedOverallCost <= budget) {
      matchReasons.push('Fits comfortably within your budget');
    } else if (budgetRatio <= 1.2) {
      matchReasons.push('Close to budget with smart stay options');
    }
    if (dynamicDistanceKm <= 250) {
      matchReasons.push(
        state.startingLocation
          ? `Easy ${dynamicDistanceKm} km trip from ${state.startingLocation.split(',')[0]}`
          : 'Great short-distance weekend getaway'
      );
    }
    if (matchReasons.length === 0) {
      matchReasons.push(`Top-rated ${dest.region} destination`);
    }

    const distanceLabel = state.startingLocation
      ? `~${dynamicDistanceKm} km from ${state.startingLocation.split(',')[0]}`
      : dest.distanceLabel;

    return {
      ...dest,
      approxDistanceKm: dynamicDistanceKm,
      distanceLabel,
      matchScore,
      matchReasons,
      estimatedTransportCost,
      estimatedAccommodationCost,
      estimatedOverallCost,
    };
  });

  return ranked.sort((a, b) => b.matchScore - a.matchScore);
}

/* -------------------------------------------------------------------------- */
/* Simulated AI Budget & Cost-Saving Alternatives Engine                      */
/* -------------------------------------------------------------------------- */

export function calculateUnplannedBudget(
  state: UnplannedTripState
): UnplannedBudgetBreakdown {
  const travelers = Math.max(1, state.adults + state.children);
  const rooms = Math.max(1, Math.ceil(travelers / 2));
  const stops = state.stops;
  const totalNights = stops.reduce((sum, s) => sum + Math.max(1, s.nights), 0);
  const totalDays = Math.max(1, totalNights + (stops.length > 0 ? 1 : 0));
  const methodFactor = getAverageTravelCostFactor(state.travelMethods);
  const tierMultiplier = getTierAccommodationMultiplier(state.budgetTier);

  // Transportation: base transit across stops scaled by travel method & travelers
  let transportation = 0;
  for (let i = 0; i < stops.length; i++) {
    const entry = getDestinationCatalogEntry(stops[i].destinationId || stops[i].name);
    const legMultiplier = i === 0 ? 1.0 : 0.45; // inter-stop transfers cost less than origin leg
    transportation += entry.baseTransportCost * legMultiplier * methodFactor * travelers;
  }
  transportation = Math.round(transportation / 50) * 50;

  // Hotel cost: selected hotel price * nights * rooms (0 if skipped; fallback to tier estimate if not yet picked)
  let hotel = 0;
  for (const stop of stops) {
    if (state.skippedHotels[stop.id]) continue;
    const picked = state.selectedHotels[stop.id];
    if (picked) {
      hotel += picked.pricePerNight * Math.max(1, stop.nights) * rooms;
    } else {
      const entry = getDestinationCatalogEntry(stop.destinationId || stop.name);
      hotel += entry.baseAccommodationPerNight * tierMultiplier * Math.max(1, stop.nights) * rooms;
    }
  }
  hotel = Math.round(hotel / 50) * 50;

  // Food cost: based on selected restaurants (or sensible per-person daily meal estimate)
  let food = 0;
  for (const stop of stops) {
    const pickedRestaurants = state.selectedRestaurants[stop.id] ?? [];
    const daysAtStop = Math.max(1, stop.nights);
    if (pickedRestaurants.length > 0) {
      const avgMeal =
        pickedRestaurants.reduce((s, r) => s + r.estimatedPrice, 0) /
        pickedRestaurants.length;
      food += avgMeal * 2 * daysAtStop * travelers;
    } else {
      const dailyPerPerson =
        state.budgetTier === 'low' ? 500 : state.budgetTier === 'premium' ? 1200 : 750;
      food += dailyPerPerson * daysAtStop * travelers;
    }
  }
  food = Math.round(food / 50) * 50;

  // Activities & sightseeing
  const activityPerPersonDay =
    state.budgetTier === 'low' ? 300 : state.budgetTier === 'premium' ? 900 : 500;
  const activities =
    stops.length > 0
      ? Math.round((activityPerPersonDay * totalDays * travelers) / 50) * 50
      : 0;

  // Local transport (cabs, autos, sightseeing jeeps)
  const localTransport =
    stops.length > 0
      ? Math.round((450 * totalDays * Math.max(1, Math.ceil(travelers / 3))) / 50) * 50
      : 0;

  // Emergency / miscellaneous buffer (~6%)
  const subtotal = transportation + hotel + food + activities + localTransport;
  const other = stops.length > 0 ? Math.round((subtotal * 0.06) / 50) * 50 : 0;

  const totalEstimated = subtotal + other;
  const userBudget = Math.max(0, state.overallBudget);
  const remaining = userBudget - totalEstimated;
  const isOverBudget = totalEstimated > userBudget && userBudget > 0;

  const alternatives: UnplannedBudgetBreakdown['alternatives'] = [];

  if (isOverBudget) {
    if (hotel > 0) {
      const staySavings = Math.max(500, Math.round((hotel * 0.32) / 100) * 100);
      alternatives.push({
        title: 'Switch to Budget Hotel, Hostel, or Homestay',
        description:
          'Choosing a top-rated homestay or hostel instead of mid/premium stays trims lodging costs significantly.',
        estimatedSavings: staySavings,
      });
    }

    if (totalNights >= 3) {
      const nightSavings = Math.max(
        600,
        Math.round(((hotel / Math.max(1, totalNights)) + food / Math.max(1, totalDays)) / 100) * 100
      );
      alternatives.push({
        title: 'Trim 1 Night from Your Stay',
        description:
          'Shortening one stop by a night lowers hotel, meal, and local sightseeing expenses.',
        estimatedSavings: nightSavings,
      });
    }

    if (methodFactor > 0.8) {
      const transitSavings = Math.max(500, Math.round((transportation * 0.35) / 100) * 100);
      alternatives.push({
        title: 'Use Train, Bus, or Shared Taxi',
        description:
          'Swapping flights or private cabs for overnight trains, Volvo buses, or shared hill jeeps cuts transit spend.',
        estimatedSavings: transitSavings,
      });
    }

    if (stops.length > 1) {
      const stopSavings = Math.max(800, Math.round((totalEstimated * 0.25) / 100) * 100);
      alternatives.push({
        title: 'Focus on Fewer Destinations',
        description:
          'Exploring 1 destination deeply avoids inter-city transfer costs and gives a more relaxed pace.',
        estimatedSavings: stopSavings,
      });
    }

    if (food > 0) {
      const foodSavings = Math.max(300, Math.round((food * 0.25) / 100) * 100);
      alternatives.push({
        title: 'Explore Local Eateries & Street Food',
        description:
          'Balancing fine-dining stops with iconic local kitchens, momo joints, and traditional thalis saves on meals.',
        estimatedSavings: foodSavings,
      });
    }
  }

  return {
    transportation,
    hotel,
    food,
    activities,
    localTransport,
    other,
    totalEstimated,
    userBudget,
    remaining,
    isOverBudget,
    alternatives,
  };
}

/* -------------------------------------------------------------------------- */
/* LocalStorage Persistence Helpers                                           */
/* -------------------------------------------------------------------------- */

export const UNPLANNED_SUMMARY_KEY = 'weekora_unplanned_summary';
export const ACTIVE_TRIP_MODE_KEY = 'weekora_active_trip_mode';

export function createInitialUnplannedState(): UnplannedTripState {
  return {
    overallBudget: 15000,
    currency: 'INR',
    budgetTier: 'moderate',
    groupType: 'Friends Trip',
    adults: 2,
    children: 0,
    memberNames: ['You', 'Travel Companion'],
    interests: ['Nature & Mountains', 'Food & Local Culture', 'Weekend Escape'],
    travelMethods: ['Any Available Option'],
    startingLocation: '',
    locationSource: null,
    stops: [],
    selectedHotels: {},
    selectedRestaurants: {},
    skippedHotels: {},
  };
}

export function saveUnplannedSummary(summary: UnplannedTripSummary): void {
  try {
    window.localStorage.setItem(UNPLANNED_SUMMARY_KEY, JSON.stringify(summary));
    window.localStorage.setItem(ACTIVE_TRIP_MODE_KEY, 'unplanned');
  } catch {
    // Ignore storage quota errors in restricted environments
  }
}

export function getUnplannedSummary(): UnplannedTripSummary | null {
  try {
    const raw = window.localStorage.getItem(UNPLANNED_SUMMARY_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as UnplannedTripSummary;
  } catch {
    return null;
  }
}

export function getActiveTripMode(): 'planned' | 'unplanned' {
  try {
    const raw = window.localStorage.getItem(ACTIVE_TRIP_MODE_KEY);
    return raw === 'unplanned' ? 'unplanned' : 'planned';
  } catch {
    return 'planned';
  }
}

export function setActiveTripMode(mode: 'planned' | 'unplanned'): void {
  try {
    window.localStorage.setItem(ACTIVE_TRIP_MODE_KEY, mode);
  } catch {
    // Ignore storage errors
  }
}
