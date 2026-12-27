export type BudgetCategoryKey =
  | 'transport'
  | 'accommodation'
  | 'food'
  | 'activities'
  | 'other';

export interface ItineraryActivity {
  id: string;
  time: string;
  endTime?: string;
  title: string;
  description: string;
  location?: string;
  estimatedCost: number;
  category: BudgetCategoryKey;
}

export interface ItineraryDay {
  dayNumber: number;
  date: string;
  theme: string;
  routeSummary?: string;
  activities: ItineraryActivity[];
}

export interface ItineraryCostBreakdown {
  transport: number;
  accommodation: number;
  food: number;
  activities: number;
  emergency: number;
}

export interface ItineraryRequestInput {
  destination: string;
  startingPoint?: string;
  startDate: string;
  endDate: string;
  totalBudget?: number;
  currency?: string;
  purpose?: string;
  membersCount?: number;
  pace?: 'relaxed' | 'balanced' | 'packed';
  interests?: string[];
  preferredActivities?: string[];
  notes?: string;
  savedPlaces?: Array<{ name: string; category?: string; address?: string }>;
  savedHotels?: Array<{ name: string; pricePerNight?: number }>;
}

export interface DemoPlace {
  name: string;
  address: string;
  category: string;
  description: string;
  rating: number;
  reviewsCount: number;
  distanceText: string;
  durationText: string;
  notes: string;
  imageUrl: string;
  source: 'demo';
  lat: number;
  lng: number;
}

export interface CurrentWeather {
  temp: number;
  condition: string;
  description: string;
  humidity: number;
  windSpeed: number;
  rainProbability: number;
}

export interface DemoWeatherDay {
  date: string;
  tempMin: number;
  tempMax: number;
  condition: string;
  description: string;
  icon: string;
  humidity: number;
  windSpeed: number;
  rainProbability: number;
  alert?: string;
  indoorAlternatives?: string[];
  source: 'demo';
}

export interface DemoWeatherBundle {
  current: CurrentWeather;
  forecast: DemoWeatherDay[];
  alerts: string[];
  indoorAlternatives: string[];
}

export interface DemoHotel {
  name: string;
  address: string;
  pricePerNight: number;
  currency: string;
  rating: number;
  availability: string;
  amenities: string[];
  distanceFromCenter: string;
  isIndicative: true;
  imageUrl: string;
  source: 'demo';
}

interface PresetSpot {
  name: string;
  category: string;
  rating: number;
  reviewsCount: number;
  description: string;
  notes: string;
  imageUrl: string;
}

interface PresetHotel {
  name: string;
  address: string;
  pricePerNight: number;
  rating: number;
  availability: string;
  amenities: string[];
  distanceFromCenter: string;
  imageUrl: string;
}

interface DestinationProfile {
  keywords: string[];
  lat: number;
  lng: number;
  distanceKm: number;
  driveDuration: string;
  baseTemp: number;
  climate: 'coastal' | 'hill' | 'heritage' | 'adventure';
  spots: PresetSpot[];
  hotels?: PresetHotel[];
  indoorAlternatives: string[];
  alternativeActivities: string[];
  cuisine: string;
  tip: string;
}

const UNSPLASH = {
  mountainSunrise: 'https://images.unsplash.com/photo-1544735716-392fe2489ffa?auto=format&fit=crop&w=900&q=80',
  teaGarden: 'https://images.unsplash.com/photo-1597074866923-dc0589150358?auto=format&fit=crop&w=900&q=80',
  monastery: 'https://images.unsplash.com/photo-1626621341517-bbf3d9990a23?auto=format&fit=crop&w=900&q=80',
  hillTown: 'https://images.unsplash.com/photo-1506905925346-21bda4d32df4?auto=format&fit=crop&w=900&q=80',
  forestTrail: 'https://images.unsplash.com/photo-1441974231531-c6227db76b6e?auto=format&fit=crop&w=900&q=80',
  lakeView: 'https://images.unsplash.com/photo-1501785888041-af3ef285b470?auto=format&fit=crop&w=900&q=80',
  waterfall: 'https://images.unsplash.com/photo-1432405972618-c60b0225b8f9?auto=format&fit=crop&w=900&q=80',
  beach: 'https://images.unsplash.com/photo-1512343879784-a960bf40e7f2?auto=format&fit=crop&w=900&q=80',
  fortHeritage: 'https://images.unsplash.com/photo-1599661046289-e31897846e41?auto=format&fit=crop&w=900&q=80',
  marketStreet: 'https://images.unsplash.com/photo-1524492412937-b28074a5d7da?auto=format&fit=crop&w=900&q=80',
  hotelMountain: 'https://images.unsplash.com/photo-1566073771259-6a8506099945?auto=format&fit=crop&w=900&q=80',
  hotelBoutique: 'https://images.unsplash.com/photo-1582719478250-c89cae4dc85b?auto=format&fit=crop&w=900&q=80',
  hotelCozy: 'https://images.unsplash.com/photo-1520250497591-112f2f40a3f4?auto=format&fit=crop&w=900&q=80',
  hotelResort: 'https://images.unsplash.com/photo-1571896349842-33c89424de2d?auto=format&fit=crop&w=900&q=80',
  hotelVilla: 'https://images.unsplash.com/photo-1542314831-068cd1dbfeeb?auto=format&fit=crop&w=900&q=80',
};

