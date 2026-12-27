import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { motion, useReducedMotion } from 'framer-motion';
import {
  ArrowLeft,
  BedDouble,
  Briefcase,
  Cake,
  Calendar,
  CalendarRange,
  Check,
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
import { AiPlannerTab } from '../components/trip/AiPlannerTab';
import { BudgetTab } from '../components/trip/BudgetTab';
import { CollaborationTab } from '../components/trip/CollaborationTab';
import { ExpensesTab } from '../components/trip/ExpensesTab';
import { HotelsTab } from '../components/trip/HotelsTab';
import { ItineraryTab } from '../components/trip/ItineraryTab';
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
  ProgressBar,
  Select,
  Spinner,
  Textarea,
  type BadgeVariant,
} from '../components/ui';
import {
  AnimatedCounter,
  PageTransition,
  StaggerContainer,
  StaggerItem,
  TabPanelMotion,
} from '../components/ui/motion';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { calculateBudgetSummary } from '../lib/calculations';
import * as dataService from '../services/dataService';
import {
  TRIP_PURPOSES,
  type BudgetCategoryType,
  type Expense,
  type InviteStatus,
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
  | 'budget'
  | 'members'
  | 'places'
  | 'hotels'
  | 'ai-planner'
  | 'itinerary'
  | 'expenses'
  | 'weather'
  | 'report';

const TABS: { key: TabKey; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { key: 'overview', label: 'Overview', icon: LayoutGrid },
  { key: 'budget', label: 'Budget', icon: Wallet },
  { key: 'members', label: 'Members', icon: Users },
  { key: 'places', label: 'Places', icon: Compass },
  { key: 'hotels', label: 'Hotels', icon: BedDouble },
  { key: 'ai-planner', label: 'AI Planner', icon: Sparkles },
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

function getStatusBadge(status: TripStatus): { label: string; variant: BadgeVariant } {
  switch (status) {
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
  const [copiedCode, setCopiedCode] = useState(false);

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

  const isOrganizer = useMemo(() => {
    if (!bundle || !user) return false;
    if (bundle.trip.organizerId === user.id) return true;
    return bundle.members.some(
      (m) =>
        (m.userId === user.id || m.email.toLowerCase() === user.email.toLowerCase()) &&
        m.role === 'organizer'
    );
  }, [bundle, user]);

  const budgetSummary = useMemo(() => {
    if (!bundle) return null;
    return calculateBudgetSummary(
      bundle.trip.totalBudget,
      bundle.budgetCategories,
      bundle.expenses
    );
  }, [bundle]);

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
  const openPollsCount = polls.filter((p) => p.status === 'open').length;

  return (
    <AppLayout title={trip.title}>
      <PageTransition className="space-y-6">
        {/* Back link */}
        <Link
          to="/dashboard"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 hover:text-[#0F5C5C]"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          All Trips
        </Link>

        {/* Trip Header Card */}
        <Card padding="lg">
          <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-5">
            <div className="space-y-2.5">
              <div className="flex flex-wrap items-center gap-2">
                <Badge variant={statusBadge.variant}>{statusBadge.label}</Badge>
                <Badge variant="default">{trip.purpose}</Badge>
                {isOrganizer && <Badge variant="primary">Group Administrator</Badge>}
              </div>

              <h2 className="text-2xl sm:text-3xl font-bold text-slate-900 font-display">
                {trip.title}
              </h2>

              <div className="flex flex-wrap items-center gap-x-5 gap-y-1.5 text-sm text-slate-600">
                <span className="inline-flex items-center gap-1.5">
                  <MapPin className="h-4 w-4 text-[#0F5C5C]" />
                  {trip.startingPoint} →{' '}
                  <strong className="font-semibold text-slate-900">{trip.destination}</strong>
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Calendar className="h-4 w-4 text-slate-400" />
                  {trip.startDate} to {trip.endDate}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Users className="h-4 w-4 text-slate-400" />
                  {members.length} {members.length === 1 ? 'member' : 'members'}
                </span>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={handleCopyInviteCode}
                leftIcon={
                  copiedCode ? (
                    <Check className="h-3.5 w-3.5 text-emerald-600" />
                  ) : (
                    <Copy className="h-3.5 w-3.5" />
                  )
                }
              >
                {copiedCode ? (
                  <span className="text-emerald-700 font-semibold">Copied!</span>
                ) : (
                  <>
                    Code: <span className="font-mono font-semibold">{trip.inviteCode}</span>
                  </>
                )}
              </Button>

              <Button
                variant="outline"
                size="sm"
                onClick={openEditModal}
                leftIcon={<Edit3 className="h-3.5 w-3.5" />}
              >
                Edit Trip
              </Button>

              {isOrganizer && (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setDeleteOpen(true)}
                  leftIcon={<Trash2 className="h-3.5 w-3.5" />}
                  className="text-rose-600 hover:bg-rose-50 hover:text-rose-700"
                >
                  Delete
                </Button>
              )}
            </div>
          </div>
        </Card>

        {/* Scrollable 10-Module Pill Navigation with Sliding Active Pill */}
        <div className="overflow-x-auto pb-1">
          <nav
            className="inline-flex items-center gap-1 rounded-2xl bg-[#F4F2EC] p-1.5 min-w-max"
            aria-label="Trip modules"
          >
            {TABS.map((tab) => {
              const Icon = tab.icon;
              const active = activeTab === tab.key;
              return (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => setActiveTab(tab.key)}
                  className={`relative inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs sm:text-sm font-medium cursor-pointer whitespace-nowrap transition-colors ${
                    active ? 'text-[#0F5C5C]' : 'text-slate-600 hover:text-slate-900'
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
                      className="absolute inset-0 rounded-xl bg-white shadow-xs"
                    />
                  )}
                  <Icon className="relative z-10 h-4 w-4" />
                  <span className="relative z-10">{tab.label}</span>
                </button>
              );
            })}
          </nav>
        </div>

        {/* Active Tab Content wrapped in TabPanelMotion */}
        <TabPanelMotion tabKey={activeTab}>
          {activeTab === 'overview' && budgetSummary && (
            <div className="space-y-6">
              {/* Interactive Quick Stats with AnimatedCounter */}
              <StaggerContainer className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4" staggerDelay={0.05}>
                <StaggerItem>
                  <Card
                    interactive
                    padding="md"
                    onClick={() => setActiveTab('members')}
                    className="cursor-pointer"
                  >
                    <span className="text-xs font-medium text-slate-500">Group Size</span>
                    <p className="mt-1.5 text-2xl font-bold text-slate-900 font-display">
                      <AnimatedCounter value={members.length} />
                    </p>
                    <p className="mt-0.5 text-xs text-slate-500">
                      {members.filter((m) => m.inviteStatus === 'accepted').length} accepted •{' '}
                      {openPollsCount} open polls
                    </p>
                  </Card>
                </StaggerItem>

                <StaggerItem>
                  <Card
                    interactive
                    padding="md"
                    onClick={() => setActiveTab('budget')}
                    className="cursor-pointer"
                  >
                    <span className="text-xs font-medium text-slate-500">Budget Used</span>
                    <p className="mt-1.5 text-2xl font-bold text-slate-900 font-display">
                      <AnimatedCounter
                        value={budgetSummary.spentTotal}
                        formatter={(v) => formatCurrency(v, trip.currency)}
                      />
                    </p>
                    <div className="mt-2">
                      <ProgressBar
                        value={budgetSummary.spentTotal}
                        max={budgetSummary.totalBudget || 1}
                        size="sm"
                        variant={budgetSummary.isOverBudget ? 'danger' : 'primary'}
                      />
                    </div>
                  </Card>
                </StaggerItem>

                <StaggerItem>
                  <Card
                    interactive
                    padding="md"
                    onClick={() => setActiveTab('itinerary')}
                    className="cursor-pointer"
                  >
                    <span className="text-xs font-medium text-slate-500">Itinerary Status</span>
                    <p className="mt-1.5 text-xl font-bold text-slate-900 font-display capitalize">
                      {itinerary ? itinerary.status : 'Not Generated'}
                    </p>
                    <p className="mt-0.5 text-xs text-slate-500">
                      {itinerary ? `${itinerary.days.length} days planned` : 'Open AI Planner'}
                    </p>
                  </Card>
                </StaggerItem>

                <StaggerItem>
                  <Card
                    interactive
                    padding="md"
                    onClick={() => setActiveTab('expenses')}
                    className="cursor-pointer"
                  >
                    <span className="text-xs font-medium text-slate-500">Tracked Expenses</span>
                    <p className="mt-1.5 text-2xl font-bold text-slate-900 font-display">
                      <AnimatedCounter value={expenses.length} />
                    </p>
                    <p className="mt-0.5 text-xs text-slate-500">
                      {expenses.filter((e) => !e.settled).length} unsettled
                    </p>
                  </Card>
                </StaggerItem>
              </StaggerContainer>

              {/* Trip Notes + Quick Module Jumps */}
              <div className="grid lg:grid-cols-3 gap-5">
                <Card padding="lg" className="lg:col-span-2 space-y-4">
                  <h3 className="text-base font-semibold text-slate-900 font-display">
                    Trip Summary &amp; Notes
                  </h3>
                  <p className="text-sm text-slate-600 leading-relaxed">
                    {trip.notes ||
                      'No trip notes added yet. Click Edit Trip above to add departure instructions, packing checklists, or group guidelines.'}
                  </p>

                  <div className="grid sm:grid-cols-3 gap-3 pt-2">
                    <div className="rounded-xl bg-[#FAFAF8] border border-[#ECE9E1] p-3.5">
                      <p className="text-xs text-slate-500">Shortlisted Places</p>
                      <p className="mt-1 text-lg font-bold text-slate-900">
                        <AnimatedCounter value={savedPlaces.length} />
                      </p>
                    </div>
                    <div className="rounded-xl bg-[#FAFAF8] border border-[#ECE9E1] p-3.5">
                      <p className="text-xs text-slate-500">Shortlisted Hotels</p>
                      <p className="mt-1 text-lg font-bold text-slate-900">
                        <AnimatedCounter value={savedHotels.length} />
                      </p>
                    </div>
                    <div className="rounded-xl bg-[#FAFAF8] border border-[#ECE9E1] p-3.5">
                      <p className="text-xs text-slate-500">Planned Budget</p>
                      <p className="mt-1 text-lg font-bold text-[#0F5C5C]">
                        <AnimatedCounter
                          value={trip.totalBudget}
                          formatter={(v) => formatCurrency(v, trip.currency)}
                        />
                      </p>
                    </div>
                  </div>
                </Card>

                {/* Quick Jump Actions */}
                <Card padding="lg" className="space-y-3">
                  <h3 className="text-base font-semibold text-slate-900 font-display">
                    Jump to Module
                  </h3>
                  <div className="space-y-2">
                    {[
                      { key: 'places' as TabKey, label: 'Explore Tourist Places', icon: Compass, color: 'text-[#0F5C5C]' },
                      { key: 'hotels' as TabKey, label: 'Browse & Compare Hotels', icon: BedDouble, color: 'text-[#0F5C5C]' },
                      { key: 'ai-planner' as TabKey, label: 'AI Weekend Trip Planner', icon: Sparkles, color: 'text-[#D97706]' },
                      { key: 'weather' as TabKey, label: 'Check Weather & Alerts', icon: CloudSun, color: 'text-sky-600' },
                      { key: 'expenses' as TabKey, label: 'Split Expenses & Settle', icon: Receipt, color: 'text-emerald-600' },
                      { key: 'report' as TabKey, label: 'Export PDF Trip Report', icon: FileText, color: 'text-[#0F5C5C]' },
                    ].map((action) => {
                      const Icon = action.icon;
                      return (
                        <button
                          key={action.key}
                          type="button"
                          onClick={() => setActiveTab(action.key)}
                          className="w-full flex items-center justify-between rounded-xl border border-[#E7E5E0] px-3.5 py-2 text-sm font-medium text-slate-700 hover:bg-[#FAFAF8] hover:border-[#0D9488]/40 hover:-translate-y-[1px] active:scale-[0.99] cursor-pointer"
                        >
                          <span className="inline-flex items-center gap-2">
                            <Icon className={`h-4 w-4 ${action.color}`} />
                            {action.label}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </Card>
              </div>
            </div>
          )}

          {activeTab === 'budget' && (
            <BudgetTab
              trip={trip}
              currentUser={user}
              isOrganizer={isOrganizer}
              budgetCategories={budgetCategories}
              members={members}
              expenses={expenses}
              onUpdateTotalBudget={handleUpdateTotalBudget}
              onSaveBudgetCategories={handleSaveBudgetCategories}
              onUpdateMemberContribution={handleUpdateMemberContribution}
            />
          )}

          {activeTab === 'members' && (
            <CollaborationTab
              trip={trip}
              currentUser={user}
              isOrganizer={isOrganizer}
              members={members}
              polls={polls}
              onInviteMember={handleInviteMember}
              onRemoveMember={handleRemoveMember}
              onUpdateMemberStatus={handleUpdateMemberStatus}
              onCreatePoll={handleCreatePoll}
              onVotePoll={handleVotePoll}
              onTogglePollStatus={handleTogglePollStatus}
            />
          )}

          {activeTab === 'places' && (
            <PlacesTab
              trip={trip}
              currentUser={user}
              savedPlaces={savedPlaces}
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
              onSaveItinerary={handleSaveItinerary}
              onConfirmItinerary={handleConfirmItinerary}
              onGoToAiPlanner={() => setActiveTab('ai-planner')}
            />
          )}

          {activeTab === 'expenses' && (
            <ExpensesTab
              trip={trip}
              currentUser={user}
              members={members}
              expenses={expenses}
              budgetCategories={budgetCategories}
              onAddExpense={handleAddExpense}
              onDeleteExpense={handleDeleteExpense}
              onToggleExpenseSettled={handleToggleExpenseSettled}
            />
          )}

          {activeTab === 'weather' && <WeatherTab trip={trip} />}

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
