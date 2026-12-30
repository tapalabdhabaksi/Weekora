import React, { useEffect, useMemo, useState } from 'react';
import {
  Backpack,
  Check,
  CheckCircle2,
  Clock,
  CloudRain,
  Coffee,
  Compass,
  Copy,
  MapPin,
  Plus,
  Radio,
  Receipt,
  RefreshCw,
  RotateCcw,
  ShieldAlert,
  SkipForward,
  Sparkles,
  Utensils,
  Vote,
  Wallet,
  X,
} from 'lucide-react';
import { Badge, Button, Card, Input, Select } from '../ui';
import { calculateBudgetSummary } from '../../lib/calculations';
import {
  generateLivePivotSuggestions,
  generateQuickChipSuggestions,
  type LiveSuggestionCard,
  type PivotReason,
  type QuickChipType,
} from '../../services/liveTripAssistant';
import {
  BUDGET_CATEGORIES,
  BUDGET_CATEGORY_LABELS,
  type BudgetCategory,
  type BudgetCategoryType,
  type Expense,
  type ItineraryActivity,
  type SavedHotel,
  type Trip,
  type TripItinerary,
  type TripMember,
  type TripStatus,
} from '../../types';

interface LiveTripTabProps {
  trip: Trip;
  members: TripMember[];
  budgetCategories: BudgetCategory[];
  expenses: Expense[];
  savedHotels: SavedHotel[];
  itinerary: TripItinerary | null;
  onUpdateItinerary: (updated: TripItinerary) => Promise<void>;
  onUpdateTripStatus: (status: TripStatus) => Promise<void>;
  onQuickAddExpense: (payload: {
    title: string;
    amount: number;
    category: BudgetCategoryType;
    paidByMemberId: string;
    paidByName: string;
  }) => Promise<void>;
  onCreateQuickPoll: (title: string, options: string[]) => Promise<void>;
  onNavigateTab: (tab: string) => void;
}

function formatCurrency(amount: number, currency = 'INR'): string {
  try {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency,
      maximumFractionDigits: 0,
    }).format(amount);
  } catch {
    return `${currency} ${Math.round(amount).toLocaleString()}`;
  }
}

function buildSmartPackingItems(trip: Trip): string[] {
  const dest = `${trip.destination} ${trip.purpose}`.toLowerCase();
  const base = [
    'ID proof & digital tickets',
    'Power bank & charging cable',
    'Reusable water bottle',
    'Basic first-aid & personal meds',
  ];
  if (
    dest.includes('darjeeling') ||
    dest.includes('gangtok') ||
    dest.includes('manali') ||
    dest.includes('hill') ||
    dest.includes('mountain')
  ) {
    base.push('Warm fleece / windproof jacket', 'Comfortable grip walking shoes');
  } else if (dest.includes('shillong') || dest.includes('waterfall') || dest.includes('monsoon')) {
    base.push('Compact umbrella / rain poncho', 'Quick-dry footwear & extra socks');
  } else if (dest.includes('goa') || dest.includes('beach')) {
    base.push('Sunscreen & sunglasses', 'Light cotton wear & flip-flops');
  } else {
    base.push('Light jacket / umbrella', 'Comfortable walking shoes');
  }
  return base;
}

const PIVOT_OPTIONS: {
  id: PivotReason;
  label: string;
  subtitle: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  { id: 'rain', label: "It's Raining", subtitle: 'Indoor weather-safe backups', icon: CloudRain },
  { id: 'late', label: 'Running Late', subtitle: 'Express stops to catch up', icon: Clock },
  { id: 'tired', label: 'Need a Break', subtitle: 'Chill & low-effort spots', icon: Coffee },
  { id: 'hidden-gem', label: 'Surprise Me', subtitle: 'Offbeat local hidden gems', icon: Compass },
];