const DESTINATION_PROFILES: DestinationProfile[] = [
  {
    keywords: ['darjeeling', 'tiger hill', 'ghoom', 'kurseong'],
    lat: 27.041,
    lng: 88.2663,
    distanceKm: 65,
    driveDuration: '2h 45m drive',
    baseTemp: 15,
    climate: 'hill',
    spots: [
      {
        name: 'Tiger Hill',
        category: 'Viewpoint',
        rating: 4.7,
        reviewsCount: 18420,
        description: 'Famous sunrise summit offering panoramic views of Kanchenjunga and the eastern Himalayan peaks.',
        notes: 'Depart by 4:15 AM to secure a clear sunrise vantage point.',
        imageUrl: UNSPLASH.mountainSunrise,
      },
      {
        name: 'Batasia Loop',
        category: 'Scenic',
        rating: 4.6,
        reviewsCount: 14250,
        description: 'Spiral railway loop with manicured hilltop gardens and the Gorkha War Memorial overlooking the valley.',
        notes: 'Best visited right after Tiger Hill on the way back to town.',
        imageUrl: UNSPLASH.hillTown,
      },
      {
        name: 'Ghoom Monastery',
        category: 'Culture',
        rating: 4.6,
        reviewsCount: 9840,
        description: 'Historic Yiga Choeling Monastery housing a 15-foot statue of Maitreya Buddha and rare Tibetan manuscripts.',
        notes: 'Peaceful indoor sanctuary with mountain mist views.',
        imageUrl: UNSPLASH.monastery,
      },
      {
        name: 'Mall Road (Chowrasta)',
        category: 'Leisure',
        rating: 4.5,
        reviewsCount: 21300,
        description: 'Pedestrian-only Victorian promenade lined with heritage bookshops, woollen stalls, and iconic bakeries.',
        notes: 'Ideal for evening strolls, tea shopping, and sunset views.',
        imageUrl: UNSPLASH.marketStreet,
      },
      {
        name: 'Himalayan Mountaineering Institute',
        category: 'Heritage',
        rating: 4.7,
        reviewsCount: 11600,
        description: 'Premier mountaineering museum founded in honor of Tenzing Norgay, paired with Padmaja Naidu Himalayan Zoo.',
        notes: 'Great indoor-friendly stop featuring Everest expedition gear.',
        imageUrl: UNSPLASH.hillTown,
      },
      {
        name: 'Happy Valley Tea Estate',
        category: 'Nature',
        rating: 4.5,
        reviewsCount: 8920,
        description: 'One of Darjeeling’s highest heritage tea gardens offering guided factory walks and first-flush tastings.',
        notes: 'Morning tours let you watch fresh tea-leaf processing.',
        imageUrl: UNSPLASH.teaGarden,
      },
    ],
    hotels: [
      {
        name: 'Mountain View Resort',
        address: 'Gandhi Road, Near Chowrasta, Darjeeling',
        pricePerNight: 2000,
        rating: 4.2,
        availability: 'Available (4 rooms left)',
        amenities: ['Wi-Fi', 'Parking', 'Mountain View', 'Hot Water'],
        distanceFromCenter: '1.5 km from city centre',
        imageUrl: UNSPLASH.hotelMountain,
      },
      {
        name: 'Pinecrest Heritage Homestay',
        address: 'Observatory Hill Lane, Darjeeling',
        pricePerNight: 1650,
        rating: 4.3,
        availability: 'Available',
        amenities: ['Wi-Fi', 'Breakfast', 'Mountain View', 'Garden'],
        distanceFromCenter: '0.8 km from city centre',
        imageUrl: UNSPLASH.hotelCozy,
      },
      {
        name: 'Kanchenjunga Boutique Inn',
        address: 'Mall Road Extension, Darjeeling',
        pricePerNight: 3400,
        rating: 4.5,
        availability: '3 rooms left',
        amenities: ['Wi-Fi', 'Breakfast', 'Restaurant', 'Room Heater'],
        distanceFromCenter: '0.4 km from city centre',
        imageUrl: UNSPLASH.hotelBoutique,
      },
      {
        name: 'Cedar Mist Retreat & Spa',
        address: 'Lebong Cart Road, Darjeeling',
        pricePerNight: 5200,
        rating: 4.7,
        availability: '2 suites left',
        amenities: ['Wi-Fi', 'Parking', 'Breakfast', 'Mountain View', 'Restaurant', 'Spa'],
        distanceFromCenter: '2.1 km from city centre',
        imageUrl: UNSPLASH.hotelResort,
      },
      {
        name: 'Windamere Colonial Villa',
        address: 'Observatory Hill, Darjeeling',
        pricePerNight: 7800,
        rating: 4.8,
        availability: 'Limited availability',
        amenities: ['Wi-Fi', 'Parking', 'Breakfast', 'Restaurant', 'Fireplace', 'Mountain View'],
        distanceFromCenter: '0.6 km from city centre',
        imageUrl: UNSPLASH.hotelVilla,
      },
    ],
    indoorAlternatives: [
      'Himalayan Mountaineering Institute & Museum',
      'Ghoom Monastery (Yiga Choeling)',
      'Happy Valley Tea Tasting Room',
      "Glenary's Bakery & Cafe",
      'Tibetan Refugee Self Help Centre',
    ],
    alternativeActivities: [
      'Darjeeling Himalayan Railway (Toy Train) Joy Ride',
      'Padmaja Naidu Himalayan Zoological Park (Red Panda habitat)',
      'Darjeeling Ropeway (Rangeet Valley Cable Car)',
      'Peace Pagoda & Japanese Temple evening prayer',
      'Sunset coffee & pastries at Keventer’s and Glenary’s',
    ],
    cuisine: 'steaming Darjeeling momos, thukpa, alu dum, and first-flush Darjeeling tea',
    tip: 'Book Tiger Hill jeeps the evening before and carry layered woollens for the pre-dawn chill.',
  },
  {
    keywords: ['gangtok', 'sikkim', 'tsomgo', 'mg marg'],
    lat: 27.3389,
    lng: 88.6065,
    distanceKm: 115,
    driveDuration: '4h 15m drive',
    baseTemp: 17,
    climate: 'hill',
    spots: [
      {
        name: 'MG Marg Promenade',
        category: 'Leisure',
        rating: 4.7,
        reviewsCount: 24100,
        description: 'Clean, vehicle-free town square with Sikkimese cafes, handicraft stores, and vibrant evening lights.',
        notes: 'Perfect base for evening dining and local souvenir shopping.',
        imageUrl: UNSPLASH.marketStreet,
      },
      {
        name: 'Tsomgo (Changu) Lake',
        category: 'Nature',
        rating: 4.8,
        reviewsCount: 16500,
        description: 'Glacial high-altitude alpine lake at 12,310 ft surrounded by steep snow-dusted mountain slopes.',
        notes: 'Requires a day permit arranged a day prior with photo ID.',
        imageUrl: UNSPLASH.lakeView,
      },
      {
        name: 'Rumtek Monastery',
        category: 'Culture',
        rating: 4.6,
        reviewsCount: 12300,
        description: 'Grand Karma Kagyu Tibetan monastery renowned for golden stupas, prayer wheels, and valley views.',
        notes: 'Carry valid ID for entry at the monastery checkpoint.',
        imageUrl: UNSPLASH.monastery,
      },
      {
        name: 'Tashi Viewpoint',
        category: 'Viewpoint',
        rating: 4.5,
        reviewsCount: 8400,
        description: 'Clear-morning viewpoint offering sweeping vistas of Mt. Kanchenjunga and Mt. Siniolchu.',
        notes: 'Visit before 7:30 AM before valley clouds roll in.',
        imageUrl: UNSPLASH.mountainSunrise,
      },
      {
        name: 'Namgyal Institute of Tibetology',
        category: 'Heritage',
        rating: 4.6,
        reviewsCount: 6200,
        description: 'Museum and research library preserving rare thangkas, statues, and Tibetan Buddhist artifacts.',
        notes: 'Excellent indoor cultural stop during afternoon rain.',
        imageUrl: UNSPLASH.monastery,
      },
    ],
    hotels: [
      {
        name: 'MG Marg Boutique Residency',
        address: 'New Market, MG Marg, Gangtok',
        pricePerNight: 2400,
        rating: 4.3,
        availability: 'Available',
        amenities: ['Wi-Fi', 'Breakfast', 'Restaurant'],
        distanceFromCenter: '0.3 km from city centre',
        imageUrl: UNSPLASH.hotelBoutique,
      },
      {
        name: 'Sikkim Valley View Hotel',
        address: 'Tibet Road, Gangtok',
        pricePerNight: 3100,
        rating: 4.4,
        availability: '3 rooms left',
        amenities: ['Wi-Fi', 'Parking', 'Mountain View', 'Breakfast'],
        distanceFromCenter: '1.1 km from city centre',
        imageUrl: UNSPLASH.hotelMountain,
      },
      {
        name: 'Himalayan Orchid Resort',
        address: 'Upper Sichey, Gangtok',
        pricePerNight: 4900,
        rating: 4.6,
        availability: 'Available',
        amenities: ['Wi-Fi', 'Parking', 'Breakfast', 'Mountain View', 'Restaurant', 'Spa'],
        distanceFromCenter: '2.4 km from city centre',
        imageUrl: UNSPLASH.hotelResort,
      },
    ],
    indoorAlternatives: [
      'Namgyal Institute of Tibetology',
      'Directorate of Handicrafts & Handloom',
      'Flower Exhibition Centre',
      'Baker’s Cafe on MG Marg',
      'Enchey Monastery Prayer Hall',
    ],
    alternativeActivities: [
      'Gangtok Ropeway scenic cable car ride',
      'Banjhakri Falls & Energy Park visit',
      'Do Drul Chorten Stupa walk',
      'Local craft & organic tea tasting at MG Marg',
    ],
    cuisine: 'phagshapa, Sikkimese momos, gundruk soup, and butter tea',
    tip: 'Submit ID copies a day ahead if you plan to include Tsomgo Lake or Nathula Pass.',
  },
  {
    keywords: ['kalimpong', 'deolo', 'durpin'],
    lat: 27.0594,
    lng: 88.4695,
    distanceKm: 70,
    driveDuration: '2h 30m drive',
    baseTemp: 18,
    climate: 'hill',
    spots: [
      {
        name: 'Deolo Hill & Park',
        category: 'Viewpoint',
        rating: 4.6,
        reviewsCount: 11200,
        description: 'Highest point in Kalimpong with manicured flower lawns, paragliding takeoff, and 360-degree Himalayan views.',
        notes: 'Great for morning sunrise and optional tandem paragliding.',
        imageUrl: UNSPLASH.mountainSunrise,
      },
      {
        name: 'Durpin Monastery (Zang Dhok Palri)',
        category: 'Culture',
        rating: 4.6,
        reviewsCount: 7450,
        description: 'Serene hilltop monastery consecrated by the Dalai Lama overlooking the Teesta and Relli valleys.',
        notes: 'Climb to the upper terrace for sweeping ridge views.',
        imageUrl: UNSPLASH.monastery,
      },
      {
        name: 'Pine View Cactus Nursery',
        category: 'Nature',
        rating: 4.4,
        reviewsCount: 5100,
        description: 'Renowned botanical conservatory housing over 1,500 exotic cactus and succulent varieties.',
        notes: 'Covered greenhouse makes it ideal even during light drizzle.',
        imageUrl: UNSPLASH.forestTrail,
      },
      {
        name: 'Morgan House Heritage Bungalow',
        category: 'Heritage',
        rating: 4.3,
        reviewsCount: 4800,
        description: '1930s British-era colonial mansion surrounded by cedar lawns and misty mountain vistas.',
        notes: 'Stop by for afternoon tea and heritage architecture photos.',
        imageUrl: UNSPLASH.hillTown,
      },
      {
        name: 'Teesta River Viewpoint & Rafting Point',
        category: 'Adventure',
        rating: 4.5,
        reviewsCount: 6900,
        description: 'Emerald river bend at Chitrey offering scenic gorge views and grade II-III white-water rafting.',
        notes: 'Combine with the drive to or from Siliguri.',
        imageUrl: UNSPLASH.lakeView,
      },
    ],
    hotels: [
      {
        name: 'Deolo Ridge Homestay',
        address: 'Upper Deolo Road, Kalimpong',
        pricePerNight: 2100,
        rating: 4.4,
        availability: 'Available',
        amenities: ['Wi-Fi', 'Parking', 'Mountain View', 'Breakfast'],
        distanceFromCenter: '2.0 km from city centre',
        imageUrl: UNSPLASH.hotelCozy,
      },
      {
        name: 'Kalimpong Heritage Retreat',
        address: 'Ringkingpong Road, Kalimpong',
        pricePerNight: 3600,
        rating: 4.6,
        availability: '3 rooms left',
        amenities: ['Wi-Fi', 'Parking', 'Breakfast', 'Restaurant', 'Garden'],
        distanceFromCenter: '1.2 km from city centre',
        imageUrl: UNSPLASH.hotelBoutique,
      },
      {
        name: 'Silver Oaks Mountain Resort',
        address: 'Main Road, Kalimpong',
        pricePerNight: 5400,
        rating: 4.7,
        availability: 'Available',
        amenities: ['Wi-Fi', 'Parking', 'Breakfast', 'Mountain View', 'Restaurant'],
        distanceFromCenter: '0.7 km from city centre',
        imageUrl: UNSPLASH.hotelResort,
      },
    ],
    indoorAlternatives: [
      'Pine View Cactus Greenhouse',
      'Durpin Monastery Prayer Hall',
      'Lepcha Heritage Museum',
      'Art Cafe Kalimpong',
    ],
    alternativeActivities: [
      'Tandem paragliding from Deolo Hill',
      'Dr. Graham’s Homes historic campus walk',
      'Local Kalimpong cheese & lollypop shopping at Haat Bazaar',
      'Short excursion to Lava & Lolegaon canopy walk',
    ],
    cuisine: 'Kalimpong cheese platters, shaphaley, and local thukpa',
    tip: 'Kalimpong is quieter than Darjeeling—perfect for slow cafe mornings and botanical walks.',
  },
  {
    keywords: ['dooars', 'gorumara', 'lataguri', 'jaldapara', 'samsing', 'murti'],
    lat: 26.758,
    lng: 88.817,
    distanceKm: 78,
    driveDuration: '2h 15m drive',
    baseTemp: 25,
    climate: 'adventure',
    spots: [
      {
        name: 'Gorumara National Park Safari',
        category: 'Wildlife',
        rating: 4.6,
        reviewsCount: 10900,
        description: 'Lush Terai grasslands and sal forests famous for Indian one-horned rhinoceros, bison, and elephants.',
        notes: 'Morning 6:30 AM jeep safari offers the highest wildlife sighting odds.',
        imageUrl: UNSPLASH.forestTrail,
      },
      {
        name: 'Samsing & Suntalekhola',
        category: 'Nature',
        rating: 4.7,
        reviewsCount: 7800,
        description: 'Misty foothill hamlet with orange orchards, hanging footbridge, and crystal-clear mountain streams.',
        notes: 'Pair with Rocky Island for a scenic picnic afternoon.',
        imageUrl: UNSPLASH.waterfall,
      },
      {
        name: 'Murti River Bank',
        category: 'Scenic',
        rating: 4.5,
        reviewsCount: 6400,
        description: 'Pebble-strewn riverside flanked by forest canopy—serene for sunrise walks and birdwatching.',
        notes: 'Stay alert for peacocks and hornbills along the forest edge.',
        imageUrl: UNSPLASH.lakeView,
      },
      {
        name: 'Chapramari Wildlife Watchtower',
        category: 'Wildlife',
        rating: 4.5,
        reviewsCount: 4900,
        description: 'Elevated forest watchtower overlooking salt licks frequented by elephant herds and gaur.',
        notes: 'Carry binoculars and wear muted earth-toned clothing.',
        imageUrl: UNSPLASH.forestTrail,
      },
      {
        name: 'Jhalong & Bindu Dam',
        category: 'Scenic',
        rating: 4.4,
        reviewsCount: 5300,
        description: 'Picturesque border village along the Jaldhaka River with cardamom plantations and Bhutan hill views.',
        notes: 'Great half-day scenic road trip from Lataguri.',
        imageUrl: UNSPLASH.hillTown,
      },
    ],
    hotels: [
      {
        name: 'Lataguri Jungle Lodge',
        address: 'NH-31, Near Gorumara Gate, Lataguri',
        pricePerNight: 2200,
        rating: 4.3,
        availability: 'Available',
        amenities: ['Wi-Fi', 'Parking', 'Restaurant', 'Safari Desk'],
        distanceFromCenter: '1.0 km from city centre',
        imageUrl: UNSPLASH.hotelCozy,
      },
      {
        name: 'Murti Riverside Eco Resort',
        address: 'Murti Bridge Road, Dooars',
        pricePerNight: 3800,
        rating: 4.6,
        availability: '3 cottages left',
        amenities: ['Wi-Fi', 'Parking', 'Breakfast', 'Restaurant', 'Garden'],
        distanceFromCenter: '1.8 km from city centre',
        imageUrl: UNSPLASH.hotelResort,
      },
      {
        name: 'Sinclairs Forest Retreat',
        address: 'Chalsa Hilltop, Dooars',
        pricePerNight: 6200,
        rating: 4.7,
        availability: 'Available',
        amenities: ['Wi-Fi', 'Parking', 'Breakfast', 'Pool', 'Restaurant', 'Spa'],
        distanceFromCenter: '3.2 km from city centre',
        imageUrl: UNSPLASH.hotelVilla,
      },
    ],
    indoorAlternatives: [
      'Gorumara Nature Interpretation Centre',
      'Resort Tribal Folk Dance Evening',
      'Tea Estate Factory Visit near Chalsa',
      'Riverside Veranda Birdwatching Lounge',
    ],
    alternativeActivities: [
      'Evening watchtower safari at Jatraprasad',
      'Rocky Island riverside boulder walk',
      'Local Dooars tea estate tasting stop',
      'Jaldapara elephant safari extension',
    ],
    cuisine: 'Bengali-Terai thali, bamboo-shoot curry, and fresh Dooars CTC tea',
    tip: 'Carry mosquito repellent and book Gorumara safari permits at the Lataguri counter early.',
  },
  {
    keywords: ['mirik', 'sumendu', 'bokar'],
    lat: 26.8855,
    lng: 88.1846,
    distanceKm: 52,
    driveDuration: '2h 00m drive',
    baseTemp: 17,
    climate: 'hill',
    spots: [
      {
        name: 'Sumendu Lake & Indreni Pull',
        category: 'Scenic',
        rating: 4.5,
        reviewsCount: 12100,
        description: 'Tranquil pine-fringed hill lake crossed by an arched footbridge with boating and lakeside promenades.',
        notes: 'Rent a paddleboat in the morning for mirror-like reflections.',
        imageUrl: UNSPLASH.lakeView,
      },
      {
        name: 'Bokar Ngedon Chokhor Ling Monastery',
        category: 'Culture',
        rating: 4.7,
        reviewsCount: 5400,
        description: 'Vibrant Kagyu monastery perched above Mirik with intricate murals and peaceful prayer halls.',
        notes: 'Short uphill walk from the lake with commanding valley views.',
        imageUrl: UNSPLASH.monastery,
      },
      {
        name: 'Tingling Viewpoint',
        category: 'Viewpoint',
        rating: 4.6,
        reviewsCount: 4700,
        description: 'Sweeping 360-degree panorama over terraced Soureni tea gardens and misty valleys.',
        notes: 'Stop for fresh estate tea right at the viewpoint stall.',
        imageUrl: UNSPLASH.teaGarden,
      },
      {
        name: 'Thurbo Tea Estate',
        category: 'Nature',
        rating: 4.5,
        reviewsCount: 3900,
        description: 'Sprawling emerald tea slopes producing aromatic seasonal harvests along winding hill roads.',
        notes: 'Best photographed in soft afternoon sunlight.',
        imageUrl: UNSPLASH.teaGarden,
      },
      {
        name: 'Pashupati Market (Indo-Nepal Border)',
        category: 'Market',
        rating: 4.3,
        reviewsCount: 6100,
        description: 'Bustling border hill market known for woollens, jackets, and Himalayan snacks.',
        notes: 'Carry valid government ID for the short border excursion.',
        imageUrl: UNSPLASH.marketStreet,
      },
    ],
    hotels: [
      {
        name: 'Mirik Lakeview Inn',
        address: 'Krishnanagar Lake Road, Mirik',
        pricePerNight: 1900,
        rating: 4.2,
        availability: 'Available',
        amenities: ['Wi-Fi', 'Parking', 'Mountain View'],
        distanceFromCenter: '0.5 km from city centre',
        imageUrl: UNSPLASH.hotelMountain,
      },
      {
        name: 'Orange Orchard Hill Homestay',
        address: 'Bungkulung Road, Mirik',
        pricePerNight: 2700,
        rating: 4.6,
        availability: '3 rooms left',
        amenities: ['Wi-Fi', 'Parking', 'Breakfast', 'Garden', 'Mountain View'],
        distanceFromCenter: '2.2 km from city centre',
        imageUrl: UNSPLASH.hotelCozy,
      },
      {
        name: 'Pinewood Retreat Mirik',
        address: 'Helipad Ridge, Mirik',
        pricePerNight: 4100,
        rating: 4.5,
        availability: 'Available',
        amenities: ['Wi-Fi', 'Parking', 'Breakfast', 'Restaurant', 'Mountain View'],
        distanceFromCenter: '1.1 km from city centre',
        imageUrl: UNSPLASH.hotelBoutique,
      },
    ],
    indoorAlternatives: [
      'Bokar Monastery Main Prayer Hall',
      'Lakeside Tibetan Cafe & Bakery',
      'Soureni Tea Factory Tasting Room',
      'Swiss Cottage Heritage Lounge',
    ],
    alternativeActivities: [
      'Horseback ride along the Sumendu Lake trail',
      'Orange orchard farm walk in Bungkulung',
      'Sunset drive to Gopaldhara Tea Estate',
      'Simana Viewpoint stop toward Darjeeling',
    ],
    cuisine: 'steamed momos, Wai-Wai sadeko, fresh Mirik oranges, and orthodox tea',
    tip: 'Mirik is an easy, relaxed 2-day escape—pair lakeside mornings with scenic tea-estate drives.',
  },
  {
    keywords: ['shillong', 'meghalaya', 'cherrapunji', 'umiam', 'laitlum'],
    lat: 25.5788,
    lng: 91.8933,
    distanceKm: 100,
    driveDuration: '3h 00m drive',
    baseTemp: 19,
    climate: 'hill',
    spots: [
      {
        name: 'Umiam Lake (Barapani)',
        category: 'Scenic',
        rating: 4.6,
        reviewsCount: 19400,
        description: 'Expansive pine-ringed reservoir at the gateway to Shillong, offering kayaking, boating, and misty viewpoints.',
        notes: 'Stop on your drive in from Guwahati for golden-hour reflections.',
        imageUrl: UNSPLASH.lakeView,
      },
      {
        name: 'Laitlum Canyons',
        category: 'Viewpoint',
        rating: 4.8,
        reviewsCount: 11800,
        description: 'Dramatic cloud-kissed Khasi gorge ridges overlooking emerald valleys and winding village trails.',
        notes: 'Visit before noon for the clearest canyon visibility.',
        imageUrl: UNSPLASH.hillTown,
      },
      {
        name: 'Elephant Falls',
        category: 'Nature',
        rating: 4.5,
        reviewsCount: 16200,
        description: 'Three-tiered forest waterfall easily accessible via stone staircases surrounded by ferns.',
        notes: 'Wear gripped footwear as steps can be damp.',
        imageUrl: UNSPLASH.waterfall,
      },
      {
        name: 'Don Bosco Museum of Indigenous Cultures',
        category: 'Culture',
        rating: 4.7,
        reviewsCount: 8900,
        description: 'Seven-storey museum showcasing Northeast India’s tribal heritage with a panoramic skywalk roof.',
        notes: 'Ideal indoor cultural highlight during Shillong showers.',
        imageUrl: UNSPLASH.fortHeritage,
      },
      {
        name: 'Police Bazar & Ward’s Lake',
        category: 'Leisure',
        rating: 4.4,
        reviewsCount: 15700,
        description: 'Lively heart of Shillong with Khasi eateries, live acoustic cafes, and a charming horseshoe lake garden.',
        notes: 'Great for evening music, street snacks, and local crafts.',
        imageUrl: UNSPLASH.marketStreet,
      },
    ],
    hotels: [
      {
        name: 'Pine City Boutique Stay',
        address: 'Laitumkhrah Main Road, Shillong',
        pricePerNight: 2500,
        rating: 4.4,
        availability: 'Available',
        amenities: ['Wi-Fi', 'Breakfast', 'Cafe'],
        distanceFromCenter: '1.4 km from city centre',
        imageUrl: UNSPLASH.hotelBoutique,
      },
      {
        name: 'Cloud Nine Heritage Villa',
        address: 'Nongthymmai, Shillong',
        pricePerNight: 3900,
        rating: 4.6,
        availability: '3 rooms left',
        amenities: ['Wi-Fi', 'Parking', 'Breakfast', 'Mountain View', 'Garden'],
        distanceFromCenter: '2.0 km from city centre',
        imageUrl: UNSPLASH.hotelCozy,
      },
      {
        name: 'Ri Kynjai Lakeside Resort',
        address: 'Umiam Lake, Shillong',
        pricePerNight: 7400,
        rating: 4.8,
        availability: '2 cottages left',
        amenities: ['Wi-Fi', 'Parking', 'Breakfast', 'Restaurant', 'Spa', 'Mountain View'],
        distanceFromCenter: '4.5 km from city centre',
        imageUrl: UNSPLASH.hotelResort,
      },
    ],
    indoorAlternatives: [
      'Don Bosco Museum of Indigenous Cultures',
      'Ever Living Museum',
      'Dylan’s Cafe (Live Music & Coffee)',
      'Cathedral of Mary Help of Christians',
    ],
    alternativeActivities: [
      'Day excursion to Cherrapunji (Nohkalikai Falls & Mawsmai Cave)',
      'Mawphlang Sacred Grove guided forest walk',
      'Shillong Peak viewpoint',
      'Live indie rock evening in Laitumkhrah cafes',
    ],
    cuisine: 'jadoh, doh khlieh, smoked pork momos, and Khasi red tea',
    tip: 'Always carry a compact umbrella—Shillong’s passing showers clear quickly into crisp sunshine.',
  },
  {
    keywords: ['goa', 'panaji', 'baga', 'calangute', 'anjuna'],
    lat: 15.2993,
    lng: 74.124,
    distanceKm: 560,
    driveDuration: '9h 30m drive',
    baseTemp: 28,
    climate: 'coastal',
    spots: [
      { name: 'Fort Aguada & Lighthouse', category: 'Heritage', rating: 4.5, reviewsCount: 22100, description: '17th-century Portuguese sea fort overlooking the Arabian Sea.', notes: 'Visit late afternoon for sea breezes.', imageUrl: UNSPLASH.beach },
      { name: 'Chapora Fort Sunset Point', category: 'Viewpoint', rating: 4.4, reviewsCount: 17600, description: 'Iconic clifftop fort with golden-hour views over Vagator Beach.', notes: 'Arrive 45 minutes before sunset.', imageUrl: UNSPLASH.beach },
      { name: 'Fontainhas Latin Quarter', category: 'Culture', rating: 4.6, reviewsCount: 11400, description: 'Colorful Portuguese heritage lanes, bakeries, and art galleries in Panaji.', notes: 'Best explored on a morning walking tour.', imageUrl: UNSPLASH.marketStreet },
      { name: 'Anjuna Coastal Shack Strip', category: 'Market', rating: 4.3, reviewsCount: 15200, description: 'Lively beachside cafes, flea stalls, and acoustic sunset sets.', notes: 'Great for evening Goan seafood.', imageUrl: UNSPLASH.beach },
    ],
    indoorAlternatives: ['Houses of Goa Museum', 'Basilica of Bom Jesus', 'Fontainhas Art Galleries', 'Goan Spice Plantation Tasting Lounge'],
    alternativeActivities: ['Mandovi River sunset cruise', 'Divar Island ferry loop', 'Dudhsagar Spice Farm lunch', 'Kayaking in Sal backwaters'],
    cuisine: 'Goan fish curry, xacuti, and bebinca',
    tip: 'Rent scooters early in the morning and keep sun protection handy for afternoon coastal hops.',
  },
  {
    keywords: ['coorg', 'madikeri', 'kodagu'],
    lat: 12.4244,
    lng: 75.7382,
    distanceKm: 265,
    driveDuration: '5h 20m drive',
    baseTemp: 21,
    climate: 'hill',
    spots: [
      { name: 'Abbey Falls', category: 'Nature', rating: 4.5, reviewsCount: 19300, description: 'Lush waterfall surrounded by spice and coffee plantations.', notes: 'Visit early morning to avoid weekend crowds.', imageUrl: UNSPLASH.waterfall },
      { name: "Raja's Seat Viewpoint", category: 'Viewpoint', rating: 4.4, reviewsCount: 16800, description: 'Misty Western Ghats valley sunset point in central Madikeri.', notes: 'Best visited between 5:00 PM and 6:30 PM.', imageUrl: UNSPLASH.hillTown },
      { name: 'Namdroling Monastery (Golden Temple)', category: 'Culture', rating: 4.7, reviewsCount: 21500, description: 'Serene Tibetan monastery in Bylakuppe with ornate golden statues.', notes: 'Quiet cultural highlight en route from Bengaluru.', imageUrl: UNSPLASH.monastery },
      { name: 'Mandalpatti Jeep Ridge', category: 'Adventure', rating: 4.6, reviewsCount: 9400, description: '4x4 ridge trail with panoramic cloud-level views.', notes: 'Book local 4x4 jeeps at the base stand.', imageUrl: UNSPLASH.mountainSunrise },
    ],
    indoorAlternatives: ['Madikeri Fort Museum', 'Coffee Plantation Tasting Room', 'Namdroling Monastery Prayer Hall', 'Coorg Chocolate & Spice Factory'],
    alternativeActivities: ['Dubare Elephant Camp morning visit', 'Guided bean-to-cup coffee estate walk', 'Talacauvery hilltop drive', 'Kodava home-cooked dinner experience'],
    cuisine: 'Kodava pandi curry, akki roti, and estate filter coffee',
    tip: 'Start drives early to catch morning mist over the coffee estates and avoid afternoon showers.',
  },
  {
    keywords: ['jaipur', 'amber', 'pink city'],
    lat: 26.9124,
    lng: 75.7873,
    distanceKm: 280,
    driveDuration: '4h 45m drive',
    baseTemp: 29,
    climate: 'heritage',
    spots: [
      { name: 'Amber Fort & Sheesh Mahal', category: 'Heritage', rating: 4.7, reviewsCount: 41200, description: 'Hilltop Rajput fortress renowned for mirror-inlaid palaces and courtyards.', notes: 'Arrive right at opening to beat midday heat.', imageUrl: UNSPLASH.fortHeritage },
      { name: 'Hawa Mahal & Johari Bazaar', category: 'Culture', rating: 4.5, reviewsCount: 38900, description: 'Iconic honeycomb sandstone facade paired with traditional gemstone bazaars.', notes: 'Grab coffee at a rooftop cafe across the street.', imageUrl: UNSPLASH.fortHeritage },
      { name: 'Nahargarh Fort Sunset Terrace', category: 'Viewpoint', rating: 4.6, reviewsCount: 24500, description: 'Sweeping twilight panorama over the Pink City.', notes: 'Stay until dusk to see the city lights come alive.', imageUrl: UNSPLASH.fortHeritage },
      { name: 'City Palace & Jantar Mantar', category: 'Heritage', rating: 4.6, reviewsCount: 29800, description: 'Royal courtyards, textile galleries, and UNESCO astronomical instruments.', notes: 'Hire a licensed guide for Jantar Mantar.', imageUrl: UNSPLASH.fortHeritage },
    ],
    indoorAlternatives: ['Albert Hall Museum', 'City Palace Museum Galleries', 'Anokhi Museum of Hand Printing', 'Traditional Block-Printing Workshop'],
    alternativeActivities: ['Patrika Gate morning photography', 'Chokhi Dhani cultural dinner', 'Panna Meena ka Kund stepwell', 'Bapu Bazaar textile shopping'],
    cuisine: 'Dal baati churma, pyaaz kachori, and kulhad lassi',
    tip: 'Schedule outdoor forts in the morning and save bazaars and cafes for cooler evening hours.',
  },
  {
    keywords: ['manali', 'solang', 'himachal', 'shimla', 'kasol'],
    lat: 32.2396,
    lng: 77.1887,
    distanceKm: 520,
    driveDuration: '10h 15m drive',
    baseTemp: 14,
    climate: 'adventure',
    spots: [
      { name: 'Solang Valley Ridge', category: 'Adventure', rating: 4.6, reviewsCount: 28400, description: 'Alpine adventure valley with ropeway, paragliding, and snow peaks.', notes: 'Reach early for shorter ropeway queues.', imageUrl: UNSPLASH.mountainSunrise },
      { name: 'Old Manali Riverside Cafes', category: 'Food & Vibe', rating: 4.5, reviewsCount: 16200, description: 'Acoustic cafes, trout dishes, and cedar-lined walking lanes.', notes: 'Perfect for relaxed evenings by the Manalsu stream.', imageUrl: UNSPLASH.hillTown },
      { name: 'Hadimba Devi Cedar Temple', category: 'Heritage', rating: 4.6, reviewsCount: 31200, description: '16th-century wooden pagoda nestled inside ancient Dhungri deodar forest.', notes: 'Peaceful morning visit before crowds arrive.', imageUrl: UNSPLASH.forestTrail },
      { name: 'Atal Tunnel & Sissu Waterfall', category: 'Scenic', rating: 4.7, reviewsCount: 14900, description: 'High-altitude engineering marvel opening into the dramatic Lahaul valley.', notes: 'Check weather updates before crossing.', imageUrl: UNSPLASH.waterfall },
    ],
    indoorAlternatives: ['Museum of Himachal Culture & Folk Art', 'Himalayan Nyingmapa Tibetan Monastery', 'Old Manali Fireplace Cafes', 'Vashisht Hot Springs'],
    alternativeActivities: ['Jogini Waterfall forest hike', 'Naggar Castle & Roerich Art Gallery', 'Beas River rafting at Kullu', 'Mall Road woollen shopping'],
    cuisine: 'Himachali siddu, fresh river trout, and ginger-lemon-honey tea',
    tip: 'Pack layered thermal wear—mountain temperatures drop sharply after sunset.',
  },
];

