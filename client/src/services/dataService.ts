import { calculateEqualSplits } from '../lib/calculations';
import {
  BUDGET_CATEGORIES,
  type AppNotification,
  type BudgetCategory,
  type BudgetCategoryType,
  type Expense,
  type InviteStatus,
  type MemberRole,
  type NotificationType,
  type PollCategory,
  type PollStatus,
  type SavedHotel,
  type SavedPlace,
  type Trip,
  type TripItinerary,
  type TripMember,
  type TripPoll,
  type UserProfile,
} from '../types';

export interface TripBundle {
  trip: Trip;
  members: TripMember[];
  budgetCategories: BudgetCategory[];
  savedPlaces: SavedPlace[];
  savedHotels: SavedHotel[];
  itinerary: TripItinerary | null;
  polls: TripPoll[];
  expenses: Expense[];
}

export interface TripCardMetrics {
  tripId: string;
  memberCount: number;
  spentTotal: number;
}

export interface CreateTripInput {
  title: string;
  startingPoint: string;
  destination: string;
  purpose: string;
  startDate: string;
  endDate: string;
  totalBudget: number;
  currency: string;
  notes?: string;
}

/* -------------------------------------------------------------------------- */
/* Helpers                                                                    */
/* -------------------------------------------------------------------------- */

const STORAGE_KEY = 'weekora_local_db_v3';

function generateId(prefix = 'id'): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

function generateInviteCode(destination: string): string {
  const letters = destination.replace(/[^a-zA-Z]/g, '').toUpperCase().slice(0, 4).padEnd(4, 'W');
  const suffix = Math.random().toString(36).toUpperCase().slice(2, 6);
  return `${letters}${suffix}`;
}

function getRelativeWeekendDates(weeksOffset: number, nights = 1): { start: string; end: string } {
  const now = new Date();
  const day = now.getDay();
  const daysUntilSaturday = ((6 - day + 7) % 7) || 7;
  const start = new Date(now);
  start.setDate(now.getDate() + daysUntilSaturday + weeksOffset * 7);

  const end = new Date(start);
  end.setDate(start.getDate() + nights);

  const fmt = (d: Date) => d.toISOString().slice(0, 10);
  return { start: fmt(start), end: fmt(end) };
}

/* -------------------------------------------------------------------------- */
/* Local Browser Storage Database                                             */
/* -------------------------------------------------------------------------- */

interface LocalDatabase {
  profile: UserProfile;
  trips: Trip[];
  members: TripMember[];
  budgetCategories: BudgetCategory[];
  savedPlaces: SavedPlace[];
  savedHotels: SavedHotel[];
  itineraries: TripItinerary[];
  polls: TripPoll[];
  expenses: Expense[];
  notifications: AppNotification[];
}

export const DEFAULT_USER_ID = 'traveler-aarav';

