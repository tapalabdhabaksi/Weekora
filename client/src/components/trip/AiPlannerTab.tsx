import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import {
  ArrowRight,
  Calendar,
  CheckCircle2,
  Clock,
  Compass,
  Lightbulb,
  Loader2,
  MapPin,
  Sparkles,
  Users,
  Wallet,
} from 'lucide-react';
import {
  BUDGET_CATEGORY_LABELS,
  TRIP_PURPOSES,
  type ItineraryPace,
  type SavedHotel,
  type SavedPlace,
  type Trip,
  type TripItinerary,
  type UserProfile,
} from '../../types';
import {
  generateAiItinerary,
  type GenerateItineraryResponse,
} from '../../services/apiClient';
import type { WorkspaceContext } from '../../services/workspaceAssistant';
import {
  AlertBanner,
  Badge,
  Button,
  Card,
  Input,
  Textarea,
} from '../ui';
import {
  AnimatedCounter,
  StaggerContainer,
  StaggerItem,
} from '../ui/motion';

export interface AiPlannerTabProps {
  trip: Trip;
  currentUser: UserProfile;
  membersCount: number;
  itinerary: TripItinerary | null;
  savedPlaces: SavedPlace[];
  savedHotels: SavedHotel[];
  onSaveItinerary: (itinerary: TripItinerary) => Promise<void>;
  onConfirmItinerary: (itinerary: TripItinerary) => Promise<void>;
  onGoToItinerary: () => void;
  workspaceContext?: WorkspaceContext;
}

const PREFERRED_ACTIVITY_OPTIONS = [
  'Sunrise Viewpoints',
  'Local Food & Cafes',
  'Monasteries & Heritage',
  'Tea Gardens & Nature',
  'Photography',
  'Trekking & Adventure',
  'Shopping & Markets',
  'Relaxation',
] as const;

const PACE_OPTIONS: Array<{ value: ItineraryPace; label: string; hint: string }> = [
  { value: 'relaxed', label: 'Relaxed', hint: 'Unhurried pace & cafe breaks' },
  { value: 'balanced', label: 'Balanced', hint: 'Top highlights + rest windows' },
  { value: 'packed', label: 'Packed', hint: 'Cover maximum spots per day' },
];

const GENERATION_STEPS = [
  'Analyzing route, dates & group size...',
  'Balancing budget across Transportation, Hotel, Food & Activities...',
  'Incorporating your shortlisted places & stays...',
  'Crafting day-by-day schedule & alternative ideas...',
] as const;

function formatCurrency(amount: number, currency: string): string {
  try {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: currency || 'INR',
      maximumFractionDigits: 0,
    }).format(amount);
  } catch {
    return `${currency || 'INR'} ${amount.toLocaleString()}`;
  }
}

function makeItineraryId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `itin-${Date.now()}-${Math.floor(Math.random() * 10000)}`;
}