function hashString(str: string): number {
  let hash = 0;
  for (let i = 0; i < str.length; i += 1) {
    hash = (hash * 31 + str.charCodeAt(i)) >>> 0;
  }
  return hash;
}

function findProfile(destination: string): DestinationProfile | null {
  const lower = destination.toLowerCase();
  return (
    DESTINATION_PROFILES.find((p) =>
      p.keywords.some((kw) => lower.includes(kw))
    ) ?? null
  );
}

export function getIndoorAlternatives(destination: string): string[] {
  const profile = findProfile(destination);
  if (profile) return profile.indoorAlternatives;
  const clean = destination.trim() || 'the city';
  return [
    `${clean} Heritage & Cultural Museum`,
    `${clean} Artisanal Tea & Coffee Lounge`,
    `${clean} Indoor Handicrafts Emporium`,
    `Local Culinary Tasting & Bakery in ${clean}`,
  ];
}

export function enumerateDates(startDate: string, endDate: string): string[] {
  const start = new Date(`${startDate}T00:00:00Z`);
  const end = new Date(`${endDate}T00:00:00Z`);
  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime()) || end < start) {
    const today = new Date();
    return [0, 1].map((offset) => {
      const d = new Date(today.getTime() + offset * 86400000);
      return d.toISOString().slice(0, 10);
    });
  }

  const dates: string[] = [];
  const maxDays = 14;
  let current = new Date(start.getTime());
  while (current <= end && dates.length < maxDays) {
    dates.push(current.toISOString().slice(0, 10));
    current = new Date(current.getTime() + 86400000);
  }
  return dates;
}