function buildSeedDatabase(): LocalDatabase {
  const now = Date.now();
  const nowIso = new Date(now).toISOString();
  const earlierIso = new Date(now - 1000 * 60 * 60 * 5).toISOString();
  const lastMonthIso = new Date(now - 1000 * 60 * 60 * 24 * 18).toISOString();

  const darjeelingDates = getRelativeWeekendDates(1, 1); // 2-day weekend
  const gangtokDates = getRelativeWeekendDates(3, 2); // 3-day weekend
  const shillongDates = getRelativeWeekendDates(-3, 2); // completed trip

  const profile: UserProfile = {
    id: DEFAULT_USER_ID,
    email: 'aarav@weekora.app',
    fullName: 'Aarav Sharma',
    phone: '+91 98450 12345',
    createdAt: lastMonthIso,
  };

  const tripDarjId = 'trip-darjeeling-1';
  const tripGangtokId = 'trip-gangtok-2';
  const tripShillongId = 'trip-shillong-3';

  const trips: Trip[] = [
    {
      id: tripDarjId,
      organizerId: profile.id,
      title: 'Darjeeling Weekend Trip – 2 Days',
      startingPoint: 'Siliguri / NJP',
      destination: 'Darjeeling',
      purpose: 'Friends Trip',
      startDate: darjeelingDates.start,
      endDate: darjeelingDates.end,
      status: 'confirmed',
      totalBudget: 15000,
      currency: 'INR',
      notes: 'Early 4:00 AM cab for Tiger Hill sunrise. Pack warm layers, woollen caps, and umbrellas for afternoon mountain mist.',
      inviteCode: 'DARJ26A',
      createdAt: nowIso,
      updatedAt: nowIso,
    },
    {
      id: tripGangtokId,
      organizerId: profile.id,
      title: 'Gangtok & Changu Lake Escape',
      startingPoint: 'Siliguri / NJP',
      destination: 'Gangtok',
      purpose: 'Nature Exploration',
      startDate: gangtokDates.start,
      endDate: gangtokDates.end,
      status: 'planning',
      totalBudget: 24000,
      currency: 'INR',
      notes: 'Carry passport-size photos and valid ID proofs for Tsomgo (Changu) Lake permit.',
      inviteCode: 'GANG26B',
      createdAt: earlierIso,
      updatedAt: earlierIso,
    },
    {
      id: tripShillongId,
      organizerId: profile.id,
      title: 'Shillong Waterfall Weekend',
      startingPoint: 'Guwahati',
      destination: 'Shillong',
      purpose: 'Adventure',
      startDate: shillongDates.start,
      endDate: shillongDates.end,
      status: 'completed',
      totalBudget: 18000,
      currency: 'INR',
      notes: 'Covered Elephant Falls, Laitlum Canyons, Ward’s Lake, and Police Bazar cafes.',
      inviteCode: 'SHIL26C',
      createdAt: lastMonthIso,
      updatedAt: lastMonthIso,
    },
  ];

  const darjMembers: TripMember[] = [
    {
      id: 'mem-darj-1',
      tripId: tripDarjId,
      userId: profile.id,
      name: 'Aarav Sharma',
      email: 'aarav@weekora.app',
      role: 'organizer',
      inviteStatus: 'accepted',
      contributionMode: 'custom',
      pledgedAmount: 5000,
      paidAmount: 5000,
      paymentMethod: 'UPI',
      paymentNote: 'Group admin — paid hotel booking',
      joinedAt: nowIso,
    },
    {
      id: 'mem-darj-2',
      tripId: tripDarjId,
      name: 'Meera Nair',
      email: 'meera@weekora.app',
      role: 'member',
      inviteStatus: 'accepted',
      contributionMode: 'custom',
      pledgedAmount: 3000,
      paidAmount: 3000,
      paymentMethod: 'UPI',
      paymentNote: 'Paid in full via GPay',
      joinedAt: nowIso,
    },
    {
      id: 'mem-darj-3',
      tripId: tripDarjId,
      name: 'Rohan Verma',
      email: 'rohan@weekora.app',
      role: 'member',
      inviteStatus: 'accepted',
      contributionMode: 'custom',
      pledgedAmount: 2500,
      paidAmount: 2500,
      paymentMethod: 'Bank Transfer',
      paymentNote: 'Paid in full',
      joinedAt: nowIso,
    },
    {
      id: 'mem-darj-4',
      tripId: tripDarjId,
      name: 'Priya Menon',
      email: 'priya@weekora.app',
      role: 'member',
      inviteStatus: 'accepted',
      contributionMode: 'custom',
      pledgedAmount: 2500,
      paidAmount: 1500,
      paymentMethod: 'UPI',
      paymentNote: 'Balance ₹1,000 on Saturday',
      joinedAt: nowIso,
    },
    {
      id: 'mem-darj-5',
      tripId: tripDarjId,
      name: 'Kabir Joshi',
      email: 'kabir@weekora.app',
      role: 'member',
      inviteStatus: 'pending',
      contributionMode: 'custom',
      pledgedAmount: 2000,
      paidAmount: 0,
      joinedAt: nowIso,
    },
  ];

  const gangtokMembers: TripMember[] = [
    {
      id: 'mem-gang-1',
      tripId: tripGangtokId,
      userId: profile.id,
      name: 'Aarav Sharma',
      email: 'aarav@weekora.app',
      role: 'organizer',
      inviteStatus: 'accepted',
      contributionMode: 'equal',
      pledgedAmount: 6000,
      paidAmount: 3000,
      paymentMethod: 'UPI',
      joinedAt: earlierIso,
    },
    {
      id: 'mem-gang-2',
      tripId: tripGangtokId,
      name: 'Meera Nair',
      email: 'meera@weekora.app',
      role: 'member',
      inviteStatus: 'accepted',
      contributionMode: 'equal',
      pledgedAmount: 6000,
      paidAmount: 3000,
      paymentMethod: 'UPI',
      joinedAt: earlierIso,
    },
    {
      id: 'mem-gang-3',
      tripId: tripGangtokId,
      name: 'Rohan Verma',
      email: 'rohan@weekora.app',
      role: 'member',
      inviteStatus: 'accepted',
      contributionMode: 'equal',
      pledgedAmount: 6000,
      paidAmount: 0,
      joinedAt: earlierIso,
    },
    {
      id: 'mem-gang-4',
      tripId: tripGangtokId,
      name: 'Ananya Sen',
      email: 'ananya@weekora.app',
      role: 'member',
      inviteStatus: 'pending',
      contributionMode: 'equal',
      pledgedAmount: 6000,
      paidAmount: 0,
      joinedAt: earlierIso,
    },
  ];

  const shillongMembers: TripMember[] = [
    {
      id: 'mem-shil-1',
      tripId: tripShillongId,
      userId: profile.id,
      name: 'Aarav Sharma',
      email: 'aarav@weekora.app',
      role: 'organizer',
      inviteStatus: 'accepted',
      contributionMode: 'equal',
      pledgedAmount: 6000,
      paidAmount: 6000,
      paymentMethod: 'UPI',
      joinedAt: lastMonthIso,
    },
    {
      id: 'mem-shil-2',
      tripId: tripShillongId,
      name: 'Meera Nair',
      email: 'meera@weekora.app',
      role: 'member',
      inviteStatus: 'accepted',
      contributionMode: 'equal',
      pledgedAmount: 6000,
      paidAmount: 6000,
      paymentMethod: 'UPI',
      joinedAt: lastMonthIso,
    },
    {
      id: 'mem-shil-3',
      tripId: tripShillongId,
      name: 'Vikram Das',
      email: 'vikram@weekora.app',
      role: 'member',
      inviteStatus: 'accepted',
      contributionMode: 'equal',
      pledgedAmount: 6000,
      paidAmount: 6000,
      paymentMethod: 'Card',
      joinedAt: lastMonthIso,
    },
  ];

  const budgetCategories: BudgetCategory[] = [
    { id: 'bc-d-1', tripId: tripDarjId, category: 'transport', allocatedAmount: 3000 },
    { id: 'bc-d-2', tripId: tripDarjId, category: 'accommodation', allocatedAmount: 5000 },
    { id: 'bc-d-3', tripId: tripDarjId, category: 'food', allocatedAmount: 2500 },
    { id: 'bc-d-4', tripId: tripDarjId, category: 'activities', allocatedAmount: 2000 },
    { id: 'bc-d-5', tripId: tripDarjId, category: 'other', allocatedAmount: 2500 },

    { id: 'bc-g-1', tripId: tripGangtokId, category: 'transport', allocatedAmount: 6500 },
    { id: 'bc-g-2', tripId: tripGangtokId, category: 'accommodation', allocatedAmount: 8500 },
    { id: 'bc-g-3', tripId: tripGangtokId, category: 'food', allocatedAmount: 4000 },
    { id: 'bc-g-4', tripId: tripGangtokId, category: 'activities', allocatedAmount: 3000 },
    { id: 'bc-g-5', tripId: tripGangtokId, category: 'other', allocatedAmount: 2000 },

    { id: 'bc-s-1', tripId: tripShillongId, category: 'transport', allocatedAmount: 4500 },
    { id: 'bc-s-2', tripId: tripShillongId, category: 'accommodation', allocatedAmount: 6500 },
    { id: 'bc-s-3', tripId: tripShillongId, category: 'food', allocatedAmount: 3500 },
    { id: 'bc-s-4', tripId: tripShillongId, category: 'activities', allocatedAmount: 2000 },
    { id: 'bc-s-5', tripId: tripShillongId, category: 'other', allocatedAmount: 1500 },
  ];

  const savedPlaces: SavedPlace[] = [
    {
      id: 'sp-d-1',
      tripId: tripDarjId,
      name: 'Tiger Hill Sunrise Point',
      address: 'Tiger Hill, Ghoom, Darjeeling, West Bengal',
      category: 'Viewpoint',
      rating: 4.7,
      reviewsCount: 18420,
      description: 'Iconic panoramic sunrise view over Mount Kanchenjunga and the eastern Himalayan peaks.',
      imageUrl: 'https://images.unsplash.com/photo-1544735716-392fe2489ffa?auto=format&fit=crop&w=800&q=80',
      distanceText: '11 km from Darjeeling Mall',
      durationText: '35 mins',
      notes: 'Reach by 4:45 AM for clear sunrise views.',
      source: 'demo',
      lat: 26.995,
      lng: 88.2849,
      addedBy: profile.id,
      createdAt: nowIso,
    },
    {
      id: 'sp-d-2',
      tripId: tripDarjId,
      name: 'Batasia Loop & War Memorial',
      address: 'Hill Cart Road, Ghoom, Darjeeling',
      category: 'Heritage & Landmark',
      rating: 4.6,
      reviewsCount: 14250,
      description: 'Spiral railway loop of the Darjeeling Himalayan Railway framed by manicured gardens and Himalayan views.',
      imageUrl: 'https://images.unsplash.com/photo-1626621341517-bbf3d9990a23?auto=format&fit=crop&w=800&q=80',
      distanceText: '5 km from town centre',
      durationText: '15 mins',
      source: 'demo',
      lat: 27.0169,
      lng: 88.2485,
      addedBy: 'mem-darj-2',
      createdAt: nowIso,
    },
    {
      id: 'sp-d-3',
      tripId: tripDarjId,
      name: 'Happy Valley Tea Estate',
      address: 'Lebong Cart Road, Darjeeling',
      category: 'Tea Estate',
      rating: 4.5,
      reviewsCount: 8610,
      description: 'Historic 1854 organic tea garden offering guided factory tours and first-flush tasting.',
      imageUrl: 'https://images.unsplash.com/photo-1564890369478-c89ca6d9cde9?auto=format&fit=crop&w=800&q=80',
      distanceText: '3 km from Mall Road',
      durationText: '12 mins',
      source: 'demo',
      lat: 27.0485,
      lng: 88.2557,
      addedBy: profile.id,
      createdAt: nowIso,
    },
    {
      id: 'sp-g-1',
      tripId: tripGangtokId,
      name: 'Tsomgo (Changu) Lake',
      address: 'Jawaharlal Nehru Road, East Sikkim',
      category: 'Glacial Lake',
      rating: 4.7,
      reviewsCount: 15800,
      description: 'High-altitude emerald glacial lake surrounded by snow-dusted peaks and prayer flags.',
      imageUrl: 'https://images.unsplash.com/photo-1506905925346-21bda4d32df4?auto=format&fit=crop&w=800&q=80',
      distanceText: '38 km from Gangtok',
      durationText: '1 hr 35 mins',
      source: 'demo',
      lat: 27.3742,
      lng: 88.7634,
      addedBy: profile.id,
      createdAt: earlierIso,
    },
  ];

  const savedHotels: SavedHotel[] = [
    {
      id: 'sh-d-1',
      tripId: tripDarjId,
      name: 'Mountain View Resort',
      address: 'Gandhi Road, Near Chowrasta, Darjeeling',
      pricePerNight: 2000,
      currency: 'INR',
      rating: 4.2,
      availability: '3 Rooms Available',
      amenities: ['Wi-Fi', 'Parking', 'Mountain View', 'Breakfast'],
      distanceFromCenter: '1.5 km from city centre',
      isIndicative: true,
      imageUrl: 'https://images.unsplash.com/photo-1566073771259-6a8506099945?auto=format&fit=crop&w=800&q=80',
      source: 'demo',
      addedBy: profile.id,
      createdAt: nowIso,
    },
    {
      id: 'sh-d-2',
      tripId: tripDarjId,
      name: 'Pinecrest Heritage Retreat',
      address: 'Mall Road, Darjeeling',
      pricePerNight: 3200,
      currency: 'INR',
      rating: 4.5,
      availability: '2 Rooms Left',
      amenities: ['Wi-Fi', 'Breakfast', 'Heater', 'Restaurant'],
      distanceFromCenter: '0.6 km from city centre',
      isIndicative: true,
      imageUrl: 'https://images.unsplash.com/photo-1542314831-068cd1dbfeeb?auto=format&fit=crop&w=800&q=80',
      source: 'demo',
      addedBy: 'mem-darj-2',
      createdAt: nowIso,
    },
    {
      id: 'sh-g-1',
      tripId: tripGangtokId,
      name: 'Himalayan Ridge Boutique Stay',
      address: 'MG Marg Vicinity, Gangtok',
      pricePerNight: 2800,
      currency: 'INR',
      rating: 4.4,
      availability: 'Available',
      amenities: ['Wi-Fi', 'Parking', 'Breakfast', 'Mountain View'],
      distanceFromCenter: '0.8 km from MG Marg',
      isIndicative: true,
      imageUrl: 'https://images.unsplash.com/photo-1551882547-ff40c63fe5fa?auto=format&fit=crop&w=800&q=80',
      source: 'demo',
      addedBy: profile.id,
      createdAt: earlierIso,
    },
  ];

  const itineraries: TripItinerary[] = [
    {
      id: 'itin-darj-1',
      tripId: tripDarjId,
      status: 'confirmed',
      source: 'demo',
      preferences: {
        pace: 'balanced',
        interests: ['Nature', 'Food & Cafes', 'Photography', 'Culture & Heritage'],
        notes: 'Must cover Tiger Hill sunrise, Batasia Loop, Ghoom Monastery, Mall Road, HMI, and a tea estate.',
      },
      days: [
        {
          dayNumber: 1,
          date: darjeelingDates.start,
          theme: 'Sunrise Peaks, Heritage Rail & Mall Road',
          routeSummary: 'Siliguri / NJP → Tiger Hill → Batasia Loop → Ghoom Monastery → Mall Road',
          activities: [
            {
              id: 'act-d1-1',
              time: '04:30',
              endTime: '06:30',
              title: 'Tiger Hill Sunrise Experience',
              description: 'Watch the first golden rays illuminate Mount Kanchenjunga with hot local tea.',
              location: 'Tiger Hill, Ghoom',
              estimatedCost: 1200,
              category: 'transport',
            },
            {
              id: 'act-d1-2',
              time: '07:00',
              endTime: '08:30',
              title: 'Batasia Loop & Ghoom Monastery',
              description: 'Stroll the scenic spiral rail garden and visit the tranquil 19th-century Yiga Choeling Monastery.',
              location: 'Ghoom, Darjeeling',
              estimatedCost: 450,
              category: 'activities',
            },
            {
              id: 'act-d1-3',
              time: '12:30',
              endTime: '14:30',
              title: 'Check-in at Mountain View Resort & Momos Lunch',
              description: 'Freshen up at the resort and enjoy steamed Tibetan momos and thukpa.',
              location: 'Gandhi Road, Darjeeling',
              estimatedCost: 1100,
              category: 'food',
            },
            {
              id: 'act-d1-4',
              time: '16:30',
              endTime: '19:30',
              title: 'Evening Walk at Mall Road & Glenary’s Bakery',
              description: 'Unwind at Chowrasta promenade, browse curio shops, and enjoy hot chocolate at Glenary’s.',
              location: 'Mall Road, Chowrasta',
              estimatedCost: 1400,
              category: 'food',
            },
          ],
        },
        {
          dayNumber: 2,
          date: darjeelingDates.end,
          theme: 'Mountaineering Heritage, Tea Gardens & Return',
          routeSummary: 'Mall Road → HMI & Zoo → Happy Valley Tea Garden → Shopping → Siliguri / NJP',
          activities: [
            {
              id: 'act-d2-1',
              time: '09:00',
              endTime: '11:00',
              title: 'Himalayan Mountaineering Institute (HMI)',
              description: 'Explore Everest expedition artifacts, Tenzing Norgay memorial, and Padmaja Naidu Zoological Park.',
              location: 'Jawahar Parbat, Darjeeling',
              estimatedCost: 750,
              category: 'activities',
            },
            {
              id: 'act-d2-2',
              time: '11:30',
              endTime: '13:15',
              title: 'Happy Valley Tea Garden Walk & Tasting',
              description: 'Walk through emerald tea slopes and sample fresh aromatic Darjeeling first-flush brews.',
              location: 'Happy Valley Tea Estate',
              estimatedCost: 800,
              category: 'activities',
            },
            {
              id: 'act-d2-3',
              time: '14:00',
              endTime: '15:30',
              title: 'Souvenir Shopping & Return Journey',
              description: 'Pick up loose-leaf Darjeeling tea and woollens before heading back to Siliguri / NJP.',
              location: 'Chowrasta → Siliguri / NJP',
              estimatedCost: 1800,
              category: 'transport',
            },
          ],
        },
      ],
      tips: [
        'Book your shared cab to Tiger Hill the previous evening to secure a 4:00 AM pickup.',
        'Carry light rain gear—Darjeeling afternoons often see sudden mist or drizzle.',
        'Keep ₹1,000–₹1,500 in cash for small tea stalls and entry tickets.',
      ],
      costBreakdown: {
        transport: 3000,
        accommodation: 5000,
        food: 2500,
        activities: 2000,
        emergency: 2500,
      },
      alternativeActivities: [
        'Darjeeling Himalayan Railway (Toy Train) Joy Ride',
        'Peace Pagoda & Japanese Temple Visit',
        'Rock Garden & Ganga Maya Park Excursion',
        'Tibetan Refugee Self Help Centre',
      ],
      estimatedTotalCost: 15000,
      generatedAt: nowIso,
      confirmedAt: nowIso,
    },
  ];

  const polls: TripPoll[] = [
    {
      id: 'poll-d-1',
      tripId: tripDarjId,
      title: 'Which stay should we book in Darjeeling?',
      category: 'hotel',
      status: 'closed',
      createdBy: profile.id,
      createdAt: nowIso,
      options: [
        {
          id: 'opt-d-1a',
          label: 'Mountain View Resort (₹2,000/night)',
          description: '4.2/5 • Wi-Fi, Parking • 1.5 km from city centre',
          votes: [profile.id, 'mem-darj-2', 'mem-darj-3', 'mem-darj-4'],
        },
        {
          id: 'opt-d-1b',
          label: 'Pinecrest Heritage Retreat (₹3,200/night)',
          description: '4.5/5 • Close to Mall Road',
          votes: ['mem-darj-5'],
        },
      ],
    },
    {
      id: 'poll-d-2',
      tripId: tripDarjId,
      title: 'Sunday morning add-on before return?',
      category: 'activity',
      status: 'open',
      createdBy: 'mem-darj-2',
      createdAt: nowIso,
      options: [
        {
          id: 'opt-d-2a',
          label: 'Darjeeling Toy Train Joy Ride',
          description: '2-hour heritage steam/diesel loop via Batasia',
          votes: [profile.id, 'mem-darj-3'],
        },
        {
          id: 'opt-d-2b',
          label: 'Peace Pagoda & Japanese Temple',
          description: 'Quiet hilltop walk with Kanchenjunga backdrop',
          votes: ['mem-darj-2'],
        },
        {
          id: 'opt-d-2c',
          label: 'Extra Cafe Time at Keventer’s',
          description: 'Relaxed rooftop breakfast overlooking hills',
          votes: [],
        },
      ],
    },
  ];

  const allDarjMembers = darjMembers.map((m) => ({ id: m.id, name: m.name }));

  const expenses: Expense[] = [
    {
      id: 'exp-d-1',
      tripId: tripDarjId,
      description: 'Hotel Booking – Mountain View Resort (2 Rooms)',
      amount: 5000,
      category: 'accommodation',
      date: darjeelingDates.start,
      paidByMemberId: 'mem-darj-1',
      paidByName: 'Aarav Sharma',
      paymentMethod: 'UPI',
      paymentReference: 'UPI-DARJ5000',
      splitType: 'equal',
      splits: calculateEqualSplits(5000, allDarjMembers),
      settled: false,
      createdAt: nowIso,
    },
    {
      id: 'exp-d-2',
      tripId: tripDarjId,
      description: 'NJP to Darjeeling Shared SUV & Tiger Hill Cab',
      amount: 2800,
      category: 'transport',
      date: darjeelingDates.start,
      paidByMemberId: 'mem-darj-2',
      paidByName: 'Meera Nair',
      paymentMethod: 'UPI',
      paymentReference: 'GPAY-2800',
      splitType: 'equal',
      splits: calculateEqualSplits(2800, allDarjMembers),
      settled: false,
      createdAt: nowIso,
    },
    {
      id: 'exp-d-3',
      tripId: tripDarjId,
      description: 'Glenary’s Bakery Dinner & Hot Chocolate',
      amount: 1750,
      category: 'food',
      date: darjeelingDates.start,
      paidByMemberId: 'mem-darj-3',
      paidByName: 'Rohan Verma',
      paymentMethod: 'Card',
      splitType: 'equal',
      splits: calculateEqualSplits(1750, allDarjMembers),
      settled: true,
      createdAt: nowIso,
    },
    {
      id: 'exp-d-4',
      tripId: tripDarjId,
      description: 'HMI Museum & Happy Valley Tea Tasting Passes',
      amount: 1500,
      category: 'activities',
      date: darjeelingDates.end,
      paidByMemberId: 'mem-darj-4',
      paidByName: 'Priya Menon',
      paymentMethod: 'Cash',
      splitType: 'equal',
      splits: calculateEqualSplits(1500, allDarjMembers),
      settled: false,
      createdAt: nowIso,
    },
    {
      id: 'exp-s-1',
      tripId: tripShillongId,
      description: 'Shillong Homestay & Cab Package',
      amount: 15600,
      category: 'accommodation',
      date: shillongDates.start,
      paidByMemberId: 'mem-shil-1',
      paidByName: 'Aarav Sharma',
      paymentMethod: 'UPI',
      splitType: 'equal',
      splits: calculateEqualSplits(
        15600,
        shillongMembers.map((m) => ({ id: m.id, name: m.name }))
      ),
      settled: true,
      createdAt: lastMonthIso,
    },
  ];

  const notifications: AppNotification[] = [
    {
      id: 'notif-1',
      tripId: tripDarjId,
      userId: profile.id,
      type: 'itinerary',
      title: 'Darjeeling 2-Day Plan Confirmed',
      message: 'Your Darjeeling Weekend Trip itinerary (Tiger Hill, Batasia Loop, HMI, Tea Garden) is confirmed.',
      read: false,
      createdAt: nowIso,
    },
    {
      id: 'notif-2',
      tripId: tripDarjId,
      userId: profile.id,
      type: 'expense',
      title: 'Hotel Expense Split Ready',
      message: 'Aarav logged ₹5,000 for Mountain View Resort — split equally across 5 friends (₹1,000/person).',
      read: false,
      createdAt: nowIso,
    },
    {
      id: 'notif-3',
      tripId: tripDarjId,
      userId: profile.id,
      type: 'vote',
      title: 'Open Group Poll',
      message: 'Vote on Sunday morning add-on activity for Darjeeling Weekend Trip.',
      read: true,
      createdAt: earlierIso,
    },
  ];

  return {
    profile,
    trips,
    members: [...darjMembers, ...gangtokMembers, ...shillongMembers],
    budgetCategories,
    savedPlaces,
    savedHotels,
    itineraries,
    polls,
    expenses,
    notifications,
  };
}