export const LiveTripTab: React.FC<LiveTripTabProps> = ({
  trip,
  members,
  budgetCategories,
  expenses,
  savedHotels,
  itinerary,
  onUpdateItinerary,
  onUpdateTripStatus,
  onQuickAddExpense,
  onCreateQuickPoll,
  onNavigateTab,
}) => {
  const days = itinerary?.days ?? [];
  const [selectedDayIdx, setSelectedDayIdx] = useState(0);
  const currentDay = days[selectedDayIdx] ?? days[0];

  const [activePivot, setActivePivot] = useState<PivotReason | null>(null);
  const [suggestions, setSuggestions] = useState<LiveSuggestionCard[]>([]);
  const [suggestionHeading, setSuggestionHeading] = useState<string>('');

  const [expTitle, setExpTitle] = useState('');
  const [expAmount, setExpAmount] = useState('');
  const [expCategory, setExpCategory] = useState<BudgetCategoryType>('food');
  const [expPayerId, setExpPayerId] = useState<string>(members[0]?.id ?? '');
  const [savingExpense, setSavingExpense] = useState(false);

  const [showHistory, setShowHistory] = useState(false);
  const [copiedEmergency, setCopiedEmergency] = useState(false);

  const packingStorageKey = `weekora_packing_${trip.id}`;
  const packingItems = useMemo(() => buildSmartPackingItems(trip), [trip]);
  const [checkedPacking, setCheckedPacking] = useState<Record<string, boolean>>(() => {
    try {
      const raw = localStorage.getItem(packingStorageKey);
      return raw ? (JSON.parse(raw) as Record<string, boolean>) : {};
    } catch {
      return {};
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem(packingStorageKey, JSON.stringify(checkedPacking));
    } catch {
      // Ignore storage quota errors
    }
  }, [packingStorageKey, checkedPacking]);

  useEffect(() => {
    if (!expPayerId && members[0]?.id) {
      setExpPayerId(members[0].id);
    }
  }, [members, expPayerId]);

  const togglePackingItem = (item: string) => {
    setCheckedPacking((prev) => ({ ...prev, [item]: !prev[item] }));
  };

  const budgetSummary = useMemo(
    () => calculateBudgetSummary(trip.totalBudget, budgetCategories, expenses),
    [trip.totalBudget, budgetCategories, expenses]
  );

  const remainingDays = Math.max(1, days.length - selectedDayIdx);
  const safeDailySpend = Math.max(0, Math.round(budgetSummary.remaining / remainingDays));

  const activities = currentDay?.activities ?? [];
  const completedActivities = activities.filter((a) => a.completed || a.skipped);
  const completedCount = activities.filter((a) => a.completed).length;
  const pendingActivities = activities.filter((a) => !a.completed && !a.skipped);
  const nowActivity = pendingActivities[0] ?? null;
  const nextActivity = pendingActivities[1] ?? null;

  const isLive = trip.status === 'active';
  const primaryHotel = savedHotels[0] ?? null;

  const handleMarkActivity = async (
    activityId: string,
    patch: { completed?: boolean; skipped?: boolean }
  ) => {
    if (!itinerary || !currentDay) return;
    const updatedDays = itinerary.days.map((d, idx) =>
      idx !== selectedDayIdx
        ? d
        : {
            ...d,
            activities: d.activities.map((act) =>
              act.id === activityId ? { ...act, ...patch } : act
            ),
          }
    );
    await onUpdateItinerary({ ...itinerary, days: updatedDays });
  };

  const handleTriggerPivot = (reason: PivotReason) => {
    setActivePivot(reason);
    const meta = PIVOT_OPTIONS.find((p) => p.id === reason);
    setSuggestionHeading(`AI Plan B Suggestions — ${meta?.label ?? 'Pivot'}`);
    setSuggestions(generateLivePivotSuggestions(trip, reason));
  };

  const handleTriggerQuickChip = async (chip: QuickChipType | 'group-poll') => {
    if (chip === 'group-poll') {
      await onCreateQuickPoll(
        `What should we do next in ${trip.destination.split('→')[0]?.trim() || 'town'}?`,
        [
          'Stick to current itinerary',
          'Grab local food & coffee',
          'Explore a nearby hidden gem',
        ]
      );
      onNavigateTab('collaboration');
      return;
    }
    setActivePivot(null);
    const labels: Record<QuickChipType, string> = {
      'nearby-food': 'Nearby Food & Refuel Ideas',
      'indoor-backup': 'Indoor Weather-Safe Backups',
      'hidden-gem': 'Spontaneous Hidden Gems Nearby',
    };
    setSuggestionHeading(labels[chip]);
    setSuggestions(generateQuickChipSuggestions(trip, chip));
  };

  const handleAcceptSuggestion = async (
    card: LiveSuggestionCard,
    mode: 'swap' | 'add'
  ) => {
    const newActivity: ItineraryActivity = {
      id: `live-${Date.now()}`,
      time: nowActivity?.time || 'Now',
      title: card.title,
      description: `${card.description} (${card.duration})`,
      location: card.location,
      estimatedCost: card.estimatedCost,
      category: card.category,
    };

    if (!itinerary || itinerary.days.length === 0) {
      const starter: TripItinerary = {
        id: `itin-live-${Date.now()}`,
        tripId: trip.id,
        status: 'draft',
        source: 'demo',
        preferences: { pace: 'balanced', interests: [] },
        days: [
          {
            dayNumber: 1,
            date: trip.startDate || new Date().toISOString().slice(0, 10),
            theme: `Live Spontaneous Day in ${trip.destination}`,
            activities: [newActivity],
          },
        ],
        tips: ['Added spontaneously from Live Trip Companion.'],
        estimatedTotalCost: newActivity.estimatedCost,
        generatedAt: new Date().toISOString(),
      };
      await onUpdateItinerary(starter);
      setSuggestions((prev) => prev.filter((s) => s.id !== card.id));
      return;
    }

    const updatedDays = itinerary.days.map((d, idx) => {
      if (idx !== selectedDayIdx) return d;
      if (mode === 'swap' && nowActivity) {
        return {
          ...d,
          activities: d.activities.map((a) =>
            a.id === nowActivity.id ? newActivity : a
          ),
        };
      }
      return {
        ...d,
        activities: [...d.activities, newActivity],
      };
    });

    await onUpdateItinerary({ ...itinerary, days: updatedDays });
    setSuggestions((prev) => prev.filter((s) => s.id !== card.id));
  };

  const handleQuickExpenseSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const num = Number(expAmount);
    if (!expTitle.trim() || !Number.isFinite(num) || num <= 0) return;
    const payer = members.find((m) => m.id === expPayerId) ?? members[0];
    setSavingExpense(true);
    try {
      await onQuickAddExpense({
        title: expTitle.trim(),
        amount: num,
        category: expCategory,
        paidByMemberId: payer?.id || '',
        paidByName: payer?.name || 'You',
      });
      setExpTitle('');
      setExpAmount('');
    } finally {
      setSavingExpense(false);
    }
  };

  const handleCopyPocketCard = () => {
    const lines = [
      `Trip: ${trip.title} (${trip.destination})`,
      primaryHotel ? `Stay: ${primaryHotel.name} — ${primaryHotel.address}` : 'Stay: Not shortlisted yet',
      'Emergency (India): 112 (All-in-One) | 100 (Police) | 108 (Ambulance)',
      `Group (${members.length}): ${members.map((m) => m.name).join(', ')}`,
    ];
    void navigator.clipboard?.writeText(lines.join('\n'));
    setCopiedEmergency(true);
    setTimeout(() => setCopiedEmergency(false), 2000);
  };

  return (
    <div className="space-y-6">
      <Card className="p-5">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="flex items-start gap-3">
            <span className="mt-1 inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[var(--gw-input-bg)] text-[var(--gw-accent)] border border-[var(--gw-border)]">
              <Radio className={`h-5 w-5 ${isLive ? 'animate-pulse' : ''}`} />
            </span>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h2 className="text-lg font-semibold text-[var(--gw-ink)]">
                  Live Trip Companion
                </h2>
                <Badge variant={isLive ? 'success' : 'accent'}>
                  {isLive ? 'Live Now' : 'Ready to Go Live'}
                </Badge>
              </div>
              <p className="text-xs text-[var(--gw-muted)] mt-0.5">
                On-the-ground mode for <strong className="text-[var(--gw-ink)]">{trip.destination}</strong>. AI suggests Plan B options and nearby picks — you always decide what goes into your day.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            <Button
              size="sm"
              variant={isLive ? 'outline' : 'primary'}
              onClick={() => void onUpdateTripStatus(isLive ? 'confirmed' : 'active')}
            >
              <Radio className="h-3.5 w-3.5" />
              {isLive ? 'Pause Live Mode' : 'Start Live Trip'}
            </Button>

            {days.length > 1 && (
              <div className="flex items-center gap-1 flex-wrap">
                {days.map((d, idx) => (
                  <button
                    key={d.dayNumber}
                    type="button"
                    onClick={() => setSelectedDayIdx(idx)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                      idx === selectedDayIdx
                        ? 'bg-[var(--gw-accent)] text-white'
                        : 'bg-[var(--gw-input-bg)] text-[var(--gw-muted)] hover:text-[var(--gw-ink)]'
                    }`}
                  >
                    Day {d.dayNumber}
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      </Card>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-6">
          <Card className="p-5">
            <div className="flex items-center justify-between gap-3 mb-4">
              <div>
                <h3 className="text-sm font-semibold text-[var(--gw-ink)] flex items-center gap-2">
                  <Clock className="h-4 w-4 text-[var(--gw-accent)]" />
                  Now & Next — {currentDay ? `Day ${currentDay.dayNumber}` : 'Today'}
                </h3>
                {currentDay?.theme && (
                  <p className="text-xs text-[var(--gw-muted)] mt-0.5">{currentDay.theme}</p>
                )}
              </div>
              <div className="flex items-center gap-2">
                <Badge variant="default">
                  {completedCount}/{activities.length} done
                </Badge>
                {completedActivities.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setShowHistory((v) => !v)}
                    className="text-xs font-medium text-[var(--gw-accent)] hover:underline cursor-pointer"
                  >
                    {showHistory ? 'Hide History' : `History (${completedActivities.length})`}
                  </button>
                )}
              </div>
            </div>

            {nowActivity ? (
              <div className="space-y-3">
                <div className="rounded-xl border border-[var(--gw-accent)]/40 bg-[var(--gw-input-bg)] p-4">
                  <div className="flex items-center justify-between gap-2 mb-1.5">
                    <Badge variant="accent">Happening Now • {nowActivity.time}</Badge>
                    <span className="text-xs font-medium text-[var(--gw-muted)]">
                      Est. {formatCurrency(nowActivity.estimatedCost, trip.currency)}
                    </span>
                  </div>
                  <h4 className="text-base font-semibold text-[var(--gw-ink)]">
                    {nowActivity.title}
                  </h4>
                  {nowActivity.location && (
                    <p className="text-xs text-[var(--gw-muted)] flex items-center gap-1 mt-1">
                      <MapPin className="h-3.5 w-3.5 text-[var(--gw-accent)]" />
                      {nowActivity.location}
                    </p>
                  )}
                  <p className="text-xs text-[var(--gw-muted)] mt-2">{nowActivity.description}</p>
                  <div className="flex flex-wrap items-center gap-2 mt-4">
                    <Button
                      size="sm"
                      onClick={() =>
                        void handleMarkActivity(nowActivity.id, { completed: true, skipped: false })
                      }
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      Check In / Done
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() =>
                        void handleMarkActivity(nowActivity.id, { skipped: true, completed: false })
                      }
                    >
                      <SkipForward className="h-3.5 w-3.5" />
                      Skip
                    </Button>
                  </div>
                </div>

                {nextActivity && (
                  <div className="rounded-xl border border-[var(--gw-border)] px-4 py-3 flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <span className="text-[11px] font-medium uppercase tracking-wide text-[var(--gw-muted)]">
                        Up Next • {nextActivity.time}
                      </span>
                      <p className="text-sm font-medium text-[var(--gw-ink)] truncate">
                        {nextActivity.title}
                      </p>
                    </div>
                    <Badge variant="default">
                      {formatCurrency(nextActivity.estimatedCost, trip.currency)}
                    </Badge>
                  </div>
                )}
              </div>
            ) : (
              <div className="rounded-xl border border-dashed border-[var(--gw-border)] p-6 text-center">
                <p className="text-sm font-medium text-[var(--gw-ink)]">
                  {activities.length === 0
                    ? 'No itinerary stops scheduled yet for today.'
                    : 'All scheduled stops for today are complete!'}
                </p>
                <p className="text-xs text-[var(--gw-muted)] mt-1">
                  Use the AI Quick-Chips or Plan B Pivot below to add a spontaneous stop.
                </p>
              </div>
            )}

            {showHistory && completedActivities.length > 0 && (
              <div className="mt-4 pt-4 border-t border-[var(--gw-border)] space-y-2">
                <p className="text-xs font-semibold text-[var(--gw-ink)]">
                  Completed & Skipped Stops
                </p>
                {completedActivities.map((act) => (
                  <div
                    key={act.id}
                    className="flex items-center justify-between gap-2 rounded-lg border border-[var(--gw-border)] bg-[var(--gw-input-bg)] px-3 py-2"
                  >
                    <div className="min-w-0">
                      <p className="text-xs font-medium text-[var(--gw-muted)] line-through truncate">
                        {act.title}
                      </p>
                      <span className="text-[11px] text-[var(--gw-muted)]">
                        {act.completed ? 'Checked in' : 'Skipped'} • {act.time}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        void handleMarkActivity(act.id, { completed: false, skipped: false })
                      }
                      className="inline-flex items-center gap-1 text-xs font-medium text-[var(--gw-accent)] hover:underline cursor-pointer shrink-0"
                    >
                      <RotateCcw className="h-3 w-3" />
                      Undo
                    </button>
                  </div>
                ))}
              </div>
            )}
          </Card>

          <Card className="p-5">
            <h3 className="text-sm font-semibold text-[var(--gw-ink)] flex items-center gap-2 mb-3">
              <Sparkles className="h-4 w-4 text-[var(--gw-accent)]" />
              One-Tap AI Quick Actions
            </h3>
            <div className="flex flex-wrap gap-2">
              <Button size="sm" variant="outline" onClick={() => void handleTriggerQuickChip('nearby-food')}>
                <Utensils className="h-3.5 w-3.5" />
                Nearby Food
              </Button>
              <Button size="sm" variant="outline" onClick={() => void handleTriggerQuickChip('indoor-backup')}>
                <CloudRain className="h-3.5 w-3.5" />
                Indoor Backup
              </Button>
              <Button size="sm" variant="outline" onClick={() => void handleTriggerQuickChip('hidden-gem')}>
                <Compass className="h-3.5 w-3.5" />
                Hidden Gem Nearby
              </Button>
              <Button size="sm" variant="outline" onClick={() => void handleTriggerQuickChip('group-poll')}>
                <Vote className="h-3.5 w-3.5" />
                Quick Group Poll
              </Button>
            </div>
          </Card>

          <Card className="p-5">
            <div className="mb-3">
              <h3 className="text-sm font-semibold text-[var(--gw-ink)] flex items-center gap-2">
                <RefreshCw className="h-4 w-4 text-[var(--gw-accent)]" />
                Change of Plans? AI Pivot (Plan B)
              </h3>
              <p className="text-xs text-[var(--gw-muted)] mt-0.5">
                Pick a situation and AI will suggest alternatives — nothing changes unless you accept.
              </p>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              {PIVOT_OPTIONS.map((opt) => {
                const Icon = opt.icon;
                const isSelected = activePivot === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => handleTriggerPivot(opt.id)}
                    className={`rounded-xl border p-3 text-left transition-all cursor-pointer ${
                      isSelected
                        ? 'border-[var(--gw-accent)] bg-[var(--gw-accent)]/10'
                        : 'border-[var(--gw-border)] bg-[var(--gw-input-bg)] hover:border-[var(--gw-accent)]/50'
                    }`}
                  >
                    <Icon className="h-4 w-4 text-[var(--gw-accent)] mb-1.5" />
                    <div className="text-xs font-semibold text-[var(--gw-ink)]">{opt.label}</div>
                    <div className="text-[11px] text-[var(--gw-muted)] mt-0.5">{opt.subtitle}</div>
                  </button>
                );
              })}
            </div>

            {suggestions.length > 0 && (
              <div className="mt-4 pt-4 border-t border-[var(--gw-border)] space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-[var(--gw-ink)]">
                    {suggestionHeading}
                  </span>
                  <button
                    type="button"
                    onClick={() => setSuggestions([])}
                    className="text-xs text-[var(--gw-muted)] hover:text-[var(--gw-ink)] inline-flex items-center gap-1 cursor-pointer"
                  >
                    <X className="h-3.5 w-3.5" />
                    Dismiss all
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {suggestions.map((card) => (
                    <div
                      key={card.id}
                      className="rounded-xl border border-[var(--gw-border)] bg-[var(--gw-input-bg)] p-3.5 flex flex-col justify-between gap-3"
                    >
                      <div>
                        <div className="flex items-center justify-between gap-2 mb-1">
                          <Badge variant="accent">{card.tag}</Badge>
                          <span className="text-xs font-medium text-[var(--gw-muted)]">
                            {formatCurrency(card.estimatedCost, trip.currency)}
                          </span>
                        </div>
                        <h4 className="text-sm font-semibold text-[var(--gw-ink)]">{card.title}</h4>
                        <p className="text-xs text-[var(--gw-muted)] mt-1">{card.description}</p>
                        <p className="text-[11px] text-[var(--gw-muted)] mt-1.5">
                          {card.location} • {card.duration}
                        </p>
                      </div>

                      <div className="flex flex-wrap gap-1.5">
                        {nowActivity && (
                          <Button size="sm" onClick={() => void handleAcceptSuggestion(card, 'swap')}>
                            Swap Now
                          </Button>
                        )}
                        <Button size="sm" variant="outline" onClick={() => void handleAcceptSuggestion(card, 'add')}>
                          <Plus className="h-3.5 w-3.5" />
                          Add to Day
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </Card>

          <Card className="p-5">
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-sm font-semibold text-[var(--gw-ink)] flex items-center gap-2">
                <Backpack className="h-4 w-4 text-[var(--gw-accent)]" />
                AI Packing & Readiness Checklist
              </h3>
              <Badge variant="default">
                {packingItems.filter((i) => checkedPacking[i]).length}/{packingItems.length} packed
              </Badge>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {packingItems.map((item) => {
                const checked = Boolean(checkedPacking[item]);
                return (
                  <button
                    key={item}
                    type="button"
                    onClick={() => togglePackingItem(item)}
                    className={`flex items-center gap-2.5 rounded-lg border px-3 py-2 text-left text-xs transition-colors cursor-pointer ${
                      checked
                        ? 'border-emerald-500/40 bg-emerald-500/10 text-[var(--gw-muted)] line-through'
                        : 'border-[var(--gw-border)] bg-[var(--gw-input-bg)] text-[var(--gw-ink)] hover:border-[var(--gw-accent)]/50'
                    }`}
                  >
                    <span
                      className={`inline-flex h-4 w-4 shrink-0 items-center justify-center rounded border ${
                        checked
                          ? 'border-emerald-500 bg-emerald-500 text-white'
                          : 'border-[var(--gw-border)]'
                      }`}
                    >
                      {checked && <Check className="h-3 w-3" />}
                    </span>
                    <span>{item}</span>
                  </button>
                );
              })}
            </div>
          </Card>
        </div>

        <div className="space-y-6">
          <Card className="p-5">
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-sm font-semibold text-[var(--gw-ink)] flex items-center gap-2">
                <Wallet className="h-4 w-4 text-[var(--gw-accent)]" />
                Live Budget Pulse
              </h3>
              <button
                type="button"
                onClick={() => onNavigateTab('expenses')}
                className="text-xs font-medium text-[var(--gw-accent)] hover:underline cursor-pointer"
              >
                Full Ledger
              </button>
            </div>

            <div className="grid grid-cols-2 gap-3 mb-4">
              <div className="rounded-xl bg-[var(--gw-input-bg)] border border-[var(--gw-border)] p-3">
                <span className="text-[11px] text-[var(--gw-muted)]">Remaining</span>
                <p className="text-base font-bold text-[var(--gw-ink)] mt-0.5">
                  {formatCurrency(Math.max(0, budgetSummary.remaining), trip.currency)}
                </p>
              </div>
              <div className="rounded-xl bg-[var(--gw-input-bg)] border border-[var(--gw-border)] p-3">
                <span className="text-[11px] text-[var(--gw-muted)]">Safe / Day</span>
                <p className="text-base font-bold text-emerald-500 mt-0.5">
                  {formatCurrency(safeDailySpend, trip.currency)}
                </p>
              </div>
            </div>

            <div className="text-xs text-[var(--gw-muted)] mb-1.5 flex justify-between">
              <span>Spent: {formatCurrency(budgetSummary.spentTotal, trip.currency)}</span>
              <span>Budget: {formatCurrency(trip.totalBudget, trip.currency)}</span>
            </div>
            <div className="h-2 rounded-full bg-[var(--gw-border)] overflow-hidden">
              <div
                className={`h-full rounded-full transition-all ${
                  budgetSummary.isOverBudget ? 'bg-rose-500' : 'bg-[var(--gw-accent)]'
                }`}
                style={{
                  width: `${Math.min(100, Math.max(0, budgetSummary.percentUsed))}%`,
                }}
              />
            </div>
          </Card>

          <Card className="p-5">
            <h3 className="text-sm font-semibold text-[var(--gw-ink)] flex items-center gap-2 mb-3">
              <Receipt className="h-4 w-4 text-[var(--gw-accent)]" />
              Quick Expense Split
            </h3>
            <p className="text-xs text-[var(--gw-muted)] mb-3">
              Splits equally across {Math.max(1, members.length)} traveler
              {members.length === 1 ? '' : 's'}.
            </p>
            <form onSubmit={handleQuickExpenseSubmit} className="space-y-3">
              <Input
                label="What did you pay for?"
                placeholder="e.g., Tea & momos, cab ride"
                value={expTitle}
                onChange={(e) => setExpTitle(e.target.value)}
                required
              />
              <Input
                label={`Amount (${trip.currency})`}
                type="number"
                min="1"
                step="any"
                placeholder="450"
                value={expAmount}
                onChange={(e) => setExpAmount(e.target.value)}
                required
              />
              {members.length > 0 && (
                <Select
                  label="Paid by"
                  value={expPayerId || members[0].id}
                  onChange={(e) => setExpPayerId(e.target.value)}
                  options={members.map((m) => ({ value: m.id, label: m.name }))}
                />
              )}
              <Select
                label="Category"
                value={expCategory}
                onChange={(e) => setExpCategory(e.target.value as BudgetCategoryType)}
                options={BUDGET_CATEGORIES.map((c) => ({
                  value: c,
                  label: BUDGET_CATEGORY_LABELS[c],
                }))}
              />
              <Button
                type="submit"
                className="w-full"
                loading={savingExpense}
                disabled={!expTitle.trim() || !expAmount}
              >
                <Plus className="h-4 w-4" />
                Log & Split Expense
              </Button>
            </form>
          </Card>

          <Card className="p-5">
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-sm font-semibold text-[var(--gw-ink)] flex items-center gap-2">
                <ShieldAlert className="h-4 w-4 text-amber-500" />
                Pocket Essentials
              </h3>
              <button
                type="button"
                onClick={handleCopyPocketCard}
                className="inline-flex items-center gap-1 text-xs font-medium text-[var(--gw-accent)] hover:underline cursor-pointer"
              >
                {copiedEmergency ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                {copiedEmergency ? 'Copied' : 'Copy'}
              </button>
            </div>
            <div className="space-y-2.5 text-xs text-[var(--gw-muted)]">
              <div className="rounded-lg bg-[var(--gw-input-bg)] border border-[var(--gw-border)] p-2.5">
                <span className="font-semibold text-[var(--gw-ink)] block">Shortlisted Stay</span>
                {primaryHotel ? (
                  <span>
                    {primaryHotel.name} — {primaryHotel.address}
                  </span>
                ) : (
                  <span>No hotel shortlisted yet (check Hotels tab)</span>
                )}
              </div>
              <div className="rounded-lg bg-[var(--gw-input-bg)] border border-[var(--gw-border)] p-2.5">
                <span className="font-semibold text-[var(--gw-ink)] block">Emergency Helplines</span>
                <span>112 (All-in-One) • 100 (Police) • 108 (Ambulance)</span>
              </div>
              <div className="rounded-lg bg-[var(--gw-input-bg)] border border-[var(--gw-border)] p-2.5">
                <span className="font-semibold text-[var(--gw-ink)] block">
                  Travel Crew ({members.length})
                </span>
                <span>{members.map((m) => m.name).join(', ') || 'Solo traveler'}</span>
              </div>
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
};