export function computeCostBreakdown(
  days: ItineraryDay[],
  totalBudget?: number
): ItineraryCostBreakdown {
  const totals: ItineraryCostBreakdown = {
    transport: 0,
    accommodation: 0,
    food: 0,
    activities: 0,
    emergency: 0,
  };

  for (const day of days) {
    for (const act of day.activities) {
      if (act.category === 'other') {
        totals.emergency += act.estimatedCost;
      } else {
        totals[act.category] += act.estimatedCost;
      }
    }
  }

  if (totals.emergency === 0) {
    const subtotal =
      totals.transport + totals.accommodation + totals.food + totals.activities;
    const buffer =
      totalBudget && totalBudget > subtotal
        ? Math.min(Math.round(totalBudget - subtotal), Math.round(subtotal * 0.1))
        : Math.round(subtotal * 0.1);
    totals.emergency = Math.max(0, buffer);
  }

  return totals;
}

function buildDarjeelingDays(
  dates: string[],
  origin: string,
  perDayBudget: number,
  primaryHotel: string
): ItineraryDay[] {
  const days: ItineraryDay[] = [];

  dates.forEach((date, idx) => {
    const dayNumber = idx + 1;
    if (dayNumber === 1) {
      days.push({
        dayNumber: 1,
        date,
        theme: 'Sunrise Peaks, Heritage Loop & Mall Road',
        routeSummary: `${origin} -> Tiger Hill -> Batasia Loop -> Ghoom Monastery -> Mall Road`,
        activities: [
          {
            id: 'd1-a1',
            time: '04:30',
            endTime: '06:30',
            title: 'Sunrise at Tiger Hill',
            description: 'Witness first light illuminating Kanchenjunga and the eastern Himalayan range from Darjeeling’s highest viewpoint.',
            location: 'Tiger Hill',
            estimatedCost: Math.round(perDayBudget * 0.16),
            category: 'transport',
          },
          {
            id: 'd1-a2',
            time: '07:00',
            endTime: '08:30',
            title: 'Batasia Loop & Gorkha War Memorial',
            description: 'Stroll the spiral toy-train garden loop with 360-degree valley views and grab hot chai at the hilltop stalls.',
            location: 'Batasia Loop',
            estimatedCost: Math.round(perDayBudget * 0.08),
            category: 'activities',
          },
          {
            id: 'd1-a3',
            time: '09:00',
            endTime: '10:30',
            title: 'Ghoom Monastery & Breakfast',
            description: 'Visit the historic Yiga Choeling Monastery housing the 15-ft Maitreya Buddha, followed by hearty momos and thukpa.',
            location: 'Ghoom Monastery',
            estimatedCost: Math.round(perDayBudget * 0.12),
            category: 'food',
          },
          {
            id: 'd1-a4',
            time: '12:30',
            endTime: '15:30',
            title: `Check-in & Rest at ${primaryHotel}`,
            description: `Check into ${primaryHotel}, unwind with mountain views, and recharge after the early sunrise excursion.`,
            location: primaryHotel,
            estimatedCost: Math.round(perDayBudget * 0.42),
            category: 'accommodation',
          },
          {
            id: 'd1-a5',
            time: '16:30',
            endTime: '20:30',
            title: 'Mall Road (Chowrasta) Walk & Dinner',
            description: 'Explore heritage bookshops, woollen markets, and enjoy dinner with live ambience at Glenary’s along Mall Road.',
            location: 'Mall Road (Chowrasta)',
            estimatedCost: Math.round(perDayBudget * 0.22),
            category: 'food',
          },
        ],
      });
    } else if (dayNumber === dates.length) {
      days.push({
        dayNumber,
        date,
        theme: 'Mountaineering Heritage, Tea Gardens & Return',
        routeSummary: `${primaryHotel} -> HMI -> Happy Valley Tea Estate -> Mall Shopping -> ${origin}`,
        activities: [
          {
            id: `d${dayNumber}-a1`,
            time: '08:30',
            endTime: '10:30',
            title: 'Himalayan Mountaineering Institute & Zoo',
            description: 'Tour the Everest mountaineering museum founded in honor of Tenzing Norgay and spot Red Pandas in the adjacent zoo.',
            location: 'Himalayan Mountaineering Institute',
            estimatedCost: Math.round(perDayBudget * 0.14),
            category: 'activities',
          },
          {
            id: `d${dayNumber}-a2`,
            time: '11:00',
            endTime: '13:00',
            title: 'Happy Valley Tea Garden Tour & Tasting',
            description: 'Walk through terraced emerald tea slopes and sample aromatic first-flush Darjeeling tea directly from the estate.',
            location: 'Happy Valley Tea Estate',
            estimatedCost: Math.round(perDayBudget * 0.16),
            category: 'activities',
          },
          {
            id: `d${dayNumber}-a3`,
            time: '13:30',
            endTime: '15:30',
            title: 'Local Lunch & Souvenir Shopping',
            description: 'Pick up loose-leaf Darjeeling tea, handmade woollens, and Tibetan crafts before a farewell Himalayan lunch.',
            location: 'Mall Road & Mahakal Market',
            estimatedCost: Math.round(perDayBudget * 0.28),
            category: 'food',
          },
          {
            id: `d${dayNumber}-a4`,
            time: '16:00',
            endTime: '19:00',
            title: `Return Journey to ${origin}`,
            description: `Depart Darjeeling via the scenic Hill Cart / Rohini road back to ${origin} with a tea stop midway.`,
            location: `Darjeeling -> ${origin}`,
            estimatedCost: Math.round(perDayBudget * 0.32),
            category: 'transport',
          },
        ],
      });
    } else {
      days.push({
        dayNumber,
        date,
        theme: 'Toy Train, Ropeway & Hidden Cafes',
        routeSummary: 'Darjeeling Station -> Rangeet Ropeway -> Peace Pagoda -> Observatory Hill',
        activities: [
          {
            id: `d${dayNumber}-a1`,
            time: '09:00',
            endTime: '11:30',
            title: 'Darjeeling Himalayan Railway Joy Ride',
            description: 'Ride the UNESCO heritage steam/diesel Toy Train from Darjeeling to Ghoom and back.',
            location: 'Darjeeling Railway Station',
            estimatedCost: Math.round(perDayBudget * 0.24),
            category: 'activities',
          },
          {
            id: `d${dayNumber}-a2`,
            time: '13:00',
            endTime: '15:30',
            title: 'Rangeet Valley Ropeway & Cafe Lunch',
            description: 'Glide above lush tea valleys on the cable car and enjoy local Tibetan lunch.',
            location: 'Singamari Ropeway',
            estimatedCost: Math.round(perDayBudget * 0.22),
            category: 'food',
          },
          {
            id: `d${dayNumber}-a3`,
            time: '16:30',
            endTime: '20:30',
            title: `Peace Pagoda Sunset & Stay at ${primaryHotel}`,
            description: 'Catch tranquil evening chants at the Japanese Peace Pagoda before returning for dinner.',
            location: primaryHotel,
            estimatedCost: Math.round(perDayBudget * 0.44),
            category: 'accommodation',
          },
        ],
      });
    }
  });

  return days;
}