function loadDb(): LocalDatabase {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as LocalDatabase;
      if (parsed && parsed.profile && Array.isArray(parsed.trips)) {
        return parsed;
      }
    }
  } catch {
    // Fall back to fresh seed on corrupted storage
  }
  const seeded = buildSeedDatabase();
  saveDb(seeded);
  return seeded;
}

function saveDb(db: LocalDatabase): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(db));
  } catch {
    // Ignore storage quota errors
  }
}

function pushNotification(
  db: LocalDatabase,
  params: {
    userId: string;
    tripId?: string;
    type: NotificationType;
    title: string;
    message: string;
  }
): void {
  db.notifications.unshift({
    id: generateId('notif'),
    tripId: params.tripId,
    userId: params.userId,
    type: params.type,
    title: params.title,
    message: params.message,
    read: false,
    createdAt: new Date().toISOString(),
  });
}

/* -------------------------------------------------------------------------- */
/* Traveler Profile API                                                       */
/* -------------------------------------------------------------------------- */

export function getCurrentUserSync(): UserProfile {
  return loadDb().profile;
}

export async function getCurrentUser(): Promise<UserProfile> {
  return loadDb().profile;
}

export async function updateProfile(
  userId: string,
  updates: Partial<Pick<UserProfile, 'fullName' | 'email' | 'phone' | 'avatarUrl'>>
): Promise<UserProfile> {
  const db = loadDb();
  db.profile = {
    ...db.profile,
    ...(updates.fullName !== undefined ? { fullName: updates.fullName.trim() } : {}),
    ...(updates.email !== undefined ? { email: updates.email.trim().toLowerCase() } : {}),
    ...(updates.phone !== undefined ? { phone: updates.phone.trim() } : {}),
    ...(updates.avatarUrl !== undefined ? { avatarUrl: updates.avatarUrl } : {}),
  };

  for (const m of db.members) {
    if (m.userId === userId || m.userId === db.profile.id) {
      if (updates.fullName !== undefined) m.name = db.profile.fullName;
      if (updates.email !== undefined) m.email = db.profile.email;
    }
  }

  saveDb(db);
  return db.profile;
}

