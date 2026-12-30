import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import {
  ArrowLeft,
  BedDouble,
  Bot,
  Briefcase,
  Cake,
  Calendar,
  CalendarRange,
  Check,
  ChevronDown,
  CloudSun,
  Compass,
  Copy,
  Edit3,
  FileText,
  GraduationCap,
  Heart,
  Home,
  LayoutGrid,
  MapPin,
  Mountain,
  Radio,
  Receipt,
  ShieldAlert,
  Sparkles,
  Trash2,
  Trees,
  User,
  Users,
  Wallet,
} from 'lucide-react';
import { AppLayout } from '../components/layout/AppLayout';
import { AiAssistantTab } from '../components/trip/AiAssistantTab';
import { AiPlannerTab } from '../components/trip/AiPlannerTab';
import { BudgetTab } from '../components/trip/BudgetTab';
import { CollaborationTab } from '../components/trip/CollaborationTab';
import { DynamicWorkspaceOverview } from '../components/trip/DynamicWorkspaceOverview';
import { ExpensesTab } from '../components/trip/ExpensesTab';
import { HotelsTab } from '../components/trip/HotelsTab';
import { ItineraryTab } from '../components/trip/ItineraryTab';
import { LiveTripTab } from '../components/trip/LiveTripTab';
import { PlacesTab } from '../components/trip/PlacesTab';
import { ReportTab } from '../components/trip/ReportTab';
import { WeatherTab } from '../components/trip/WeatherTab';
import {
  Badge,
  Button,
  Card,
  EmptyState,
  Input,
  Modal,
  Select,
  Spinner,
  Textarea,
  type BadgeVariant,
} from '../components/ui';
import { PageTransition, TabPanelMotion } from '../components/ui/motion';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { calculateEqualSplits } from '../lib/calculations';
import * as dataService from '../services/dataService';
import {
  buildContextualAiAssistant,
  resolveWorkspaceContext,
} from '../services/workspaceAssistant';
import {
  TRIP_PURPOSES,
  type BudgetCategoryType,
  type Expense,
  type InviteStatus,
  type ItineraryActivity,
  type MemberRole,
  type PollCategory,
  type PollStatus,
  type SavedHotel,
  type SavedPlace,
  type TripItinerary,
  type TripMember,
  type TripPurpose,
  type TripStatus,
} from '../types';

type TabKey =
  | 'overview'
  | 'live'
  | 'ai-planner'
  | 'collaboration'
  | 'budget'
  | 'ai-assistant'
  | 'places'
  | 'hotels'
  | 'itinerary'
  | 'expenses'
  | 'weather'
  | 'report';

const PRIMARY_TABS: {
  key: TabKey;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  { key: 'overview', label: 'Overview', icon: LayoutGrid },
  { key: 'live', label: 'Live Mode', icon: Radio },
  { key: 'ai-planner', label: 'Trip Planner', icon: Sparkles },
  { key: 'collaboration', label: 'Members', icon: Users },
  { key: 'budget', label: 'Budget', icon: Wallet },
  { key: 'ai-assistant', label: 'AI Assistant', icon: Bot },
];

const MORE_TABS: {
  key: TabKey;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  { key: 'places', label: 'Places & Food', icon: Compass },
  { key: 'hotels', label: 'Hotels', icon: BedDouble },
  { key: 'itinerary', label: 'Itinerary', icon: CalendarRange },
  { key: 'expenses', label: 'Expenses', icon: Receipt },
  { key: 'weather', label: 'Weather', icon: CloudSun },
  { key: 'report', label: 'Report & PDF', icon: FileText },
];

const PURPOSE_ICONS: Record<TripPurpose, React.ComponentType<{ className?: string }>> = {
  'Friends Trip': Users,
  'Family Vacation': Home,
  'Couple Trip': Heart,
  'Solo Travel': User,
  Adventure: Mountain,
  'Nature Exploration': Trees,
  'Religious Trip': Sparkles,
  'Educational Trip': GraduationCap,
  'Birthday Celebration': Cake,
  'Corporate Outing': Briefcase,
};

function getStatusBadge(status: TripStatus): { label: string; variant: BadgeVariant } {
  switch (status) {
    case 'active':
      return { label: 'Live Now', variant: 'success' };
    case 'confirmed':
      return { label: 'Confirmed', variant: 'success' };
    case 'completed':
      return { label: 'Completed', variant: 'default' };
    default:
      return { label: 'Planning', variant: 'accent' };
  }
}