export function buildDemoItinerary(input: ItineraryRequestInput): {
  days: ItineraryDay[];
  tips: string[];
  estimatedTotalCost: number;
  costBreakdown: ItineraryCostBreakdown;
  alternativeActivities: string[];
} {
  const dest = input.destination.trim();
  const origin = input.startingPoint?.trim() || 'Home City';
  const dates = enumerateDates(input.startDate, input.endDate);
  const pace = input.pace ?? 'balanced';
  const membersCount =
    typeof input.membersCount === 'number' && input.membersCount > 0
      ? Math.round(input.membersCount)
      : 4;
  const profile = findProfile(dest);
  const mergedInterests = [
    ...(input.preferredActivities ?? []),
    ...(input.interests ?? []),
  ].filter(Boolean);
  const interests = mergedInterests.length
    ? mergedInterests
    : ['sightseeing', 'local food', 'relaxation'];

  const totalBudget =
    typeof input.totalBudget === 'number' && input.totalBudget > 0
      ? input.totalBudget
      : dates.length * membersCount * 2000;

  // Target ~88% of total budget for activities + stay, leaving ~10-12% emergency buffer
  const targetSpend = Math.round(totalBudget * 0.88);
  const perDayBudget = Math.max(1500, Math.round(targetSpend / dates.length));

  const savedPlaceNames = (input.savedPlaces ?? []).map((p) => p.name);
  const primaryHotel =
    input.savedHotels?.[0]?.name ??
    profile?.hotels?.[0]?.name ??
    `${dest} Boutique Stay`;

  const isDarjeeling = dest.toLowerCase().includes('darjeeling');

  let days: ItineraryDay[];
  if (isDarjeeling) {
    days = buildDarjeelingDays(dates, origin, perDayBudget, primaryHotel);
  } else {
    const spotPool = [
      ...savedPlaceNames.map((name) => ({
        name,
        category: 'Saved Spot',
        notes: `Shortlisted by your group for ${dest}.`,
      })),
      ...(profile?.spots ?? [
        { name: `${dest} Heritage Promenade`, category: 'Culture', notes: `Explore the central landmarks and local architecture of ${dest}.` },
        { name: `${dest} Scenic Overlook`, category: 'Viewpoint', notes: `Capture golden-hour panoramic views around ${dest}.` },
        { name: `${dest} Botanical & Nature Trail`, category: 'Nature', notes: `Refreshing outdoor walk tailored to ${interests[0]}.` },
        { name: `${dest} Artisan Bazaar`, category: 'Market', notes: 'Pick up local crafts, snacks, and souvenirs.' },
        { name: `${dest} Waterfront Walk`, category: 'Leisure', notes: 'Unwind with sunset photography and evening cafes.' },
      ]),
    ];

    const cuisineText =
      profile?.cuisine ?? `signature ${dest} local specialties and cafe favorites`;

    let spotCursor = 0;
    const nextSpot = () => {
      const spot = spotPool[spotCursor % spotPool.length];
      spotCursor += 1;
      return spot;
    };

    days = dates.map((date, idx) => {
      const dayNumber = idx + 1;
      const isFirst = idx === 0;
      const isLast = idx === dates.length - 1;
      const activities: ItineraryActivity[] = [];

      if (isFirst) {
        const spot1 = nextSpot();
        activities.push(
          {
            id: `d${dayNumber}-a1`,
            time: '07:00',
            endTime: '11:30',
            title: `Depart ${origin} for ${dest}`,
            description: `Early departure from ${origin} for ${membersCount} traveler(s) with a highway breakfast stop. ${profile ? `Approx. ${profile.driveDuration} (${profile.distanceKm} km).` : 'Smooth morning travel window.'}`,
            location: `${origin} -> ${dest}`,
            estimatedCost: Math.round(perDayBudget * 0.26),
            category: 'transport',
          },
          {
            id: `d${dayNumber}-a2`,
            time: '12:30',
            endTime: '15:00',
            title: `Check-in at ${primaryHotel} & Lunch`,
            description: `Freshen up at ${primaryHotel} and sample ${cuisineText}.`,
            location: primaryHotel,
            estimatedCost: Math.round(perDayBudget * 0.42),
            category: 'accommodation',
          },
          {
            id: `d${dayNumber}-a3`,
            time: '16:00',
            endTime: '18:30',
            title: `Explore ${spot1.name}`,
            description: spot1.notes,
            location: spot1.name,
            estimatedCost: Math.round(perDayBudget * 0.14),
            category: 'activities',
          },
          {
            id: `d${dayNumber}-a4`,
            time: '19:30',
            endTime: '21:30',
            title: 'Welcome Group Dinner',
            description: `Relaxed evening meal featuring ${cuisineText} tailored for your ${input.purpose ?? 'weekend trip'}.`,
            location: `${dest} Town Center`,
            estimatedCost: Math.round(perDayBudget * 0.18),
            category: 'food',
          }
        );
      } else if (isLast) {
        const spot1 = nextSpot();
        activities.push(
          {
            id: `d${dayNumber}-a1`,
            time: '08:30',
            endTime: '10:00',
            title: 'Leisurely Breakfast & Checkout Prep',
            description: `Enjoy morning tea/coffee at ${primaryHotel} and pack up before checkout.`,
            location: primaryHotel,
            estimatedCost: Math.round(perDayBudget * 0.15),
            category: 'food',
          },
          {
            id: `d${dayNumber}-a2`,
            time: '10:30',
            endTime: '13:00',
            title: `Final Highlight: ${spot1.name}`,
            description: `${spot1.notes} Great final photo stop before heading back.`,
            location: spot1.name,
            estimatedCost: Math.round(perDayBudget * 0.22),
            category: 'activities',
          },
          {
            id: `d${dayNumber}-a3`,
            time: '13:30',
            endTime: '15:00',
            title: 'Farewell Lunch & Souvenir Pickup',
            description: 'Grab local treats and a hearty lunch before the return leg.',
            location: `${dest} Market Square`,
            estimatedCost: Math.round(perDayBudget * 0.25),
            category: 'food',
          },
          {
            id: `d${dayNumber}-a4`,
            time: '15:30',
            endTime: '19:30',
            title: `Return Journey to ${origin}`,
            description: `Head back to ${origin} with a tea break midway to arrive comfortably by evening.`,
            location: `${dest} -> ${origin}`,
            estimatedCost: Math.round(perDayBudget * 0.3),
            category: 'transport',
          }
        );
      } else {
        const spot1 = nextSpot();
        const spot2 = nextSpot();
        const spot3 = nextSpot();
        activities.push(
          {
            id: `d${dayNumber}-a1`,
            time: '08:30',
            endTime: '11:30',
            title: `Morning Visit: ${spot1.name}`,
            description: `${spot1.notes} Early timing ensures crisp light and lighter crowds.`,
            location: spot1.name,
            estimatedCost: Math.round(perDayBudget * 0.18),
            category: 'activities',
          },
          {
            id: `d${dayNumber}-a2`,
            time: '12:30',
            endTime: '14:30',
            title: `Local Culinary Stop in ${dest}`,
            description: `Try ${cuisineText} at a top-rated local eatery.`,
            location: `${dest} Old Quarter`,
            estimatedCost: Math.round(perDayBudget * 0.22),
            category: 'food',
          },
          {
            id: `d${dayNumber}-a3`,
            time: '15:00',
            endTime: '17:30',
            title: `Afternoon Discovery: ${spot2.name}`,
            description: spot2.notes,
            location: spot2.name,
            estimatedCost: Math.round(perDayBudget * 0.2),
            category: 'activities',
          }
        );

        if (pace === 'packed') {
          activities.push({
            id: `d${dayNumber}-a4`,
            time: '17:45',
            endTime: '19:15',
            title: `Golden Hour at ${spot3.name}`,
            description: spot3.notes,
            location: spot3.name,
            estimatedCost: Math.round(perDayBudget * 0.12),
            category: 'activities',
          });
        }

        activities.push({
          id: `d${dayNumber}-a5`,
          time: '20:00',
          endTime: '22:00',
          title: `Evening Stay & Dinner at ${primaryHotel}`,
          description: `Unwind after a full day exploring ${dest} with group time and dinner.`,
          location: primaryHotel,
          estimatedCost: Math.round(perDayBudget * (pace === 'packed' ? 0.28 : 0.4)),
          category: 'accommodation',
        });
      }

      const theme = isFirst
        ? `Arrival & First Impressions of ${dest}`
        : isLast
          ? `Morning Highlights & Return to ${origin}`
          : `Signature ${dest} Exploration (${interests[0] ?? 'Highlights'})`;

      const routeSummary = isFirst
        ? `${origin} -> ${dest} (${profile ? `${profile.distanceKm} km, ${profile.driveDuration}` : 'Direct weekend route'})`
        : isLast
          ? `${dest} -> Local Market -> ${origin}`
          : `${primaryHotel} -> ${activities
              .filter((a) => a.category === 'activities')
              .map((a) => a.location)
              .filter(Boolean)
              .join(' -> ')}`;

      return {
        dayNumber,
        date,
        theme,
        routeSummary,
        activities,
      };
    });
  }

  const costBreakdown = computeCostBreakdown(days, totalBudget);
  const estimatedTotalCost =
    costBreakdown.transport +
    costBreakdown.accommodation +
    costBreakdown.food +
    costBreakdown.activities +
    costBreakdown.emergency;

  const alternativeActivities = profile?.alternativeActivities ?? [
    `Guided heritage walking tour in ${dest}`,
    `Sunset photography session at ${dest} Ridge`,
    `Local craft workshop & souvenir tasting`,
    `Leisurely cafe hopping in ${dest} Old Town`,
  ];

  const tips = [
    profile?.tip ??
      `Book stays and intercity transport for ${dest} at least a week ahead for better weekend rates.`,
    `Planned for ${membersCount} traveler(s) (${input.purpose ?? 'Weekend Trip'}): keep ~10% (${input.currency ?? 'INR'} ${costBreakdown.emergency.toLocaleString()}) reserved as an emergency buffer.`,
    `Share offline maps and emergency contacts with all group members before departing ${origin}.`,
    pace === 'relaxed'
      ? 'Relaxed pace selected: plenty of unscheduled buffer time is built into each afternoon.'
      : pace === 'packed'
        ? 'Packed pace selected: start mornings on time to cover all listed viewpoints smoothly.'
        : 'Balanced pace selected: mixes top sights with unhurried meals and cafe breaks.',
  ];

  return {
    days,
    tips,
    estimatedTotalCost,
    costBreakdown,
    alternativeActivities,
  };
}