export async function resetDemoData(): Promise<UserProfile> {
  const fresh = buildSeedDatabase();
  saveDb(fresh);
  return fresh.profile;
}

/* -------------------------------------------------------------------------- */
/* Trips API                                                                  */
/* -------------------------------------------------------------------------- */

export async function getUserTrips(_userId?: string): Promise<Trip[]> {
  const db = loadDb();
  return [...db.trips].sort((a, b) => a.startDate.localeCompare(b.startDate));
}

export async function getUserTripMetrics(
  tripIds: string[]
): Promise<Record<string, TripCardMetrics>> {
  const map: Record<string, TripCardMetrics> = {};
  for (const id of tripIds) {
    map[id] = { tripId: id, memberCount: 0, spentTotal: 0 };
  }
  if (tripIds.length === 0) return map;

  const db = loadDb();
  for (const m of db.members) {
    if (map[m.tripId]) map[m.tripId].memberCount += 1;
  }
  for (const e of db.expenses) {
    if (map[e.tripId]) map[e.tripId].spentTotal += e.amount;
  }
  return map;
}

export async function getTripBundle(tripId: string, _userId?: string): Promise<TripBundle | null> {
  const db = loadDb();
  const trip = db.trips.find((t) => t.id === tripId);
  if (!trip) return null;

  return {
    trip,
    members: db.members.filter((m) => m.tripId === tripId),
    budgetCategories: db.budgetCategories.filter((c) => c.tripId === tripId),
    savedPlaces: db.savedPlaces.filter((p) => p.tripId === tripId),
    savedHotels: db.savedHotels.filter((h) => h.tripId === tripId),
    itinerary: db.itineraries.find((i) => i.tripId === tripId) ?? null,
    polls: db.polls.filter((p) => p.tripId === tripId),
    expenses: db.expenses
      .filter((e) => e.tripId === tripId)
      .sort((a, b) => b.date.localeCompare(a.date)),
  };
}

