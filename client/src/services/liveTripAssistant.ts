import type { BudgetCategoryType, Trip } from '../types';

export type PivotReason = 'rain' | 'late' | 'tired' | 'hidden-gem';
export type QuickChipType = 'nearby-food' | 'indoor-backup' | 'hidden-gem';

export interface LiveSuggestionCard {
  id: string;
  title: string;
  description: string;
  location: string;
  duration: string;
  estimatedCost: number;
  category: BudgetCategoryType;
  tag: string;
  reasonHint: string;
}

function getPrimaryDestination(trip: Trip): string {
  const raw = trip.destination.split('→')[0]?.trim() || trip.destination.trim();
  return raw || 'your destination';
}

export function generateLivePivotSuggestions(
  trip: Trip,
  reason: PivotReason
): LiveSuggestionCard[] {
  const dest = getPrimaryDestination(trip);
  const perPersonBudget = Math.max(300, Math.round(trip.totalBudget * 0.05));

  switch (reason) {
    case 'rain':
      return [
        {
          id: `pivot-rain-1-${Date.now()}`,
          title: `Cozy Local Café & Art Lounge in ${dest}`,
          description:
            'Wait out the rain with warm local brews, snacks, and scenic indoor window seating.',
          location: `Central ${dest}`,
          duration: '1.5 hrs',
          estimatedCost: Math.min(800, perPersonBudget),
          category: 'food',
          tag: 'Indoor • Weather-Safe',
          reasonHint: 'Great rain shelter nearby',
        },
        {
          id: `pivot-rain-2-${Date.now()}`,
          title: `${dest} Heritage Museum & Craft Gallery`,
          description:
            'Explore local culture, photography, and handmade crafts completely indoors.',
          location: `Old Town, ${dest}`,
          duration: '2 hrs',
          estimatedCost: Math.min(500, Math.round(perPersonBudget * 0.6)),
          category: 'activities',
          tag: 'Culture • Dry',
          reasonHint: 'No weather impact',
        },
        {
          id: `pivot-rain-3-${Date.now()}`,
          title: `Covered Local Market & Tasting Walk`,
          description:
            'Browse local spices, souvenirs, and street-food stalls under covered arcades.',
          location: `Main Bazaar, ${dest}`,
          duration: '1 hr',
          estimatedCost: Math.min(600, Math.round(perPersonBudget * 0.7)),
          category: 'other',
          tag: 'Flexible • Budget-Friendly',
          reasonHint: 'Easy to cut short if skies clear',
        },
      ];

    case 'late':
      return [
        {
          id: `pivot-late-1-${Date.now()}`,
          title: `Express Scenic Viewpoint Stop`,
          description:
            'A quick 30-minute panoramic photo stop right along your route so you stay on track.',
          location: `Ridge Road, ${dest}`,
          duration: '30 mins',
          estimatedCost: 0,
          category: 'activities',
          tag: 'Quick • Zero Cost',
          reasonHint: 'Saves ~1 hour vs. original schedule',
        },
        {
          id: `pivot-late-2-${Date.now()}`,
          title: `Grab-and-Go Local Kitchen`,
          description:
            'Fast, highly-rated local favorites so the group eats well without a long sit-down wait.',
          location: `Near Center, ${dest}`,
          duration: '40 mins',
          estimatedCost: Math.min(650, perPersonBudget),
          category: 'food',
          tag: 'Fast Service',
          reasonHint: 'Keeps afternoon plans intact',
        },
      ];

    case 'tired':
      return [
        {
          id: `pivot-tired-1-${Date.now()}`,
          title: `Slow Sunset Terrace & Tea Lounge`,
          description:
            'Unwind with comfortable seating, light music, and zero walking required.',
          location: `Hilltop Terrace, ${dest}`,
          duration: '2 hrs',
          estimatedCost: Math.min(700, perPersonBudget),
          category: 'food',
          tag: 'Relaxed • Low Effort',
          reasonHint: 'Recharge before evening',
        },
        {
          id: `pivot-tired-2-${Date.now()}`,
          title: `Quiet Botanical Garden Bench & Stroll`,
          description:
            'Shaded paths and peaceful benches to rest your feet at your own pace.',
          location: `${dest} Gardens`,
          duration: '1 hr',
          estimatedCost: 150,
          category: 'activities',
          tag: 'Peaceful • Easy',
          reasonHint: 'Low energy, high calm',
        },
      ];

    case 'hidden-gem':
    default:
      return [
        {
          id: `pivot-gem-1-${Date.now()}`,
          title: `Offbeat Local Viewpoint & Chai Stall`,
          description:
            'A quiet local favorite away from tourist crowds with sweeping valley/city views.',
          location: `Upper Trail, ${dest}`,
          duration: '1 hr',
          estimatedCost: 200,
          category: 'activities',
          tag: 'Hidden Gem • Local Favorite',
          reasonHint: 'Spontaneous discovery',
        },
        {
          id: `pivot-gem-2-${Date.now()}`,
          title: `Family-Run Artisan Bakery & Kitchen`,
          description:
            'Small-batch local specialties that rarely show up on standard tourist checklists.',
          location: `Side Lane, ${dest}`,
          duration: '1 hr',
          estimatedCost: Math.min(600, perPersonBudget),
          category: 'food',
          tag: 'Authentic • Offbeat',
          reasonHint: 'Great for group sharing',
        },
      ];
  }
}

export function generateQuickChipSuggestions(
  trip: Trip,
  chip: QuickChipType
): LiveSuggestionCard[] {
  if (chip === 'nearby-food') {
    const dest = getPrimaryDestination(trip);
    return [
      {
        id: `chip-food-1-${Date.now()}`,
        title: `Local Signature Thali & Momos Spot`,
        description: `Authentic regional comfort food loved by travelers in ${dest}.`,
        location: `Main Square, ${dest}`,
        duration: '45 mins',
        estimatedCost: 450,
        category: 'food',
        tag: 'Top Rated • Nearby',
        reasonHint: 'Walkable from center',
      },
      {
        id: `chip-food-2-${Date.now()}`,
        title: `Artisan Coffee & Quick Bites Bar`,
        description: 'Freshly brewed coffee, sandwiches, and pastries for a quick refuel.',
        location: `Promenade, ${dest}`,
        duration: '30 mins',
        estimatedCost: 350,
        category: 'food',
        tag: 'Quick Refuel',
        reasonHint: 'Fast service',
      },
    ];
  }
  if (chip === 'indoor-backup') {
    return generateLivePivotSuggestions(trip, 'rain').slice(0, 2);
  }
  return generateLivePivotSuggestions(trip, 'hidden-gem');
}