export function buildDemoPlaces(
  query: string,
  origin?: string
): {
  places: DemoPlace[];
  routeSummary?: { distanceText: string; durationText: string };
} {
  const cleanQuery = query.trim() || 'Weekend Destination';
  const profile = findProfile(cleanQuery);
  const seed = hashString(cleanQuery.toLowerCase());
  const baseLat = profile?.lat ?? 19.0 + (seed % 1000) / 100;
  const baseLng = profile?.lng ?? 73.0 + ((seed >> 4) % 800) / 100;
  const baseDistKm = profile?.distanceKm ?? 140 + (seed % 260);
  const baseHours = Math.max(2, Math.round(baseDistKm / 55));
  const baseMins = (seed % 5) * 10;
  const durationText = profile?.driveDuration ?? `${baseHours}h ${baseMins}m drive`;

  const rawSpots: PresetSpot[] = profile?.spots ?? [
    {
      name: `${cleanQuery} Heritage Fort & Quarter`,
      category: 'Heritage',
      rating: 4.6,
      reviewsCount: 6420,
      description: `Historic centerpiece and scenic walking quarter showcasing ${cleanQuery}'s local architecture.`,
      notes: 'Best explored in the morning with a local guide.',
      imageUrl: UNSPLASH.fortHeritage,
    },
    {
      name: `${cleanQuery} Sunset Viewpoint`,
      category: 'Viewpoint',
      rating: 4.5,
      reviewsCount: 5180,
      description: `Elevated vantage point offering panoramic twilight views over ${cleanQuery}.`,
      notes: 'Arrive 30 minutes before sunset for the best light.',
      imageUrl: UNSPLASH.mountainSunrise,
    },
    {
      name: `${cleanQuery} Lake & Nature Park`,
      category: 'Nature',
      rating: 4.4,
      reviewsCount: 4390,
      description: 'Tranquil waterfront promenade with shaded trails, boating, and coffee kiosks.',
      notes: 'Great for relaxed group mornings.',
      imageUrl: UNSPLASH.lakeView,
    },
    {
      name: `${cleanQuery} Central Craft Bazaar`,
      category: 'Market',
      rating: 4.3,
      reviewsCount: 7810,
      description: 'Vibrant evening market known for regional street food, textiles, and handmade souvenirs.',
      notes: 'Ideal for evening strolls and dinner.',
      imageUrl: UNSPLASH.marketStreet,
    },
    {
      name: `${cleanQuery} Botanical Gardens`,
      category: 'Leisure',
      rating: 4.5,
      reviewsCount: 3650,
      description: 'Manicured terraced gardens featuring native flora and quiet picnic lawns.',
      notes: 'Calm afternoon escape away from busy streets.',
      imageUrl: UNSPLASH.forestTrail,
    },
  ];

  const places: DemoPlace[] = rawSpots.map((spot, i) => ({
    name: spot.name,
    address: `${spot.name}, ${cleanQuery}`,
    category: spot.category,
    description: spot.description,
    rating: spot.rating,
    reviewsCount: spot.reviewsCount,
    distanceText: origin
      ? `${baseDistKm + i * 3} km from ${origin}`
      : `${(1.4 + i * 1.9).toFixed(1)} km from center`,
    durationText: origin ? durationText : `${10 + i * 6} min drive`,
    notes: spot.notes,
    imageUrl: spot.imageUrl,
    source: 'demo',
    lat: Number((baseLat + i * 0.012).toFixed(4)),
    lng: Number((baseLng + i * 0.015).toFixed(4)),
  }));

  const routeSummary = origin
    ? {
        distanceText: `${baseDistKm} km`,
        durationText,
      }
    : undefined;

  return { places, routeSummary };
}