export async function createTrip(user: UserProfile, input: CreateTripInput): Promise<Trip> {
  const nowIso = new Date().toISOString();
  const inviteCode = generateInviteCode(input.destination);
  const db = loadDb();

  const trip: Trip = {
    id: generateId('trip'),
    organizerId: user.id,
    title: input.title.trim(),
    startingPoint: input.startingPoint.trim(),
    destination: input.destination.trim(),
    purpose: input.purpose.trim() || 'Friends Trip',
    startDate: input.startDate,
    endDate: input.endDate,
    status: 'planning',
    totalBudget: input.totalBudget,
    currency: input.currency || 'INR',
    notes: input.notes?.trim() || undefined,
    inviteCode,
    createdAt: nowIso,
    updatedAt: nowIso,
  };

  db.trips.push(trip);

  db.members.push({
    id: generateId('mem'),
    tripId: trip.id,
    userId: user.id,
    name: user.fullName,
    email: user.email,
    avatarUrl: user.avatarUrl,
    role: 'organizer',
    inviteStatus: 'accepted',
    contributionMode: 'equal',
    pledgedAmount: trip.totalBudget,
    paidAmount: 0,
    joinedAt: nowIso,
  });

  for (const category of BUDGET_CATEGORIES) {
    db.budgetCategories.push({
      id: generateId('bc'),
      tripId: trip.id,
      category,
      allocatedAmount: 0,
    });
  }

  pushNotification(db, {
    userId: user.id,
    tripId: trip.id,
    type: 'trip',
    title: 'Trip Created',
    message: `"${trip.title}" to ${trip.destination} is ready! Share code ${trip.inviteCode} to invite friends.`,
  });

  saveDb(db);
  return trip;
}

