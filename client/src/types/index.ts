export type TripStatus = 'planning' | 'confirmed' | 'active' | 'completed';

export type BudgetCategoryType =
  | 'transport'
  | 'accommodation'
  | 'food'
  | 'activities'
  | 'other';

export type MemberRole = 'organizer' | 'member';
export type InviteStatus = 'accepted' | 'pending';
export type ContributionMode = 'equal' | 'custom';
export type SplitType = 'equal' | 'custom';
export type ItineraryStatus = 'draft' | 'confirmed';
export type ItineraryPace = 'relaxed' | 'balanced' | 'packed';
export type PollCategory = 'destination' | 'hotel' | 'activity' | 'dates' | 'other';
export type PollStatus = 'open' | 'closed';
export type NotificationType =
  | 'invite'
  | 'vote'
  | 'expense'
  | 'budget'
  | 'itinerary'
  | 'trip';

export const TRIP_PURPOSES = [
  'Friends Trip',
  'Family Vacation',
  'Couple Trip',
  'Solo Travel',
  'Adventure',
  'Nature Exploration',
  'Religious Trip',
  'Educational Trip',
  'Birthday Celebration',
  'Corporate Outing',
] as const;

export type TripPurpose = (typeof TRIP_PURPOSES)[number];

export const BUDGET_CATEGORIES: readonly BudgetCategoryType[] = [
  'transport',
  'accommodation',
  'food',
  'activities',
  'other',
] as const;

export const BUDGET_CATEGORY_LABELS: Record<BudgetCategoryType, string> = {
  transport: 'Transportation',
  accommodation: 'Hotel',
  food: 'Food',
  activities: 'Activities',
  other: 'Emergency',
};

export interface UserProfile {
  id: string;
  email: string;
  fullName: string;
  avatarUrl?: string;
  phone?: string;
  createdAt: string;
}

export interface Trip {
  id: string;
  organizerId: string;
  title: string;
  startingPoint: string;
  destination: string;
  purpose: string;
  startDate: string;
  endDate: string;
  status: TripStatus;
  totalBudget: number;
  currency: string;
  notes?: string;
  coverImage?: string;
  inviteCode: string;
  createdAt: string;
  updatedAt: string;
}

export interface TripMember {
  id: string;
  tripId: string;
  userId?: string;
  name: string;
  email: string;
  avatarUrl?: string;
  role: MemberRole;
  inviteStatus: InviteStatus;
  contributionMode: ContributionMode;
  pledgedAmount: number;
  paidAmount: number;
  paymentMethod?: string;
  paymentNote?: string;
  joinedAt: string;
}

export interface BudgetCategory {
  id: string;
  tripId: string;
  category: BudgetCategoryType;
  allocatedAmount: number;
}

export interface SavedPlace {
  id: string;
  tripId: string;
  name: string;
  address: string;
  category: string;
  rating?: number;
  reviewsCount?: number;
  description?: string;
  imageUrl?: string;
  distanceText?: string;
  durationText?: string;
  notes?: string;
  source: 'google_maps' | 'demo';
  lat?: number;
  lng?: number;
  addedBy: string;
  createdAt: string;
}

export interface SavedHotel {
  id: string;
  tripId: string;
  name: string;
  address: string;
  pricePerNight: number;
  currency: string;
  rating?: number;
  availability: string;
  amenities: string[];
  imageUrl?: string;
  distanceFromCenter?: string;
  isIndicative?: boolean;
  source: 'hotel_api' | 'demo';
  addedBy: string;
  createdAt: string;
}

export interface WeatherForecast {
  date: string;
  tempMin: number;
  tempMax: number;
  condition: string;
  description: string;
  icon: string;
  humidity: number;
  windSpeed: number;
  rainProbability?: number;
  alert?: string;
  indoorAlternatives?: string[];
  source: 'openweather' | 'demo';
}

export interface ItineraryActivity {
  id: string;
  time: string;
  endTime?: string;
  title: string;
  description: string;
  location?: string;
  estimatedCost: number;
  category: BudgetCategoryType;
  completed?: boolean;
  skipped?: boolean;
}

export interface ItineraryDay {
  dayNumber: number;
  date: string;
  theme: string;
  routeSummary?: string;
  activities: ItineraryActivity[];
}

export interface ItineraryPreferences {
  pace: ItineraryPace;
  interests: string[];
  notes?: string;
}

export interface TripItinerary {
  id: string;
  tripId: string;
  status: ItineraryStatus;
  source: 'gemini' | 'demo';
  preferences: ItineraryPreferences;
  days: ItineraryDay[];
  tips: string[];
  estimatedTotalCost: number;
  costBreakdown?: {
    transport: number;
    accommodation: number;
    food: number;
    activities: number;
    emergency?: number;
  };
  alternativeActivities?: string[];
  generatedAt: string;
  confirmedAt?: string;
}

export interface PollOption {
  id: string;
  label: string;
  description?: string;
  votes: string[]; // userIds or memberIds
}

export interface TripPoll {
  id: string;
  tripId: string;
  title: string;
  category: PollCategory;
  status: PollStatus;
  createdBy: string;
  createdAt: string;
  options: PollOption[];
}

export interface ExpenseSplit {
  memberId: string;
  memberName: string;
  shareAmount: number;
}

export interface Expense {
  id: string;
  tripId: string;
  description: string;
  amount: number;
  category: BudgetCategoryType;
  date: string;
  paidByMemberId: string;
  paidByName: string;
  paymentMethod: string;
  paymentReference?: string;
  splitType: SplitType;
  splits: ExpenseSplit[];
  settled?: boolean;
  createdAt: string;
}

export interface MemberBalance {
  memberId: string;
  memberName: string;
  totalPaid: number;
  totalShare: number;
  netBalance: number;
}

export interface Settlement {
  fromMemberId: string;
  fromName: string;
  toMemberId: string;
  toName: string;
  amount: number;
}

export interface AppNotification {
  id: string;
  tripId?: string;
  userId?: string;
  type: NotificationType;
  title: string;
  message: string;
  read: boolean;
  createdAt: string;
}

export interface CategoryBudgetBreakdown {
  category: BudgetCategoryType;
  allocated: number;
  spent: number;
  variance: number;
  percentUsed: number;
  isOverBudget: boolean;
}

export interface BudgetSummary {
  totalBudget: number;
  allocatedTotal: number;
  unallocated: number;
  spentTotal: number;
  remaining: number;
  percentUsed: number;
  isOverBudget: boolean;
  byCategory: CategoryBudgetBreakdown[];
}

export interface CustomSplitValidation {
  valid: boolean;
  diff: number;
  totalSplit: number;
  error?: string;
}

export interface ContributionSummary {
  totalBudget: number;
  totalPledged: number;
  totalPaid: number;
  remainingToCollect: number;
  equalTargetPerMember: number;
  memberCount: number;
  collectionPercent: number;
}