export const TripDetailPage: React.FC = () => {
  const { tripId } = useParams<{ tripId: string }>();
  const { user } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const prefersReduced = useReducedMotion();

  const [bundle, setBundle] = useState<dataService.TripBundle | null>(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<TabKey>('overview');
  const [moreOpen, setMoreOpen] = useState(false);
  const [copiedCode, setCopiedCode] = useState(false);
  const hydratedTripsRef = useRef<Set<string>>(new Set());
  const moreMenuRef = useRef<HTMLDivElement | null>(null);

  const navigateToTab = useCallback((rawTab: string) => {
    const normalized = rawTab === 'members' ? 'collaboration' : rawTab;
    setActiveTab(normalized as TabKey);
    setMoreOpen(false);
  }, []);

  useEffect(() => {
    if (!moreOpen) return;
    const handlePointerDown = (e: MouseEvent) => {
      if (moreMenuRef.current && !moreMenuRef.current.contains(e.target as Node)) {
        setMoreOpen(false);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMoreOpen(false);
    };
    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [moreOpen]);

  // Edit Trip Modal
  const [editOpen, setEditOpen] = useState(false);
  const [editSaving, setEditSaving] = useState(false);
  const [editForm, setEditForm] = useState({
    title: '',
    startingPoint: '',
    destination: '',
    purpose: 'Friends Trip',
    startDate: '',
    endDate: '',
    totalBudget: '',
    currency: 'INR',
    status: 'planning' as TripStatus,
    notes: '',
  });

  // Delete Trip Confirmation Modal
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const loadBundle = useCallback(async () => {
    if (!tripId || !user) return;
    try {
      const data = await dataService.getTripBundle(tripId, user.id);
      setBundle(data);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to load trip.', 'error');
      setBundle(null);
    } finally {
      setLoading(false);
    }
  }, [tripId, user, showToast]);

  useEffect(() => {
    setLoading(true);
    void loadBundle();
  }, [loadBundle]);

  const workspaceContext = useMemo(() => {
    if (!bundle) return null;
    return resolveWorkspaceContext({
      trip: bundle.trip,
      members: bundle.members,
      budgetCategories: bundle.budgetCategories,
      savedPlaces: bundle.savedPlaces,
      savedHotels: bundle.savedHotels,
      itinerary: bundle.itinerary,
    });
  }, [bundle]);

  useEffect(() => {
    if (!bundle || !workspaceContext || !user) return;
    if (workspaceContext.journeyType === 'standard') return;
    if (hydratedTripsRef.current.has(bundle.trip.id)) return;

    hydratedTripsRef.current.add(bundle.trip.id);

    const hydrateTrip = async () => {
      let didHydrate = false;

      if (bundle.members.length < workspaceContext.travelersCount) {
        for (
          let idx = bundle.members.length + 1;
          idx <= workspaceContext.travelersCount;
          idx += 1
        ) {
          try {
            await dataService.inviteMember(
              bundle.trip.id,
              {
                name: `Traveler ${idx}`,
                email: `traveler${idx}.${bundle.trip.id.slice(-4)}@weekora.local`,
                role: 'member',
              },
              user.id
            );
            didHydrate = true;
          } catch {
            // Skip if member email already exists
          }
        }
      }

      if (!bundle.itinerary) {
        const assistant = buildContextualAiAssistant(workspaceContext);
        if (assistant.suggestedItineraryDays.length > 0) {
          const mappedDays = assistant.suggestedItineraryDays.map((day) => ({
            dayNumber: day.dayNumber,
            date: day.date,
            theme: day.title,
            routeSummary: day.destination,
            activities: day.activities.map((act, idx) => ({
              id: `act-${bundle.trip.id}-d${day.dayNumber}-${idx + 1}`,
              time: act.time,
              title: act.title,
              description: act.description,
              location: day.destination,
              estimatedCost: 0,
              category: act.category,
            })),
          }));

          await dataService.saveItinerary({
            id: `itin-${bundle.trip.id}`,
            tripId: bundle.trip.id,
            status: 'draft',
            source: 'demo',
            preferences: {
              pace: 'balanced',
              interests: workspaceContext.unplannedOnboarding?.interests ?? [],
              notes: 'Auto-populated from onboarding preferences',
            },
            days: mappedDays,
            tips: assistant.travelTips.map((t) => t.detail),
            estimatedTotalCost: assistant.budgetInsights.estimatedTotal,
            generatedAt: new Date().toISOString(),
          });
          didHydrate = true;
        }
      }

      if (didHydrate) {
        await loadBundle();
      }
    };

    void hydrateTrip();
  }, [bundle, workspaceContext, user, loadBundle]);

  const isOrganizer = useMemo(() => {
    if (!bundle || !user) return false;
    if (bundle.trip.organizerId === user.id) return true;
    return bundle.members.some(
      (m) =>
        (m.userId === user.id || m.email.toLowerCase() === user.email.toLowerCase()) &&
        m.role === 'organizer'
    );
  }, [bundle, user]);

  const openEditModal = () => {
    if (!bundle) return;
    const t = bundle.trip;
    setEditForm({
      title: t.title,
      startingPoint: t.startingPoint,
      destination: t.destination,
      purpose: t.purpose,
      startDate: t.startDate,
      endDate: t.endDate,
      totalBudget: String(t.totalBudget),
      currency: t.currency,
      status: t.status,
      notes: t.notes ?? '',
    });
    setEditOpen(true);
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!bundle) return;
    if (editForm.endDate < editForm.startDate) {
      showToast('End date must be on or after start date.', 'error');
      return;
    }
    const numBudget = Number(editForm.totalBudget);
    if (!Number.isFinite(numBudget) || numBudget <= 0) {
      showToast('Total budget must be greater than 0.', 'error');
      return;
    }
    setEditSaving(true);
    try {
      await dataService.updateTrip(bundle.trip.id, {
        title: editForm.title,
        startingPoint: editForm.startingPoint,
        destination: editForm.destination,
        purpose: editForm.purpose,
        startDate: editForm.startDate,
        endDate: editForm.endDate,
        totalBudget: numBudget,
        currency: editForm.currency,
        status: editForm.status,
        notes: editForm.notes,
      });
      await loadBundle();
      setEditOpen(false);
      showToast('Trip details updated.', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to update trip.', 'error');
    } finally {
      setEditSaving(false);
    }
  };

  const handleDeleteTrip = async () => {
    if (!bundle) return;
    setDeleting(true);
    try {
      await dataService.deleteTrip(bundle.trip.id);
      showToast(`Deleted "${bundle.trip.title}".`, 'info');
      navigate('/dashboard');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to delete trip.', 'error');
      setDeleting(false);
    }
  };

  const handleCopyInviteCode = async () => {
    if (!bundle) return;
    try {
      await navigator.clipboard.writeText(bundle.trip.inviteCode);
      setCopiedCode(true);
      showToast(`Copied invite code ${bundle.trip.inviteCode}`, 'success');
      window.setTimeout(() => setCopiedCode(false), 2000);
    } catch {
      showToast(`Invite code: ${bundle.trip.inviteCode}`, 'info');
    }
  };

  /* -------------------- Child Tab Mutation Handlers -------------------- */

  const handleAddPlace = async (place: Omit<SavedPlace, 'id' | 'createdAt'>) => {
    await dataService.addSavedPlace(place);
    await loadBundle();
    showToast(`Shortlisted "${place.name}".`, 'success');
  };

  const handleRemovePlace = async (placeId: string) => {
    await dataService.removeSavedPlace(placeId);
    await loadBundle();
    showToast('Removed place from shortlist.', 'info');
  };

  const handleAddHotel = async (hotel: Omit<SavedHotel, 'id' | 'createdAt'>) => {
    await dataService.addSavedHotel(hotel);
    await loadBundle();
    showToast(`Shortlisted "${hotel.name}".`, 'success');
  };

  const handleRemoveHotel = async (hotelId: string) => {
    await dataService.removeSavedHotel(hotelId);
    await loadBundle();
    showToast('Removed hotel from shortlist.', 'info');
  };

  const handleSaveItinerary = async (itinerary: TripItinerary) => {
    await dataService.saveItinerary(itinerary);
    await loadBundle();
    showToast('Itinerary saved.', 'success');
  };

  const handleConfirmItinerary = async (itinerary: TripItinerary) => {
    if (!user) return;
    await dataService.confirmItinerary(itinerary, user.id);
    await loadBundle();
    showToast('Final itinerary confirmed!', 'success');
  };

  const handleAddActivityToItinerary = async (activity: {
    title: string;
    description: string;
    location?: string;
    estimatedCost: number;
    category: BudgetCategoryType;
  }) => {
    if (!bundle) return;
    const newAct: ItineraryActivity = {
      id: `act-ai-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      time: '11:00',
      title: activity.title,
      description: activity.description,
      location: activity.location || bundle.trip.destination,
      estimatedCost: Math.max(0, activity.estimatedCost),
      category: activity.category,
    };

    const existing = bundle.itinerary;
    const updatedItinerary: TripItinerary = existing
      ? {
          ...existing,
          days:
            existing.days.length > 0
              ? existing.days.map((day, idx) =>
                  idx === 0
                    ? { ...day, activities: [...day.activities, newAct] }
                    : day
                )
              : [
                  {
                    dayNumber: 1,
                    date: bundle.trip.startDate,
                    theme: `${bundle.trip.destination} Highlights`,
                    activities: [newAct],
                  },
                ],
          estimatedTotalCost: existing.estimatedTotalCost + newAct.estimatedCost,
        }
      : {
          id: `itin-${bundle.trip.id}`,
          tripId: bundle.trip.id,
          status: 'draft',
          source: 'demo',
          preferences: {
            pace: 'balanced',
            interests: workspaceContext?.unplannedOnboarding?.interests ?? [],
          },
          days: [
            {
              dayNumber: 1,
              date: bundle.trip.startDate,
              theme: `${bundle.trip.destination} Highlights`,
              activities: [newAct],
            },
          ],
          tips: [],
          estimatedTotalCost: newAct.estimatedCost,
          generatedAt: new Date().toISOString(),
        };

    await dataService.saveItinerary(updatedItinerary);
    await loadBundle();
    showToast(`Added "${activity.title}" to Day 1 of your itinerary!`, 'success');
  };

  const handleUpdateTotalBudget = async (totalBudget: number) => {
    if (!bundle) return;
    await dataService.updateTrip(bundle.trip.id, { totalBudget });
    await loadBundle();
    showToast('Total trip budget updated.', 'success');
  };

  const handleSaveBudgetCategories = async (
    categories: { category: BudgetCategoryType; allocatedAmount: number }[]
  ) => {
    if (!bundle) return;
    await dataService.saveBudgetCategories(bundle.trip.id, categories, user?.id);
    await loadBundle();
    showToast('Category budget allocations saved.', 'success');
  };

  const handleUpdateMemberContribution = async (
    memberId: string,
    updates: Partial<
      Pick<
        TripMember,
        'contributionMode' | 'pledgedAmount' | 'paidAmount' | 'paymentMethod' | 'paymentNote'
      >
    >
  ) => {
    if (!bundle) return;
    await dataService.updateMemberContribution(bundle.trip.id, memberId, updates, user?.id);
    await loadBundle();
    showToast('Member contribution updated.', 'success');
  };

  const handleInviteMember = async (member: {
    name: string;
    email: string;
    role: MemberRole;
    avatarUrl?: string;
  }) => {
    if (!bundle || !user) return;
    await dataService.inviteMember(bundle.trip.id, member, user.id);
    await loadBundle();
    showToast(`Invited ${member.name} to the trip.`, 'success');
  };

  const handleRemoveMember = async (memberId: string) => {
    if (!bundle) return;
    await dataService.removeMember(bundle.trip.id, memberId);
    await loadBundle();
    showToast('Member removed from trip.', 'info');
  };

  const handleUpdateMemberStatus = async (memberId: string, status: InviteStatus) => {
    if (!bundle) return;
    await dataService.updateMemberStatus(bundle.trip.id, memberId, status);
    await loadBundle();
    showToast(`Member status set to ${status}.`, 'success');
  };

  const handleCreatePoll = async (poll: {
    title: string;
    category: PollCategory;
    options: { label: string; description?: string }[];
  }) => {
    if (!bundle || !user) return;
    await dataService.createPoll(bundle.trip.id, poll, user.id);
    await loadBundle();
    showToast('Group poll created!', 'success');
  };

  const handleVotePoll = async (pollId: string, optionId: string) => {
    if (!bundle || !user) return;
    await dataService.votePoll(bundle.trip.id, pollId, optionId, user.id);
    await loadBundle();
    showToast('Vote recorded.', 'success');
  };

  const handleTogglePollStatus = async (pollId: string, status: PollStatus) => {
    if (!bundle) return;
    await dataService.togglePollStatus(bundle.trip.id, pollId, status);
    await loadBundle();
    showToast(`Poll ${status === 'closed' ? 'closed' : 'reopened'}.`, 'info');
  };

  const handleAddExpense = async (expense: Omit<Expense, 'id' | 'createdAt'>) => {
    if (!user) return;
    await dataService.addExpense(expense, user.id);
    await loadBundle();
    showToast('Expense recorded and split updated.', 'success');
  };

  const handleLogActivityExpense = async (
    activity: ItineraryActivity,
    dayNumber: number
  ) => {
    if (!bundle || !user || activity.estimatedCost <= 0) return;
    const payer =
      bundle.members.find(
        (m) =>
          m.userId === user.id ||
          m.email.toLowerCase() === user.email.toLowerCase()
      ) ??
      bundle.members.find((m) => m.role === 'organizer') ??
      bundle.members[0];

    await handleAddExpense({
      tripId: bundle.trip.id,
      description: `Day ${dayNumber}: ${activity.title}`,
      amount: activity.estimatedCost,
      category: activity.category,
      date: bundle.trip.startDate || new Date().toISOString().slice(0, 10),
      paidByMemberId: payer?.id ?? user.id,
      paidByName: payer?.name ?? user.fullName,
      paymentMethod: 'UPI',
      splitType: 'equal',
      splits: calculateEqualSplits(activity.estimatedCost, bundle.members),
      settled: false,
    });
  };

  const handleDeleteExpense = async (expenseId: string) => {
    if (!bundle) return;
    await dataService.deleteExpense(bundle.trip.id, expenseId);
    await loadBundle();
    showToast('Expense deleted.', 'info');
  };

  const handleToggleExpenseSettled = async (expenseId: string, settled: boolean) => {
    if (!bundle) return;
    await dataService.toggleExpenseSettled(bundle.trip.id, expenseId, settled);
    await loadBundle();
    showToast(settled ? 'Expense marked as settled.' : 'Expense marked as unsettled.', 'info');
  };

  const handleUpdateTripStatus = async (status: TripStatus) => {
    if (!bundle) return;
    await dataService.updateTrip(bundle.trip.id, { status });
    await loadBundle();
    showToast(`Trip status updated to ${status}.`, 'success');
  };

  if (loading) {
    return (
      <AppLayout title="Loading Trip...">
        <div className="py-24 flex justify-center">
          <Spinner size="lg" label="Loading trip workspace..." />
        </div>
      </AppLayout>
    );
  }

  if (!bundle || !user) {
    return (
      <AppLayout title="Trip Not Found">
        <PageTransition className="max-w-lg mx-auto py-12">
          <EmptyState
            icon={<ShieldAlert className="h-6 w-6" />}
            title="Trip Not Found or Access Restricted"
            description="This trip either does not exist or you are not listed as an organizer or member. Ask the organizer for the invite code to join."
            action={
              <Link to="/dashboard">
                <Button leftIcon={<ArrowLeft className="h-4 w-4" />}>
                  Back to Dashboard
                </Button>
              </Link>
            }
          />
        </PageTransition>
      </AppLayout>
    );
  }

  const { trip, members, budgetCategories, savedPlaces, savedHotels, itinerary, polls, expenses } =
    bundle;
  const statusBadge = getStatusBadge(trip.status);
  const activeMoreTab = MORE_TABS.find((t) => t.key === activeTab);

  return (
    <AppLayout title={trip.title}>
      <PageTransition className="space-y-5">
        {/* Minimal Compact Trip Header */}
        <motion.div
          initial={prefersReduced ? { opacity: 1 } : { opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={
            prefersReduced
              ? { duration: 0 }
              : { duration: 0.34, ease: [0.22, 1, 0.36, 1] }
          }
        >
          <Card padding="md" className="px-5 py-4">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
              <div className="space-y-2 min-w-0">
                <Link
                  to="/dashboard"
                  className="inline-flex items-center gap-1 text-xs font-medium text-[var(--gw-muted)] hover:text-[var(--gw-accent)]"
                >
                  <ArrowLeft className="h-3.5 w-3.5" />
                  Back to Dashboard
                </Link>

                <div className="flex flex-wrap items-center gap-2.5">
                  <h2 className="text-xl sm:text-2xl font-bold text-[var(--gw-ink)] font-display truncate">
                    {trip.title}
                  </h2>
                  <Badge variant={statusBadge.variant}>{statusBadge.label}</Badge>
                </div>

                <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs sm:text-sm text-[var(--gw-muted)]">
                  <span className="inline-flex items-center gap-1.5">
                    <MapPin className="h-3.5 w-3.5 text-[var(--gw-accent)] shrink-0" />
                    <span>
                      {trip.startingPoint} →{' '}
                      <strong className="font-semibold text-[var(--gw-ink)]">{trip.destination}</strong>
                    </span>
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <Calendar className="h-3.5 w-3.5 text-[var(--gw-subtle)] shrink-0" />
                    {trip.startDate} – {trip.endDate}
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <Users className="h-3.5 w-3.5 text-[var(--gw-subtle)] shrink-0" />
                    {members.length} {members.length === 1 ? 'Traveler' : 'Travelers'}
                  </span>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <motion.div whileTap={prefersReduced ? undefined : { scale: 0.96 }}>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={handleCopyInviteCode}
                    leftIcon={
                      <AnimatePresence mode="wait" initial={false}>
                        {copiedCode ? (
                          <motion.span
                            key="check"
                            initial={prefersReduced ? { opacity: 1 } : { scale: 0.6, opacity: 0 }}
                            animate={{ scale: 1, opacity: 1 }}
                            exit={prefersReduced ? { opacity: 0 } : { scale: 0.6, opacity: 0 }}
                            transition={{ duration: 0.16 }}
                            className="inline-flex"
                          >
                            <Check className="h-3.5 w-3.5 text-emerald-500" />
                          </motion.span>
                        ) : (
                          <motion.span
                            key="copy"
                            initial={prefersReduced ? { opacity: 1 } : { scale: 0.6, opacity: 0 }}
                            animate={{ scale: 1, opacity: 1 }}
                            exit={prefersReduced ? { opacity: 0 } : { scale: 0.6, opacity: 0 }}
                            transition={{ duration: 0.16 }}
                            className="inline-flex"
                          >
                            <Copy className="h-3.5 w-3.5" />
                          </motion.span>
                        )}
                      </AnimatePresence>
                    }
                  >
                    {copiedCode ? (
                      <span className="text-emerald-600 font-semibold">Copied!</span>
                    ) : (
                      <span className="font-mono font-semibold">{trip.inviteCode}</span>
                    )}
                  </Button>
                </motion.div>

                <motion.div whileTap={prefersReduced ? undefined : { scale: 0.96 }}>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={openEditModal}
                    leftIcon={<Edit3 className="h-3.5 w-3.5" />}
                  >
                    Edit Trip
                  </Button>
                </motion.div>

                <motion.div whileTap={prefersReduced ? undefined : { scale: 0.96 }}>
                  <Button
                    variant={trip.status === 'active' ? 'primary' : 'outline'}
                    size="sm"
                    onClick={() => {
                      const nextStatus = trip.status === 'active' ? 'confirmed' : 'active';
                      void handleUpdateTripStatus(nextStatus);
                      if (nextStatus === 'active') setActiveTab('live');
                    }}
                    leftIcon={<Radio className="h-3.5 w-3.5" />}
                  >
                    {trip.status === 'active' ? 'Live Now' : 'Go Live'}
                  </Button>
                </motion.div>

                {isOrganizer && (
                  <motion.div whileTap={prefersReduced ? undefined : { scale: 0.96 }}>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => setDeleteOpen(true)}
                      leftIcon={<Trash2 className="h-3.5 w-3.5" />}
                      className="text-rose-600 hover:bg-rose-50 hover:text-rose-700"
                    >
                      Delete
                    </Button>
                  </motion.div>
                )}
              </div>
            </div>
          </Card>
        </motion.div>

        {/* Compact Single Navigation with More ▾ Overflow */}
        <div className="flex items-center justify-between gap-2">
          <nav
            className="flex flex-wrap items-center gap-1 gw-panel rounded-2xl p-1.5 w-full sm:w-auto"
            aria-label="Trip sections"
          >
            {PRIMARY_TABS.map((tab) => {
              const Icon = tab.icon;
              const active = activeTab === tab.key;
              return (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => {
                    setActiveTab(tab.key);
                    setMoreOpen(false);
                  }}
                  className={`relative inline-flex items-center gap-1.5 rounded-xl px-3 sm:px-3.5 py-2 text-xs sm:text-sm font-medium cursor-pointer whitespace-nowrap transition-colors ${
                    active
                      ? 'text-[var(--gw-accent-ink)]'
                      : 'text-[var(--gw-muted)] hover:text-[var(--gw-ink)] hover:bg-[var(--gw-input-bg)]'
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId="activeTripTab"
                      transition={
                        prefersReduced
                          ? { duration: 0 }
                          : { type: 'spring', stiffness: 420, damping: 32 }
                      }
                      className="absolute inset-0 rounded-xl bg-[var(--gw-accent)] shadow-sm"
                    />
                  )}
                  <Icon className="relative z-10 h-4 w-4" />
                  <span className="relative z-10">{tab.label}</span>
                </button>
              );
            })}

            {/* More ▾ Overflow Dropdown */}
            <div className="relative" ref={moreMenuRef}>
              <button
                type="button"
                onClick={() => setMoreOpen((prev) => !prev)}
                aria-expanded={moreOpen}
                aria-haspopup="menu"
                className={`relative inline-flex items-center gap-1.5 rounded-xl px-3 sm:px-3.5 py-2 text-xs sm:text-sm font-medium cursor-pointer whitespace-nowrap transition-colors ${
                  activeMoreTab
                    ? 'text-[var(--gw-accent-ink)]'
                    : 'text-[var(--gw-muted)] hover:text-[var(--gw-ink)] hover:bg-[var(--gw-input-bg)]'
                }`}
              >
                {activeMoreTab && (
                  <motion.span
                    layoutId="activeTripTab"
                    transition={
                      prefersReduced
                        ? { duration: 0 }
                        : { type: 'spring', stiffness: 420, damping: 32 }
                    }
                    className="absolute inset-0 rounded-xl bg-[var(--gw-accent)] shadow-sm"
                  />
                )}
                <span className="relative z-10">
                  {activeMoreTab ? `More · ${activeMoreTab.label}` : 'More'}
                </span>
                <ChevronDown
                  className={`relative z-10 h-3.5 w-3.5 transition-transform duration-200 ${
                    moreOpen ? 'rotate-180' : ''
                  }`}
                />
              </button>

              <AnimatePresence>
                {moreOpen && (
                  <motion.div
                    role="menu"
                    initial={
                      prefersReduced
                        ? { opacity: 1 }
                        : { opacity: 0, y: -6, scale: 0.96 }
                    }
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={
                      prefersReduced
                        ? { opacity: 0 }
                        : { opacity: 0, y: -6, scale: 0.96 }
                    }
                    transition={
                      prefersReduced
                        ? { duration: 0 }
                        : { type: 'spring', stiffness: 420, damping: 30 }
                    }
                    className="origin-top-right sm:origin-top-left absolute right-0 sm:left-0 sm:right-auto mt-2 w-52 glass-popover p-1.5 z-40"
                  >
                    {MORE_TABS.map((item) => {
                      const Icon = item.icon;
                      const isSelected = activeTab === item.key;
                      return (
                        <button
                          key={item.key}
                          type="button"
                          role="menuitem"
                          onClick={() => {
                            setActiveTab(item.key);
                            setMoreOpen(false);
                          }}
                          className={`w-full flex items-center justify-between gap-2 rounded-xl px-3 py-2 text-xs sm:text-sm font-medium cursor-pointer transition-colors ${
                            isSelected
                              ? 'bg-[var(--gw-accent)] text-[var(--gw-accent-ink)]'
                              : 'text-[var(--gw-ink)] hover:bg-[var(--gw-input-bg)]'
                          }`}
                        >
                          <span className="inline-flex items-center gap-2">
                            <Icon className="h-4 w-4 shrink-0" />
                            {item.label}
                          </span>
                          {isSelected && <Check className="h-3.5 w-3.5" />}
                        </button>
                      );
                    })}
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </nav>
        </div>

        {/* Active Tab Content wrapped in TabPanelMotion (One-at-a-Time Display) */}
        <TabPanelMotion tabKey={activeTab}>
          {activeTab === 'overview' && (
            <DynamicWorkspaceOverview
              trip={trip}
              members={members}
              budgetCategories={budgetCategories}
              savedPlaces={savedPlaces}
              savedHotels={savedHotels}
              itinerary={itinerary}
              expenses={expenses}
              onAddExpense={handleAddExpense}
              onNavigateTab={navigateToTab}
            />
          )}

          {activeTab === 'budget' && (
            <BudgetTab
              trip={trip}
              currentUser={user}
              isOrganizer={isOrganizer}
              budgetCategories={budgetCategories}
              members={members}
              expenses={expenses}
              workspaceContext={workspaceContext ?? undefined}
              onUpdateTotalBudget={handleUpdateTotalBudget}
              onSaveBudgetCategories={handleSaveBudgetCategories}
              onUpdateMemberContribution={handleUpdateMemberContribution}
            />
          )}

          {activeTab === 'collaboration' && (
            <CollaborationTab
              trip={trip}
              currentUser={user}
              isOrganizer={isOrganizer}
              members={members}
              polls={polls}
              workspaceContext={workspaceContext ?? undefined}
              onInviteMember={handleInviteMember}
              onRemoveMember={handleRemoveMember}
              onUpdateMemberStatus={handleUpdateMemberStatus}
              onCreatePoll={handleCreatePoll}
              onVotePoll={handleVotePoll}
              onTogglePollStatus={handleTogglePollStatus}
            />
          )}

          {activeTab === 'live' && (
            <LiveTripTab
              trip={trip}
              members={members}
              budgetCategories={budgetCategories}
              expenses={expenses}
              savedHotels={savedHotels}
              itinerary={itinerary}
              onUpdateItinerary={handleSaveItinerary}
              onUpdateTripStatus={handleUpdateTripStatus}
              onQuickAddExpense={async ({
                title,
                amount,
                category,
                paidByMemberId,
                paidByName,
              }) => {
                const payer = members.find((m) => m.id === paidByMemberId) ?? members[0];
                const splits = calculateEqualSplits(amount, members);
                await handleAddExpense({
                  tripId: trip.id,
                  description: title,
                  amount,
                  category,
                  paidByMemberId: payer?.id || user.id,
                  paidByName: paidByName || payer?.name || user.fullName,
                  paymentMethod: 'UPI / Cash',
                  date: new Date().toISOString().slice(0, 10),
                  splitType: 'equal',
                  splits,
                });
              }}
              onCreateQuickPoll={async (title, options) => {
                await handleCreatePoll({
                  title,
                  category: 'activity',
                  options: options.map((label) => ({ label })),
                });
              }}
              onNavigateTab={navigateToTab}
            />
          )}

          {activeTab === 'ai-assistant' && (
            <AiAssistantTab
              trip={trip}
              currentUser={user}
              members={members}
              budgetCategories={budgetCategories}
              savedPlaces={savedPlaces}
              savedHotels={savedHotels}
              itinerary={itinerary}
              workspaceContext={workspaceContext ?? undefined}
              onAddPlace={handleAddPlace}
              onAddHotel={handleAddHotel}
              onAddActivityToItinerary={handleAddActivityToItinerary}
              onNavigateTab={navigateToTab}
            />
          )}

          {activeTab === 'places' && (
            <PlacesTab
              trip={trip}
              currentUser={user}
              savedPlaces={savedPlaces}
              workspaceContext={workspaceContext ?? undefined}
              onAddPlace={handleAddPlace}
              onRemovePlace={handleRemovePlace}
            />
          )}

          {activeTab === 'hotels' && (
            <HotelsTab
              trip={trip}
              currentUser={user}
              membersCount={members.length}
              savedHotels={savedHotels}
              workspaceContext={workspaceContext ?? undefined}
              onAddHotel={handleAddHotel}
              onRemoveHotel={handleRemoveHotel}
            />
          )}

          {activeTab === 'ai-planner' && (
            <AiPlannerTab
              trip={trip}
              currentUser={user}
              membersCount={members.length}
              itinerary={itinerary}
              savedPlaces={savedPlaces}
              savedHotels={savedHotels}
              workspaceContext={workspaceContext ?? undefined}
              onSaveItinerary={handleSaveItinerary}
              onConfirmItinerary={handleConfirmItinerary}
              onGoToItinerary={() => setActiveTab('itinerary')}
            />
          )}

          {activeTab === 'itinerary' && (
            <ItineraryTab
              trip={trip}
              currentUser={user}
              itinerary={itinerary}
              expenses={expenses}
              workspaceContext={workspaceContext ?? undefined}
              onSaveItinerary={handleSaveItinerary}
              onConfirmItinerary={handleConfirmItinerary}
              onLogActivityExpense={handleLogActivityExpense}
              onGoToAiPlanner={() => setActiveTab('ai-planner')}
              onGoToExpenses={() => setActiveTab('expenses')}
            />
          )}

          {activeTab === 'expenses' && (
            <ExpensesTab
              trip={trip}
              currentUser={user}
              members={members}
              expenses={expenses}
              budgetCategories={budgetCategories}
              itinerary={itinerary}
              workspaceContext={workspaceContext ?? undefined}
              onAddExpense={handleAddExpense}
              onDeleteExpense={handleDeleteExpense}
              onToggleExpenseSettled={handleToggleExpenseSettled}
              onGoToItinerary={() => setActiveTab('itinerary')}
            />
          )}

          {activeTab === 'weather' && (
            <WeatherTab
              trip={trip}
              workspaceContext={workspaceContext ?? undefined}
            />
          )}

          {activeTab === 'report' && (
            <ReportTab
              trip={trip}
              members={members}
              budgetCategories={budgetCategories}
              expenses={expenses}
              itinerary={itinerary}
              savedPlaces={savedPlaces}
              savedHotels={savedHotels}
              polls={polls}
              workspaceContext={workspaceContext ?? undefined}
              onUpdateTripStatus={handleUpdateTripStatus}
            />
          )}
        </TabPanelMotion>
      </PageTransition>

      {/* Edit Trip Modal (with 10-Option Purpose Selector) */}
      <Modal
        open={editOpen}
        onClose={() => setEditOpen(false)}
        title="Edit Trip Details"
        size="lg"
        footer={
          <>
            <Button variant="outline" onClick={() => setEditOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" form="edit-trip-form" loading={editSaving}>
              Save Changes
            </Button>
          </>
        }
      >
        <form id="edit-trip-form" onSubmit={handleSaveEdit} className="space-y-4">
          <Input
            label="Trip Title"
            value={editForm.title}
            onChange={(e) => setEditForm((f) => ({ ...f, title: e.target.value }))}
            required
          />
          <div className="grid sm:grid-cols-2 gap-4">
            <Input
              label="Starting Point"
              value={editForm.startingPoint}
              onChange={(e) => setEditForm((f) => ({ ...f, startingPoint: e.target.value }))}
              required
            />
            <Input
              label="Destination"
              value={editForm.destination}
              onChange={(e) => setEditForm((f) => ({ ...f, destination: e.target.value }))}
              required
            />
          </div>

          <div className="space-y-2">
            <label className="block text-sm font-medium text-slate-700">Trip Purpose</label>
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-2">
              {TRIP_PURPOSES.map((purpose) => {
                const Icon = PURPOSE_ICONS[purpose];
                const selected = editForm.purpose === purpose;
                return (
                  <button
                    key={purpose}
                    type="button"
                    onClick={() => setEditForm((f) => ({ ...f, purpose }))}
                    className={`flex flex-col items-center justify-center gap-1.5 rounded-xl border px-2 py-2 text-center text-xs font-medium cursor-pointer transition-all ${
                      selected
                        ? 'border-[#0F5C5C] bg-teal-50 text-[#0F5C5C] ring-1 ring-[#0F5C5C]/25'
                        : 'border-[#E7E5E0] bg-white text-slate-600 hover:border-[#0D9488]/40'
                    }`}
                  >
                    <Icon className={`h-4 w-4 ${selected ? 'text-[#0F5C5C]' : 'text-slate-400'}`} />
                    <span className="leading-tight">{purpose}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid sm:grid-cols-2 gap-4">
            <Input
              label="Start Date"
              type="date"
              value={editForm.startDate}
              onChange={(e) => setEditForm((f) => ({ ...f, startDate: e.target.value }))}
              required
            />
            <Input
              label="End Date"
              type="date"
              value={editForm.endDate}
              min={editForm.startDate}
              onChange={(e) => setEditForm((f) => ({ ...f, endDate: e.target.value }))}
              required
            />
          </div>
          <div className="grid sm:grid-cols-2 gap-4">
            <Input
              label="Total Budget"
              type="number"
              min="1"
              value={editForm.totalBudget}
              onChange={(e) => setEditForm((f) => ({ ...f, totalBudget: e.target.value }))}
              required
            />
            <Select
              label="Status"
              value={editForm.status}
              onChange={(e) =>
                setEditForm((f) => ({ ...f, status: e.target.value as TripStatus }))
              }
              options={[
                { value: 'planning', label: 'Planning' },
                { value: 'confirmed', label: 'Confirmed' },
                { value: 'completed', label: 'Completed' },
              ]}
            />
          </div>
          <Textarea
            label="Notes"
            value={editForm.notes}
            onChange={(e) => setEditForm((f) => ({ ...f, notes: e.target.value }))}
            rows={2}
          />
        </form>
      </Modal>

      {/* Delete Confirmation Modal */}
      <Modal
        open={deleteOpen}
        onClose={() => setDeleteOpen(false)}
        title="Delete Trip?"
        description={`This will permanently remove "${trip.title}" along with its itinerary, polls, and expenses.`}
        size="sm"
        footer={
          <>
            <Button variant="outline" onClick={() => setDeleteOpen(false)}>
              Cancel
            </Button>
            <Button variant="danger" loading={deleting} onClick={handleDeleteTrip}>
              Delete Permanently
            </Button>
          </>
        }
      >
        <p className="text-sm text-slate-600">
          Are you sure you want to delete this trip? This action cannot be undone.
        </p>
      </Modal>
    </AppLayout>
  );
};