export async function updateTrip(
  tripId: string,
  updates: Partial<
    Pick<
      Trip,
      | 'title'
      | 'startingPoint'
      | 'destination'
      | 'purpose'
      | 'startDate'
      | 'endDate'
      | 'status'
      | 'totalBudget'
      | 'currency'
      | 'notes'
    >
  >
): Promise<Trip> {
  const db = loadDb();
  const idx = db.trips.findIndex((t) => t.id === tripId);
  if (idx === -1) throw new Error('Trip not found.');

  db.trips[idx] = {
    ...db.trips[idx],
    ...updates,
    updatedAt: new Date().toISOString(),
  };
  saveDb(db);
  return db.trips[idx];
}

export async function deleteTrip(tripId: string): Promise<void> {
  const db = loadDb();
  db.trips = db.trips.filter((t) => t.id !== tripId);
  db.members = db.members.filter((m) => m.tripId !== tripId);
  db.budgetCategories = db.budgetCategories.filter((b) => b.tripId !== tripId);
  db.savedPlaces = db.savedPlaces.filter((p) => p.tripId !== tripId);
  db.savedHotels = db.savedHotels.filter((h) => h.tripId !== tripId);
  db.itineraries = db.itineraries.filter((i) => i.tripId !== tripId);
  db.polls = db.polls.filter((p) => p.tripId !== tripId);
  db.expenses = db.expenses.filter((e) => e.tripId !== tripId);
  db.notifications = db.notifications.filter((n) => n.tripId !== tripId);
  saveDb(db);
}