export function buildDemoWeather(
  destination: string,
  startDate?: string,
  endDate?: string
): DemoWeatherBundle {
  const cleanDest = destination.trim() || 'Destination';
  const profile = findProfile(cleanDest);
  const seed = hashString(cleanDest.toLowerCase());
  const baseTemp = profile?.baseTemp ?? 22 + (seed % 9);

  const today = new Date().toISOString().slice(0, 10);
  const defaultEnd = new Date(Date.now() + 2 * 86400000).toISOString().slice(0, 10);
  const dates = enumerateDates(startDate || today, endDate || startDate || defaultEnd);
  const indoorAlternatives = getIndoorAlternatives(cleanDest);

  const conditionsByClimate: Record<
    string,
    Array<{
      condition: string;
      description: string;
      icon: string;
      humidity: number;
      wind: number;
      rainProbability: number;
    }>
  > = {
    coastal: [
      { condition: 'Sunny', description: 'Warm coastal sunshine with sea breeze', icon: '01d', humidity: 68, wind: 14, rainProbability: 15 },
      { condition: 'Partly Cloudy', description: 'Scattered clouds, pleasant evening', icon: '02d', humidity: 72, wind: 16, rainProbability: 30 },
      { condition: 'Rain', description: 'Passing coastal squall in the afternoon', icon: '10d', humidity: 82, wind: 20, rainProbability: 65 },
    ],
    hill: [
      { condition: 'Partly Cloudy', description: 'Misty mornings with cool valley breeze', icon: '02d', humidity: 76, wind: 9, rainProbability: 35 },
      { condition: 'Rain', description: 'Heavy afternoon mountain showers expected', icon: '10d', humidity: 86, wind: 12, rainProbability: 70 },
      { condition: 'Clear', description: 'Crisp Himalayan air and bright skies', icon: '01d', humidity: 66, wind: 8, rainProbability: 15 },
    ],
    heritage: [
      { condition: 'Clear', description: 'Dry sunny skies, mild evenings', icon: '01d', humidity: 42, wind: 10, rainProbability: 10 },
      { condition: 'Partly Cloudy', description: 'High clouds with comfortable twilight', icon: '02d', humidity: 46, wind: 12, rainProbability: 20 },
      { condition: 'Sunny', description: 'Clear skies ideal for morning fort visits', icon: '01d', humidity: 40, wind: 9, rainProbability: 10 },
    ],
    adventure: [
      { condition: 'Partly Cloudy', description: 'Crisp valley air with light clouds', icon: '02d', humidity: 62, wind: 13, rainProbability: 30 },
      { condition: 'Rain', description: 'Brief afternoon showers across forest ridges', icon: '10d', humidity: 80, wind: 15, rainProbability: 65 },
      { condition: 'Clear', description: 'Clear visibility all day for outdoor trails', icon: '01d', humidity: 55, wind: 11, rainProbability: 15 },
    ],
  };

  const pool =
    conditionsByClimate[profile?.climate ?? 'hill'] ?? conditionsByClimate.hill;

  const alerts: string[] = [];
  const forecast: DemoWeatherDay[] = dates.map((date, idx) => {
    const slot = pool[(seed + idx) % pool.length];
    const delta = ((seed + idx * 3) % 3) - 1;
    const isRainy = slot.rainProbability >= 60;
    const alert = isRainy
      ? `High rain probability (${slot.rainProbability}%) on ${date} — pack rain gear and plan indoor stops`
      : undefined;
    if (alert) alerts.push(alert);

    return {
      date,
      tempMin: Math.round(baseTemp - 4 + delta),
      tempMax: Math.round(baseTemp + 4 + delta),
      condition: slot.condition,
      description: slot.description,
      icon: slot.icon,
      humidity: slot.humidity,
      windSpeed: slot.wind,
      rainProbability: slot.rainProbability,
      alert,
      indoorAlternatives: isRainy ? indoorAlternatives : undefined,
      source: 'demo',
    };
  });

  const first = forecast[0];
  const current: CurrentWeather = {
    temp: Math.round((first.tempMin + first.tempMax) / 2),
    condition: first.condition,
    description: first.description,
    humidity: first.humidity,
    windSpeed: first.windSpeed,
    rainProbability: first.rainProbability,
  };

  return {
    current,
    forecast,
    alerts,
    indoorAlternatives,
  };
}