export const AiPlannerTab: React.FC<AiPlannerTabProps> = ({
  trip,
  currentUser,
  membersCount,
  itinerary,
  savedPlaces,
  savedHotels,
  onSaveItinerary,
  onConfirmItinerary,
  onGoToItinerary,
  workspaceContext,
}) => {
  const prefersReduced = useReducedMotion();

  const syncedStart = workspaceContext?.startingLocation || trip.startingPoint;
  const syncedDest =
    workspaceContext && workspaceContext.destinations.length > 0
      ? workspaceContext.destinations.join(' → ')
      : trip.destination;
  const syncedMembers = workspaceContext?.travelersCount || membersCount || 4;
  const onboardingInterests = workspaceContext?.unplannedOnboarding?.interests ?? [];

  // Form inputs pre-filled from trip & onboarding context
  const [startingLocation, setStartingLocation] = useState(syncedStart);
  const [destination, setDestination] = useState(syncedDest);
  const [totalBudget, setTotalBudget] = useState(String(trip.totalBudget || 15000));
  const [groupMembers, setGroupMembers] = useState(String(Math.max(1, syncedMembers)));
  const [startDate, setStartDate] = useState(trip.startDate);
  const [endDate, setEndDate] = useState(trip.endDate);
  const [purpose, setPurpose] = useState<string>(trip.purpose || 'Friends Trip');
  const [pace, setPace] = useState<ItineraryPace>(itinerary?.preferences.pace ?? 'balanced');
  const [preferredActivities, setPreferredActivities] = useState<string[]>(
    onboardingInterests.length > 0
      ? onboardingInterests
      : itinerary?.preferences.interests.length
        ? itinerary.preferences.interests
        : ['Sunrise Viewpoints', 'Local Food & Cafes', 'Tea Gardens & Nature']
  );
  const [notes, setNotes] = useState(itinerary?.preferences.notes ?? '');

  // Generation & output state
  const [generating, setGenerating] = useState(false);
  const [genStepIndex, setGenStepIndex] = useState(0);
  const [saving, setSaving] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [generatedDraft, setGeneratedDraft] = useState<TripItinerary | null>(null);
  const [apiNotice, setApiNotice] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  useEffect(() => {
    setStartingLocation(syncedStart);
    setDestination(syncedDest);
    setTotalBudget(String(trip.totalBudget || 15000));
    setGroupMembers(String(Math.max(1, syncedMembers)));
    setStartDate(trip.startDate);
    setEndDate(trip.endDate);
    setPurpose(trip.purpose || 'Friends Trip');
    if (onboardingInterests.length > 0) {
      setPreferredActivities(onboardingInterests);
    }
    setGeneratedDraft(null);
  }, [trip.id, syncedStart, syncedDest, trip.totalBudget, trip.startDate, trip.endDate, trip.purpose, syncedMembers]);

  useEffect(() => {
    if (!generating) {
      setGenStepIndex(0);
      return;
    }
    setGenStepIndex(0);
    const timer = setInterval(() => {
      setGenStepIndex((prev) =>
        prev < GENERATION_STEPS.length - 1 ? prev + 1 : prev
      );
    }, 1000);
    return () => clearInterval(timer);
  }, [generating]);

  const toggleActivity = (item: string) => {
    setPreferredActivities((prev) =>
      prev.includes(item) ? prev.filter((x) => x !== item) : [...prev, item]
    );
  };

  const activePreview = generatedDraft ?? itinerary;

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!destination.trim() || !startDate.trim() || !endDate.trim()) {
      setErrorMsg('Destination, start date, and end date are required.');
      return;
    }

    setGenerating(true);
    setErrorMsg(null);
    setSuccessMsg(null);
    setApiNotice(null);

    try {
      const response: GenerateItineraryResponse = await generateAiItinerary({
        startingPoint: startingLocation.trim() || undefined,
        destination: destination.trim(),
        startDate,
        endDate,
        totalBudget: Number(totalBudget) || trip.totalBudget,
        currency: trip.currency || 'INR',
        purpose,
        membersCount: Math.max(1, Number(groupMembers) || membersCount || 4),
        pace,
        interests: preferredActivities,
        preferredActivities,
        notes: notes.trim() || undefined,
        savedPlaces: savedPlaces.map((p) => ({
          name: p.name,
          category: p.category,
          address: p.address,
        })),
        savedHotels: savedHotels.map((h) => ({
          name: h.name,
          pricePerNight: h.pricePerNight,
        })),
      });

      if (response.notice) {
        setApiNotice(response.notice);
      }

      const draft: TripItinerary = {
        id: itinerary?.id ?? makeItineraryId(),
        tripId: trip.id,
        status: 'draft',
        source: response.source,
        preferences: {
          pace,
          interests: preferredActivities,
          notes: notes.trim() || undefined,
        },
        days: response.days,
        tips: response.tips,
        estimatedTotalCost: response.estimatedTotalCost,
        costBreakdown: response.costBreakdown,
        alternativeActivities: response.alternativeActivities,
        generatedAt: response.generatedAt || new Date().toISOString(),
        confirmedAt: undefined,
      };

      setGeneratedDraft(draft);
      setSuccessMsg(
        'AI suggestion ready! Review the day-by-day plan and cost breakdown below, then save to Trip Itinerary or confirm.'
      );
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Failed to generate AI trip plan.'
      );
    } finally {
      setGenerating(false);
    }
  };

  const handleSaveAndEdit = async () => {
    if (!activePreview) return;
    setSaving(true);
    setErrorMsg(null);
    try {
      await onSaveItinerary(activePreview);
      setGeneratedDraft(null);
      onGoToItinerary();
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Failed to save itinerary.'
      );
    } finally {
      setSaving(false);
    }
  };

  const handleConfirmPlan = async () => {
    if (!activePreview) return;
    setConfirming(true);
    setErrorMsg(null);
    try {
      const confirmed: TripItinerary = {
        ...activePreview,
        status: 'confirmed',
        confirmedAt: new Date().toISOString(),
      };
      await onConfirmItinerary(confirmed);
      setGeneratedDraft(null);
      setSuccessMsg(
        `Final plan confirmed by ${currentUser.fullName || currentUser.email}!`
      );
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Failed to confirm itinerary.'
      );
    } finally {
      setConfirming(false);
    }
  };

  const breakdown = activePreview?.costBreakdown;

  return (
    <div className="space-y-6">
      {/* Explicit Transparency Notice */}
      <AlertBanner variant="info" title="AI-Generated Itinerary Disclaimer">
        AI-generated itineraries are suggestions. Verify opening hours, travel
        times, weather, and availability before treating them as confirmed
        information.
      </AlertBanner>

      {apiNotice && (
        <AlertBanner variant="warning" onDismiss={() => setApiNotice(null)}>
          {apiNotice}
        </AlertBanner>
      )}

      {errorMsg && (
        <AlertBanner
          variant="danger"
          title="AI Trip Planner Error"
          onDismiss={() => setErrorMsg(null)}
        >
          {errorMsg}
        </AlertBanner>
      )}

      {successMsg && (
        <AlertBanner variant="success" onDismiss={() => setSuccessMsg(null)}>
          {successMsg}
        </AlertBanner>
      )}

      {/* =================================================================== */}
      {/* AI Planner Input Form                                               */}
      {/* =================================================================== */}
      <Card padding="lg" className="space-y-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <Sparkles className="h-5 w-5 text-[#0F5C5C]" />
              <h2 className="text-base font-semibold text-slate-900 font-display">
                AI Trip Planner
              </h2>
            </div>
            <p className="mt-0.5 text-xs text-slate-500">
              Generate a personalized weekend plan factoring in your route, budget, group size, purpose, and {savedPlaces.length} shortlisted places / {savedHotels.length} hotels.
            </p>
          </div>
          {workspaceContext && workspaceContext.journeyType !== 'standard' && (
            <Badge variant={workspaceContext.journeyType === 'unplanned' ? 'accent' : 'primary'}>
              {workspaceContext.journeyType === 'unplanned'
                ? 'Synced from Unplanned Onboarding'
                : 'Synced from Planned Onboarding'}
            </Badge>
          )}
        </div>

        {/* Synced Onboarding Context Bar */}
        {workspaceContext && workspaceContext.journeyType !== 'standard' && (
          <div className="rounded-xl border border-teal-200/70 bg-teal-50/40 px-4 py-3 flex flex-wrap items-center gap-2 text-xs">
            <span className="font-semibold text-[#0F5C5C]">
              Onboarding Preferences:
            </span>
            {workspaceContext.unplannedOnboarding && (
              <>
                <Badge variant="primary" className="capitalize">
                  {workspaceContext.unplannedOnboarding.budgetTier} Budget
                </Badge>
                {workspaceContext.unplannedOnboarding.travelMethods.map((m) => (
                  <Badge key={m} variant="info">
                    {m}
                  </Badge>
                ))}
                {workspaceContext.unplannedOnboarding.interests.slice(0, 4).map((int) => (
                  <Badge key={int} variant="accent">
                    {int}
                  </Badge>
                ))}
              </>
            )}
            {workspaceContext.plannedOnboarding && (
              <>
                <Badge variant="primary">
                  {workspaceContext.travelersCount} Travelers
                  {workspaceContext.groupType ? ` (${workspaceContext.groupType})` : ''}
                </Badge>
                <Badge variant="accent">
                  {workspaceContext.plannedOnboarding.selectedPlaces.length} Places ·{' '}
                  {workspaceContext.plannedOnboarding.selectedHotels.length} Hotels
                </Badge>
              </>
            )}
          </div>
        )}

        <form onSubmit={(e) => void handleGenerate(e)} className="space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
            <Input
              label="Starting Location"
              value={startingLocation}
              onChange={(e) => setStartingLocation(e.target.value)}
              placeholder="e.g., Siliguri / NJP"
              leftIcon={<MapPin className="h-4 w-4" />}
            />
            <Input
              label="Destination"
              value={destination}
              onChange={(e) => setDestination(e.target.value)}
              placeholder="e.g., Darjeeling"
              leftIcon={<Compass className="h-4 w-4" />}
              required
            />
            <Input
              label={`Total Budget (${trip.currency || 'INR'})`}
              type="number"
              min={1000}
              step={500}
              value={totalBudget}
              onChange={(e) => setTotalBudget(e.target.value)}
              leftIcon={<Wallet className="h-4 w-4" />}
            />
            <Input
              label="Number of Members"
              type="number"
              min={1}
              max={50}
              value={groupMembers}
              onChange={(e) => setGroupMembers(e.target.value)}
              leftIcon={<Users className="h-4 w-4" />}
            />
            <Input
              label="Start Date"
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              required
            />
            <Input
              label="End Date"
              type="date"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              required
            />
          </div>

          {/* 10-Option Trip Purpose Selector */}
          <div className="space-y-2">
            <label className="block text-sm font-medium text-slate-700">
              Trip Purpose
            </label>
            <div className="flex flex-wrap gap-2">
              {TRIP_PURPOSES.map((p) => {
                const active = purpose === p;
                return (
                  <motion.button
                    key={p}
                    type="button"
                    whileTap={prefersReduced ? undefined : { scale: 0.95 }}
                    onClick={() => setPurpose(p)}
                    className={`rounded-full border px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                      active
                        ? 'border-[#0F5C5C] bg-[#0F5C5C] text-white shadow-xs'
                        : 'border-[#E2DFD7] bg-white text-slate-700 hover:bg-[#F7F6F2]'
                    }`}
                  >
                    {p}
                  </motion.button>
                );
              })}
            </div>
          </div>

          {/* Pace Selector */}
          <div className="space-y-2">
            <label className="block text-sm font-medium text-slate-700">
              Pace
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              {PACE_OPTIONS.map((option) => {
                const selected = pace === option.value;
                return (
                  <motion.button
                    key={option.value}
                    type="button"
                    whileTap={prefersReduced ? undefined : { scale: 0.98 }}
                    onClick={() => setPace(option.value)}
                    className={`rounded-xl border px-4 py-2.5 text-left transition-all cursor-pointer ${
                      selected
                        ? 'border-[#0F5C5C] bg-teal-50/60 ring-2 ring-[#0D9488]/20'
                        : 'border-[#E2DFD7] bg-white hover:bg-[#FAFAF8]'
                    }`}
                  >
                    <p
                      className={`text-sm font-semibold ${
                        selected ? 'text-[#0F5C5C]' : 'text-slate-900'
                      }`}
                    >
                      {option.label}
                    </p>
                    <p className="mt-0.5 text-xs text-slate-500">{option.hint}</p>
                  </motion.button>
                );
              })}
            </div>
          </div>

          {/* Preferred Activities Chips */}
          <div className="space-y-2">
            <label className="block text-sm font-medium text-slate-700">
              Preferred Activities
            </label>
            <div className="flex flex-wrap gap-2">
              {PREFERRED_ACTIVITY_OPTIONS.map((act) => {
                const active = preferredActivities.includes(act);
                return (
                  <motion.button
                    key={act}
                    type="button"
                    whileTap={prefersReduced ? undefined : { scale: 0.94 }}
                    onClick={() => toggleActivity(act)}
                    className={`rounded-full border px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                      active
                        ? 'border-[#D97706] bg-amber-50 text-amber-900'
                        : 'border-[#E2DFD7] bg-white text-slate-700 hover:bg-[#F7F6F2]'
                    }`}
                  >
                    {act}
                  </motion.button>
                );
              })}
            </div>
          </div>

          <Textarea
            label="Extra Preferences / Notes (optional)"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            rows={2}
            placeholder="e.g., Vegetarian dining, early morning Tiger Hill sunrise, scenic toy train ride..."
          />

          <div className="flex justify-end">
            <Button
              type="submit"
              size="lg"
              loading={generating}
              leftIcon={<Sparkles className="h-4 w-4" />}
            >
              {activePreview ? 'Regenerate AI Plan' : 'Generate AI Trip Plan'}
            </Button>
          </div>
        </form>
      </Card>

      {/* =================================================================== */}
      {/* Animated Multi-Step AI Generation Progress                          */}
      {/* =================================================================== */}
      <AnimatePresence>
        {generating && (
          <motion.div
            key="ai-planner-progress"
            initial={prefersReduced ? { opacity: 1 } : { opacity: 0, y: 10, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={prefersReduced ? { opacity: 0 } : { opacity: 0, y: -8, scale: 0.98 }}
            transition={{ duration: 0.24 }}
          >
            <Card padding="lg" className="border-[#0F5C5C]/30 bg-teal-50/30 space-y-4">
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#0F5C5C] text-white">
                    <Sparkles className="h-4 w-4 animate-pulse-soft" />
                  </div>
                  <div>
                    <h3 className="text-sm font-semibold text-slate-900 font-display">
                      Planning your {destination} {purpose.toLowerCase()}
                    </h3>
                    <AnimatePresence mode="wait">
                      <motion.p
                        key={genStepIndex}
                        initial={prefersReduced ? { opacity: 1 } : { opacity: 0, y: 4 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={prefersReduced ? { opacity: 1 } : { opacity: 0, y: -4 }}
                        transition={{ duration: 0.2 }}
                        className="text-xs text-[#0F5C5C] font-medium"
                      >
                        {GENERATION_STEPS[genStepIndex]}
                      </motion.p>
                    </AnimatePresence>
                  </div>
                </div>
                <Loader2 className="h-5 w-5 animate-spin text-[#0F5C5C]" />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2">
                {GENERATION_STEPS.map((step, idx) => {
                  const done = idx < genStepIndex;
                  const active = idx === genStepIndex;
                  return (
                    <div
                      key={step}
                      className={`rounded-lg border px-3 py-2 text-xs flex items-center gap-2 ${
                        done
                          ? 'border-emerald-200 bg-emerald-50/70 text-emerald-800'
                          : active
                            ? 'border-[#0F5C5C]/40 bg-white text-slate-900 font-medium shadow-xs'
                            : 'border-[#E7E5E0] bg-white/50 text-slate-400'
                      }`}
                    >
                      {done ? (
                        <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600 shrink-0" />
                      ) : active ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin text-[#0F5C5C] shrink-0" />
                      ) : (
                        <span className="h-2 w-2 rounded-full bg-slate-300 shrink-0 ml-0.5" />
                      )}
                      <span className="truncate">{step}</span>
                    </div>
                  );
                })}
              </div>
            </Card>
          </motion.div>
        )}
      </AnimatePresence>

      {/* =================================================================== */}
      {/* Generated Output Preview: Cost Breakdown, Schedule & Alternatives   */}
      {/* =================================================================== */}
      {activePreview && !generating && (
        <div className="space-y-5">
          {/* Action Bar */}
          <Card padding="lg" className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="text-base font-semibold text-slate-900 font-display">
                    Suggested Weekend Plan
                  </h3>
                  <Badge
                    variant={
                      generatedDraft
                        ? 'warning'
                        : activePreview.status === 'confirmed'
                          ? 'success'
                          : 'warning'
                    }
                  >
                    {generatedDraft
                      ? 'Unsaved AI Draft'
                      : activePreview.status === 'confirmed'
                        ? 'Confirmed Final Plan'
                        : 'Saved Draft'}
                  </Badge>
                  <Badge variant={activePreview.source === 'gemini' ? 'primary' : 'default'}>
                    {activePreview.source === 'gemini' ? 'Gemini AI' : 'Smart Demo'}
                  </Badge>
                </div>
                <p className="text-xs text-slate-500">
                  {activePreview.days.length}{' '}
                  {activePreview.days.length === 1 ? 'day' : 'days'} • Generated{' '}
                  {new Date(activePreview.generatedAt).toLocaleString()}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <Button
                  variant="outline"
                  loading={saving}
                  onClick={() => void handleSaveAndEdit()}
                  rightIcon={<ArrowRight className="h-4 w-4" />}
                >
                  Save &amp; Edit in Trip Itinerary
                </Button>
                <Button
                  variant="primary"
                  loading={confirming}
                  disabled={!generatedDraft && activePreview.status === 'confirmed'}
                  onClick={() => void handleConfirmPlan()}
                  leftIcon={<CheckCircle2 className="h-4 w-4" />}
                >
                  {!generatedDraft && activePreview.status === 'confirmed'
                    ? 'Plan Confirmed'
                    : 'Confirm Final Plan'}
                </Button>
              </div>
            </div>

            {/* Estimated Cost Breakdown Cards */}
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 pt-2">
              <div className="rounded-xl border border-[#0F5C5C]/30 bg-teal-50/40 p-3">
                <p className="text-[11px] font-medium text-[#0F5C5C]">
                  Total Estimated
                </p>
                <p className="mt-1 text-base font-bold text-slate-900">
                  <AnimatedCounter
                    value={activePreview.estimatedTotalCost}
                    formatter={(v) => formatCurrency(Math.round(v), trip.currency)}
                  />
                </p>
              </div>

              {breakdown && (
                <>
                  <div className="rounded-xl border border-[#E7E5E0] bg-[#FAFAF8] p-3">
                    <p className="text-[11px] font-medium text-slate-500">
                      {BUDGET_CATEGORY_LABELS.transport}
                    </p>
                    <p className="mt-1 text-sm font-bold text-slate-900">
                      <AnimatedCounter
                        value={breakdown.transport}
                        formatter={(v) => formatCurrency(Math.round(v), trip.currency)}
                      />
                    </p>
                  </div>
                  <div className="rounded-xl border border-[#E7E5E0] bg-[#FAFAF8] p-3">
                    <p className="text-[11px] font-medium text-slate-500">
                      {BUDGET_CATEGORY_LABELS.accommodation}
                    </p>
                    <p className="mt-1 text-sm font-bold text-slate-900">
                      <AnimatedCounter
                        value={breakdown.accommodation}
                        formatter={(v) => formatCurrency(Math.round(v), trip.currency)}
                      />
                    </p>
                  </div>
                  <div className="rounded-xl border border-[#E7E5E0] bg-[#FAFAF8] p-3">
                    <p className="text-[11px] font-medium text-slate-500">
                      {BUDGET_CATEGORY_LABELS.food}
                    </p>
                    <p className="mt-1 text-sm font-bold text-slate-900">
                      <AnimatedCounter
                        value={breakdown.food}
                        formatter={(v) => formatCurrency(Math.round(v), trip.currency)}
                      />
                    </p>
                  </div>
                  <div className="rounded-xl border border-[#E7E5E0] bg-[#FAFAF8] p-3">
                    <p className="text-[11px] font-medium text-slate-500">
                      {BUDGET_CATEGORY_LABELS.activities}
                    </p>
                    <p className="mt-1 text-sm font-bold text-slate-900">
                      <AnimatedCounter
                        value={breakdown.activities}
                        formatter={(v) => formatCurrency(Math.round(v), trip.currency)}
                      />
                    </p>
                  </div>
                  <div className="rounded-xl border border-[#E7E5E0] bg-[#FAFAF8] p-3">
                    <p className="text-[11px] font-medium text-slate-500">
                      {BUDGET_CATEGORY_LABELS.other}
                    </p>
                    <p className="mt-1 text-sm font-bold text-slate-900">
                      <AnimatedCounter
                        value={breakdown.emergency ?? 0}
                        formatter={(v) => formatCurrency(Math.round(v), trip.currency)}
                      />
                    </p>
                  </div>
                </>
              )}
            </div>
          </Card>

          {/* Day-by-Day Preview */}
          <StaggerContainer className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {activePreview.days.map((day) => (
              <StaggerItem key={`${day.dayNumber}-${day.date}`}>
                <Card padding="md" className="h-full space-y-3">
                  <div className="flex items-center justify-between gap-2 pb-2 border-b border-[#E7E5E0]">
                    <div>
                      <div className="flex items-center gap-2">
                        <Badge variant="primary">Day {day.dayNumber}</Badge>
                        <span className="text-xs text-slate-500 flex items-center gap-1">
                          <Calendar className="h-3 w-3" />
                          {day.date}
                        </span>
                      </div>
                      <h4 className="mt-1 text-sm font-semibold text-slate-900 font-display">
                        {day.theme}
                      </h4>
                    </div>
                  </div>

                  <ul className="space-y-2.5">
                    {day.activities.map((act) => (
                      <li
                        key={act.id}
                        className="rounded-xl border border-[#E7E5E0] bg-[#FAFAF8] px-3.5 py-2.5 space-y-1"
                      >
                        <div className="flex items-center justify-between gap-2 text-xs">
                          <span className="inline-flex items-center gap-1 font-semibold text-[#0F5C5C]">
                            <Clock className="h-3 w-3" />
                            {act.time}
                            {act.endTime ? ` – ${act.endTime}` : ''}
                          </span>
                          <span className="font-semibold text-slate-700">
                            {formatCurrency(act.estimatedCost || 0, trip.currency)}
                          </span>
                        </div>
                        <p className="text-sm font-semibold text-slate-900">
                          {act.title}
                        </p>
                        <p className="text-xs text-slate-600 line-clamp-2">
                          {act.description}
                        </p>
                      </li>
                    ))}
                  </ul>
                </Card>
              </StaggerItem>
            ))}
          </StaggerContainer>

          {/* Alternative Activities & Tips */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {activePreview.alternativeActivities &&
              activePreview.alternativeActivities.length > 0 && (
                <Card padding="lg" className="space-y-3">
                  <div className="flex items-center gap-2">
                    <Compass className="h-5 w-5 text-[#0F5C5C]" />
                    <h3 className="text-base font-semibold text-slate-900 font-display">
                      Alternative Activities &amp; Backup Ideas
                    </h3>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {activePreview.alternativeActivities.map((alt, idx) => (
                      <div
                        key={idx}
                        className="rounded-xl border border-[#E7E5E0] bg-[#FAFAF8] px-3.5 py-2.5 text-xs text-slate-700 font-medium"
                      >
                        {alt}
                      </div>
                    ))}
                  </div>
                </Card>
              )}

            {activePreview.tips.length > 0 && (
              <Card padding="lg" className="space-y-3">
                <div className="flex items-center gap-2">
                  <Lightbulb className="h-5 w-5 text-[#D97706]" />
                  <h3 className="text-base font-semibold text-slate-900 font-display">
                    Smart Planning Tips
                  </h3>
                </div>
                <ul className="space-y-2 text-sm text-slate-700">
                  {activePreview.tips.map((tip, idx) => (
                    <li key={idx} className="flex items-start gap-2.5">
                      <span className="mt-1.5 h-1.5 w-1.5 rounded-full bg-[#0F5C5C] shrink-0" />
                      <span>{tip}</span>
                    </li>
                  ))}
                </ul>
              </Card>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