export async function joinTripByInviteCode(
  user: UserProfile,
  inviteCode: string
): Promise<Trip> {
  const code = inviteCode.trim().toUpperCase();
  if (!code) throw new Error('Please enter an invite code.');

  const db = loadDb();
  const trip = db.trips.find((t) => t.inviteCode.toUpperCase() === code);
  if (!trip) {
    throw new Error(`No trip found with invite code "${code}". Try DARJ26A or GANG26B.`);
  }

  const existingMember = db.members.find(
    (m) =>
      m.tripId === trip.id &&
      (m.userId === user.id || m.email.toLowerCase() === user.email.toLowerCase())
  );

  if (existingMember) {
    existingMember.userId = user.id;
    existingMember.inviteStatus = 'accepted';
  } else {
    const currentCount = db.members.filter((m) => m.tripId === trip.id).length + 1;
    db.members.push({
      id: generateId('mem'),
      tripId: trip.id,
      userId: user.id,
      name: user.fullName,
      email: user.email,
      avatarUrl: user.avatarUrl,
      role: 'member',
      inviteStatus: 'accepted',
      contributionMode: 'equal',
      pledgedAmount: Math.round(trip.totalBudget / currentCount),
      paidAmount: 0,
      joinedAt: new Date().toISOString(),
    });
  }

  pushNotification(db, {
    userId: user.id,
    tripId: trip.id,
    type: 'invite',
    title: 'Joined Trip',
    message: `You joined "${trip.title}" (${trip.destination}) via invite code ${code}.`,
  });

  saveDb(db);
  return trip;
}

/* -------------------------------------------------------------------------- */
/* Budget & Contributions API                                                 */
/* -------------------------------------------------------------------------- */

export async function saveBudgetCategories(
  tripId: string,
  categories: { category: BudgetCategoryType; allocatedAmount: number }[],
  actorUserId?: string
): Promise<BudgetCategory[]> {
  const db = loadDb();
  const updated: BudgetCategory[] = [];

  for (const item of categories) {
    const existing = db.budgetCategories.find(
      (b) => b.tripId === tripId && b.category === item.category
    );
    if (existing) {
      existing.allocatedAmount = Math.max(0, item.allocatedAmount);
      updated.push(existing);
    } else {
      const created: BudgetCategory = {
        id: generateId('bc'),
        tripId,
        category: item.category,
        allocatedAmount: Math.max(0, item.allocatedAmount),
      };
      db.budgetCategories.push(created);
      updated.push(created);
    }
  }

  if (actorUserId) {
    pushNotification(db, {
      userId: actorUserId,
      tripId,
      type: 'budget',
      title: 'Budget Allocations Saved',
      message: 'Updated category budget breakdown for this trip.',
    });
  }

  saveDb(db);
  return updated;
}

export async function updateMemberContribution(
  tripId: string,
  memberId: string,
  updates: Partial<
    Pick<
      TripMember,
      'contributionMode' | 'pledgedAmount' | 'paidAmount' | 'paymentMethod' | 'paymentNote'
    >
  >,
  actorUserId?: string
): Promise<TripMember> {
  const db = loadDb();
  const member = db.members.find((m) => m.id === memberId && m.tripId === tripId);
  if (!member) throw new Error('Trip member not found.');

  Object.assign(member, updates);

  if (actorUserId) {
    pushNotification(db, {
      userId: actorUserId,
      tripId,
      type: 'budget',
      title: 'Contribution Recorded',
      message: `Updated contribution for ${member.name} (Paid: ${member.paidAmount}).`,
    });
  }

  saveDb(db);
  return member;
}

/* -------------------------------------------------------------------------- */
/* Discovery Shortlist API                                                    */
/* -------------------------------------------------------------------------- */

export async function addSavedPlace(
  place: Omit<SavedPlace, 'id' | 'createdAt'>
): Promise<SavedPlace> {
  const db = loadDb();
  const created: SavedPlace = {
    ...place,
    id: generateId('sp'),
    createdAt: new Date().toISOString(),
  };
  db.savedPlaces.unshift(created);
  saveDb(db);
  return created;
}

export async function removeSavedPlace(placeId: string): Promise<void> {
  const db = loadDb();
  db.savedPlaces = db.savedPlaces.filter((p) => p.id !== placeId);
  saveDb(db);
}

export async function addSavedHotel(
  hotel: Omit<SavedHotel, 'id' | 'createdAt'>
): Promise<SavedHotel> {
  const db = loadDb();
  const created: SavedHotel = {
    ...hotel,
    id: generateId('sh'),
    createdAt: new Date().toISOString(),
  };
  db.savedHotels.unshift(created);
  saveDb(db);
  return created;
}

export async function removeSavedHotel(hotelId: string): Promise<void> {
  const db = loadDb();
  db.savedHotels = db.savedHotels.filter((h) => h.id !== hotelId);
  saveDb(db);
}

/* -------------------------------------------------------------------------- */
/* Itinerary API                                                              */
/* -------------------------------------------------------------------------- */

export async function saveItinerary(itinerary: TripItinerary): Promise<TripItinerary> {
  const db = loadDb();
  const idx = db.itineraries.findIndex((i) => i.tripId === itinerary.tripId);
  const record: TripItinerary = {
    ...itinerary,
    id: itinerary.id || generateId('itin'),
    generatedAt: itinerary.generatedAt || new Date().toISOString(),
  };

  if (idx >= 0) {
    db.itineraries[idx] = record;
  } else {
    db.itineraries.push(record);
  }
  saveDb(db);
  return record;
}

export async function confirmItinerary(
  itinerary: TripItinerary,
  actorUserId: string
): Promise<TripItinerary> {
  const confirmed: TripItinerary = {
    ...itinerary,
    status: 'confirmed',
    confirmedAt: new Date().toISOString(),
  };
  const saved = await saveItinerary(confirmed);

  const db = loadDb();
  const trip = db.trips.find((t) => t.id === itinerary.tripId);
  if (trip && trip.status === 'planning') {
    trip.status = 'confirmed';
    trip.updatedAt = new Date().toISOString();
  }
  pushNotification(db, {
    userId: actorUserId,
    tripId: itinerary.tripId,
    type: 'itinerary',
    title: 'Final Itinerary Confirmed',
    message: `Confirmed the ${itinerary.days.length}-day plan for "${trip?.title ?? 'your trip'}".`,
  });
  saveDb(db);

  return saved;
}

/* -------------------------------------------------------------------------- */
/* Members & Polls API                                                        */
/* -------------------------------------------------------------------------- */