export interface HotelFilterOptions {
  maxPrice?: number;
  minRating?: number;
  facilities?: string[];
}

export function filterHotels<
  T extends { pricePerNight: number; rating: number; amenities: string[] }
>(hotels: T[], filters: HotelFilterOptions): T[] {
  return hotels.filter((hotel) => {
    if (
      typeof filters.maxPrice === 'number' &&
      filters.maxPrice > 0 &&
      hotel.pricePerNight > filters.maxPrice
    ) {
      return false;
    }
    if (
      typeof filters.minRating === 'number' &&
      filters.minRating > 0 &&
      hotel.rating < filters.minRating
    ) {
      return false;
    }
    if (filters.facilities && filters.facilities.length > 0) {
      const normalizedAmenities = hotel.amenities.map((a) => a.toLowerCase());
      const hasAll = filters.facilities.every((reqFacility) => {
        const needle = reqFacility.toLowerCase();
        return normalizedAmenities.some((a) => a.includes(needle));
      });
      if (!hasAll) return false;
    }
    return true;
  });
}

export function buildDemoHotels(
  destination: string,
  filters: HotelFilterOptions = {}
): DemoHotel[] {
  const cleanDest = destination.trim() || 'Weekend Getaway';
  const profile = findProfile(cleanDest);
  const seed = hashString(cleanDest.toLowerCase());
  const jitter = (seed % 4) * 200;

  const catalog: DemoHotel[] = profile?.hotels
    ? profile.hotels.map((h) => ({
        ...h,
        currency: 'INR',
        isIndicative: true as const,
        source: 'demo' as const,
      }))
    : [
        {
          name: `${cleanDest} Backpackers & Social Stay`,
          address: `Central Promenade, ${cleanDest}`,
          pricePerNight: 1600 + jitter,
          currency: 'INR',
          rating: 4.1,
          availability: 'Available (4 rooms left)',
          amenities: ['Wi-Fi', 'Cafe', '24/7 Check-in'],
          distanceFromCenter: '0.9 km from city centre',
          isIndicative: true,
          imageUrl: UNSPLASH.hotelCozy,
          source: 'demo',
        },
        {
          name: `${cleanDest} View Resort`,
          address: `Hilltop Road, ${cleanDest}`,
          pricePerNight: 2400 + jitter,
          currency: 'INR',
          rating: 4.3,
          availability: 'Available',
          amenities: ['Wi-Fi', 'Parking', 'Mountain View', 'Breakfast'],
          distanceFromCenter: '1.5 km from city centre',
          isIndicative: true,
          imageUrl: UNSPLASH.hotelMountain,
          source: 'demo',
        },
        {
          name: `The ${cleanDest} Boutique Courtyard`,
          address: `Heritage Lane, ${cleanDest}`,
          pricePerNight: 4000 + jitter,
          currency: 'INR',
          rating: 4.6,
          availability: '3 rooms left',
          amenities: ['Wi-Fi', 'Parking', 'Breakfast', 'Restaurant'],
          distanceFromCenter: '0.6 km from city centre',
          isIndicative: true,
          imageUrl: UNSPLASH.hotelBoutique,
          source: 'demo',
        },
        {
          name: `${cleanDest} Grand Retreat & Spa`,
          address: `Scenic Boulevard, ${cleanDest}`,
          pricePerNight: 6800 + jitter,
          currency: 'INR',
          rating: 4.8,
          availability: '2 suites left',
          amenities: ['Wi-Fi', 'Parking', 'Breakfast', 'Pool', 'Spa', 'Restaurant', 'Mountain View'],
          distanceFromCenter: '2.4 km from city centre',
          isIndicative: true,
          imageUrl: UNSPLASH.hotelResort,
          source: 'demo',
        },
      ];

  return filterHotels(catalog, filters);
}