export async function inviteMember(
  tripId: string,
  member: { name: string; email: string; role: MemberRole; avatarUrl?: string },
  actorUserId: string
): Promise<TripMember> {
  const cleanEmail = member.email.trim().toLowerCase();
  const cleanName = member.name.trim();

  const db = loadDb();
  const duplicate = db.members.find(
    (m) => m.tripId === tripId && m.email.toLowerCase() === cleanEmail
  );
  if (duplicate) {
    throw new Error('This email is already on the trip member list.');
  }

  const trip = db.trips.find((t) => t.id === tripId);
  const existingCount = db.members.filter((m) => m.tripId === tripId).length + 1;

  const created: TripMember = {
    id: generateId('mem'),
    tripId,
    name: cleanName,
    email: cleanEmail,
    avatarUrl: member.avatarUrl?.trim() || undefined,
    role: member.role,
    inviteStatus: 'pending',
    contributionMode: 'equal',
    pledgedAmount: trip ? Math.round(trip.totalBudget / existingCount) : 0,
    paidAmount: 0,
    joinedAt: new Date().toISOString(),
  };

  db.members.push(created);

  pushNotification(db, {
    userId: actorUserId,
    tripId,
    type: 'invite',
    title: 'Member Added',
    message: `Added ${cleanName} (${cleanEmail}) to "${trip?.title ?? 'trip'}".`,
  });

  saveDb(db);
  return created;
}

export async function removeMember(tripId: string, memberId: string): Promise<void> {
  const db = loadDb();
  db.members = db.members.filter((m) => !(m.id === memberId && m.tripId === tripId));
  saveDb(db);
}

export async function updateMemberStatus(
  tripId: string,
  memberId: string,
  status: InviteStatus
): Promise<TripMember> {
  const db = loadDb();
  const member = db.members.find((m) => m.id === memberId && m.tripId === tripId);
  if (!member) throw new Error('Member not found.');
  member.inviteStatus = status;
  saveDb(db);
  return member;
}

export async function createPoll(
  tripId: string,
  poll: {
    title: string;
    category: PollCategory;
    options: { label: string; description?: string }[];
  },
  actorUserId: string
): Promise<TripPoll> {
  const db = loadDb();
  const created: TripPoll = {
    id: generateId('poll'),
    tripId,
    title: poll.title.trim(),
    category: poll.category,
    status: 'open',
    createdBy: actorUserId,
    createdAt: new Date().toISOString(),
    options: poll.options.map((o) => ({
      id: generateId('opt'),
      label: o.label.trim(),
      description: o.description?.trim() || undefined,
      votes: [],
    })),
  };

  db.polls.unshift(created);

  pushNotification(db, {
    userId: actorUserId,
    tripId,
    type: 'vote',
    title: 'New Group Poll Created',
    message: `Poll "${created.title}" is now open for group voting.`,
  });

  saveDb(db);
  return created;
}

export async function votePoll(
  tripId: string,
  pollId: string,
  optionId: string,
  voterId: string
): Promise<void> {
  const db = loadDb();
  const poll = db.polls.find((p) => p.id === pollId && p.tripId === tripId);
  if (!poll) throw new Error('Poll not found.');
  if (poll.status === 'closed') throw new Error('This poll is closed.');

  for (const opt of poll.options) {
    opt.votes = opt.votes.filter((v) => v !== voterId);
  }
  const target = poll.options.find((o) => o.id === optionId);
  if (target) {
    target.votes.push(voterId);
  }

  pushNotification(db, {
    userId: voterId,
    tripId,
    type: 'vote',
    title: 'Vote Recorded',
    message: `Voted "${target?.label ?? 'option'}" in "${poll.title}".`,
  });

  saveDb(db);
}

export async function togglePollStatus(
  tripId: string,
  pollId: string,
  status: PollStatus
): Promise<void> {
  const db = loadDb();
  const poll = db.polls.find((p) => p.id === pollId && p.tripId === tripId);
  if (!poll) throw new Error('Poll not found.');
  poll.status = status;
  saveDb(db);
}

/* -------------------------------------------------------------------------- */
/* Expenses API                                                               */
/* -------------------------------------------------------------------------- */

export async function addExpense(
  expense: Omit<Expense, 'id' | 'createdAt'>,
  actorUserId: string
): Promise<Expense> {
  const db = loadDb();
  const created: Expense = {
    ...expense,
    description: expense.description.trim(),
    settled: expense.settled ?? false,
    id: generateId('exp'),
    createdAt: new Date().toISOString(),
  };
  db.expenses.unshift(created);

  const trip = db.trips.find((t) => t.id === expense.tripId);
  pushNotification(db, {
    userId: actorUserId,
    tripId: expense.tripId,
    type: 'expense',
    title: 'Expense Recorded',
    message: `${expense.paidByName} added ${trip?.currency ?? 'INR'} ${expense.amount.toLocaleString()} for "${created.description}".`,
  });

  saveDb(db);
  return created;
}

export async function toggleExpenseSettled(
  tripId: string,
  expenseId: string,
  settled: boolean
): Promise<void> {
  const db = loadDb();
  const expense = db.expenses.find((e) => e.id === expenseId && e.tripId === tripId);
  if (expense) {
    expense.settled = settled;
    saveDb(db);
  }
}

export async function deleteExpense(tripId: string, expenseId: string): Promise<void> {
  const db = loadDb();
  db.expenses = db.expenses.filter((e) => !(e.id === expenseId && e.tripId === tripId));
  saveDb(db);
}

/* -------------------------------------------------------------------------- */
/* Notifications API                                                          */
/* -------------------------------------------------------------------------- */

export async function getNotifications(userId: string): Promise<AppNotification[]> {
  const db = loadDb();
  return db.notifications
    .filter((n) => !n.userId || n.userId === userId)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    .slice(0, 30);
}

export async function markNotificationRead(notificationId: string): Promise<void> {
  const db = loadDb();
  const notif = db.notifications.find((n) => n.id === notificationId);
  if (notif) {
    notif.read = true;
    saveDb(db);
  }
}

export async function markAllNotificationsRead(userId: string): Promise<void> {
  const db = loadDb();
  for (const notif of db.notifications) {
    if (!notif.userId || notif.userId === userId) {
      notif.read = true;
    }
  }
  saveDb(db);
}
