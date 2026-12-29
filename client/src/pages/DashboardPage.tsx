import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion, useReducedMotion } from 'framer-motion';
import {
  ArrowRight,
  BedDouble,
  Briefcase,
  Cake,
  Calendar,
  CheckCircle2,
  Clock,
  CloudSun,
  Compass,
  GraduationCap,
  Heart,
  Home,
  KeyRound,
  MapPin,
  Mountain,
  Plus,
  Search,
  Sparkles,
  Trees,
  User,
  Users,
  Wallet,
} from 'lucide-react';
import { AppLayout } from '../components/layout/AppLayout';
import {
  AlertBanner,
  Badge,
  Button,
  Card,
  EmptyState,
  Input,
  Modal,
  ProgressBar,
  Select,
  Textarea,
  type BadgeVariant,
} from '../components/ui';
import {
  AnimatedCounter,
  PageTransition,
  SkeletonCard,
  StaggerContainer,
  StaggerItem,
} from '../components/ui/motion';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import * as dataService from '../services/dataService';
import {
  formatOnboardingCurrency,
  getOnboardingSummary,
  type OnboardingCurrency,
  type OnboardingState,
} from '../services/onboardingData';
import {
  getActiveTripMode,
  getDestinationCatalogEntry,
  getUnplannedSummary,
  type UnplannedTripSummary,
} from '../services/unplannedData';
import { TRIP_PURPOSES, type Trip, type TripPurpose, type TripStatus } from '../types';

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

function formatDateRange(start: string, end: string): string {
  try {
    const s = new Date(`${start}T00:00:00`);
    const e = new Date(`${end}T00:00:00`);
    const opts: Intl.DateTimeFormatOptions = { day: 'numeric', month: 'short' };
    return `${s.toLocaleDateString('en-US', opts)} – ${e.toLocaleDateString('en-US', {
      ...opts,
      year: 'numeric',
    })}`;
  } catch {
    return `${start} – ${end}`;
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

const DEFAULT_NEW_TRIP = () => {
  const today = new Date();
  const satOffset = ((6 - today.getDay() + 7) % 7) || 7;
  const start = new Date(today);
  start.setDate(today.getDate() + satOffset);
  const end = new Date(start);
  end.setDate(start.getDate() + 1);
  return {
    title: '',
    startingPoint: '',
    destination: '',
    purpose: 'Friends Trip' as string,
    startDate: start.toISOString().slice(0, 10),
    endDate: end.toISOString().slice(0, 10),
    totalBudget: '15000',
    currency: 'INR',
    notes: '',
  };
};

export const DashboardPage: React.FC = () => {
  const { user } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const prefersReduced = useReducedMotion();

  const [trips, setTrips] = useState<Trip[]>([]);
  const [metrics, setMetrics] = useState<Record<string, dataService.TripCardMetrics>>({});
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState<'all' | TripStatus>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [onboardingSummary, setOnboardingSummary] = useState<
    (OnboardingState & { tripId?: string; completedAt?: string }) | null
  >(null);
  const [unplannedSummary, setUnplannedSummary] = useState<UnplannedTripSummary | null>(null);
  const [activeTripMode, setActiveTripModeState] = useState<'planned' | 'unplanned' | null>(null);

  useEffect(() => {
    const saved = getOnboardingSummary() as
      | (OnboardingState & { tripId?: string; completedAt?: string })
      | null;
    setOnboardingSummary(saved);
    setUnplannedSummary(getUnplannedSummary());
    setActiveTripModeState(getActiveTripMode());
  }, []);

  // New Trip Modal state
  const [createOpen, setCreateOpen] = useState(false);
  const [form, setForm] = useState(DEFAULT_NEW_TRIP);
  const [formErrors, setFormErrors] = useState<Record<string, string>>({});
  const [creating, setCreating] = useState(false);

  // Join Trip Modal state
  const [joinOpen, setJoinOpen] = useState(false);
  const [inviteCode, setInviteCode] = useState('');
  const [joinError, setJoinError] = useState<string | null>(null);
  const [joining, setJoining] = useState(false);

  const loadTrips = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    try {
      const userTrips = await dataService.getUserTrips(user.id);
      setTrips(userTrips);
      const m = await dataService.getUserTripMetrics(userTrips.map((t) => t.id));
      setMetrics(m);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to load trips.', 'error');
    } finally {
      setLoading(false);
    }
  }, [user, showToast]);

  useEffect(() => {
    void loadTrips();
  }, [loadTrips]);

  const kpis = useMemo(() => {
    const upcomingTrips = trips.filter(
      (t) => t.status === 'planning' || t.status === 'confirmed'
    ).length;
    const completedTrips = trips.filter((t) => t.status === 'completed').length;
    const totalBudget = trips.reduce((acc, t) => acc + t.totalBudget, 0);
    const totalMembers = trips.reduce(
      (acc, t) => acc + (metrics[t.id]?.memberCount ?? 0),
      0
    );
    const primaryCurrency = trips[0]?.currency ?? 'INR';
    return {
      totalTrips: trips.length,
      upcomingTrips,
      completedTrips,
      totalBudget,
      totalMembers,
      primaryCurrency,
    };
  }, [trips, metrics]);

  const recentPlans = useMemo(() => {
    return [...trips]
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
      .slice(0, 3);
  }, [trips]);

  const filteredTrips = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return trips.filter((trip) => {
      if (statusFilter !== 'all' && trip.status !== statusFilter) return false;
      if (!q) return true;
      return (
        trip.title.toLowerCase().includes(q) ||
        trip.destination.toLowerCase().includes(q) ||
        trip.startingPoint.toLowerCase().includes(q) ||
        trip.purpose.toLowerCase().includes(q)
      );
    });
  }, [trips, statusFilter, searchQuery]);

  const validateNewTrip = (): boolean => {
    const errs: Record<string, string> = {};
    if (!form.title.trim()) errs.title = 'Trip title is required.';
    if (!form.startingPoint.trim()) errs.startingPoint = 'Starting city is required.';
    if (!form.destination.trim()) errs.destination = 'Destination is required.';
    if (!form.startDate) errs.startDate = 'Start date is required.';
    if (!form.endDate) errs.endDate = 'End date is required.';
    if (form.startDate && form.endDate && form.endDate < form.startDate) {
      errs.endDate = 'End date must be on or after the start date.';
    }
    const budgetNum = Number(form.totalBudget);
    if (!Number.isFinite(budgetNum) || budgetNum <= 0) {
      errs.totalBudget = 'Total budget must be greater than 0.';
    }
    setFormErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleCreateTrip = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !validateNewTrip()) return;
    setCreating(true);
    try {
      const created = await dataService.createTrip(user, {
        title: form.title,
        startingPoint: form.startingPoint,
        destination: form.destination,
        purpose: form.purpose,
        startDate: form.startDate,
        endDate: form.endDate,
        totalBudget: Number(form.totalBudget),
        currency: form.currency,
        notes: form.notes,
      });
      showToast(`Created "${created.title}"!`, 'success');
      setCreateOpen(false);
      setForm(DEFAULT_NEW_TRIP());
      navigate(`/trips/${created.id}`);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to create trip.', 'error');
    } finally {
      setCreating(false);
    }
  };

  const handleJoinTrip = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    setJoinError(null);
    if (!inviteCode.trim()) {
      setJoinError('Please enter an invite code.');
      return;
    }
    setJoining(true);
    try {
      const trip = await dataService.joinTripByInviteCode(user, inviteCode);
      showToast(`Joined "${trip.title}"!`, 'success');
      setJoinOpen(false);
      setInviteCode('');
      navigate(`/trips/${trip.id}`);
    } catch (err) {
      setJoinError(err instanceof Error ? err.message : 'Unable to join trip.');
    } finally {
      setJoining(false);
    }
  };

  const formatPrimaryCurrency = useCallback(
    (val: number) => formatCurrency(val, kpis.primaryCurrency),
    [kpis.primaryCurrency]
  );

  return (
    <AppLayout title="Dashboard">
      <PageTransition className="space-y-6">
        {/* Welcome & Primary Actions */}
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-1">
          <div>
            <h2 className="text-[26px] font-semibold tracking-[-0.025em] text-[#18181B] font-display leading-tight">
              Welcome back, {user?.fullName.split(' ')[0] ?? 'Traveler'}
            </h2>
            <p className="mt-1 text-[13.5px] text-[#52525B]">
              Overview of your weekend trips, upcoming escapes, group budgets, and travel crews.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Button
              variant="outline"
              size="md"
              onClick={() => {
                setJoinError(null);
                setJoinOpen(true);
              }}
              leftIcon={<KeyRound className="h-3.5 w-3.5 text-[#52525B]" />}
            >
              Join Trip
            </Button>
            <Button
              variant="outline"
              size="md"
              onClick={() => navigate('/plan-mode')}
              leftIcon={<Sparkles className="h-3.5 w-3.5 text-[#B45309]" />}
            >
              Guided Wizard
            </Button>
            <Button
              size="md"
              onClick={() => {
                setFormErrors({});
                setCreateOpen(true);
              }}
              leftIcon={<Plus className="h-4 w-4" />}
            >
              New Trip
            </Button>
          </div>
        </div>

        {/* Module 1: 5 KPI Overview Cards */}
        <StaggerContainer
          className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-5 gap-3.5"
          staggerDelay={0.04}
        >
          <StaggerItem>
            <Card hover padding="md">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-semibold uppercase tracking-[0.06em] text-[#71717A]">
                  Total Trips
                </span>
                <Compass className="h-4 w-4 text-[#0F3D3E]/70" />
              </div>
              <p className="mt-2.5 text-[26px] font-semibold tracking-[-0.03em] text-[#18181B] font-display tabular-nums leading-none">
                <AnimatedCounter value={kpis.totalTrips} />
              </p>
              <p className="mt-1.5 text-[12px] text-[#71717A]">All weekend plans</p>
            </Card>
          </StaggerItem>

          <StaggerItem>
            <Card hover padding="md">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-semibold uppercase tracking-[0.06em] text-[#71717A]">
                  Upcoming
                </span>
                <Calendar className="h-4 w-4 text-[#B45309]/80" />
              </div>
              <p className="mt-2.5 text-[26px] font-semibold tracking-[-0.03em] text-[#18181B] font-display tabular-nums leading-none">
                <AnimatedCounter value={kpis.upcomingTrips} />
              </p>
              <p className="mt-1.5 text-[12px] text-[#71717A]">Planning &amp; confirmed</p>
            </Card>
          </StaggerItem>

          <StaggerItem>
            <Card hover padding="md">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-semibold uppercase tracking-[0.06em] text-[#71717A]">
                  Completed
                </span>
                <CheckCircle2 className="h-4 w-4 text-[#71717A]" />
              </div>
              <p className="mt-2.5 text-[26px] font-semibold tracking-[-0.03em] text-[#18181B] font-display tabular-nums leading-none">
                <AnimatedCounter value={kpis.completedTrips} />
              </p>
              <p className="mt-1.5 text-[12px] text-[#71717A]">Finished getaways</p>
            </Card>
          </StaggerItem>

          <StaggerItem>
            <Card hover padding="md">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-semibold uppercase tracking-[0.06em] text-[#71717A]">
                  Planned Budget
                </span>
                <Wallet className="h-4 w-4 text-[#0F3D3E]/70" />
              </div>
              <p className="mt-2.5 text-[26px] font-semibold tracking-[-0.03em] text-[#18181B] font-display tabular-nums leading-none">
                <AnimatedCounter value={kpis.totalBudget} formatter={formatPrimaryCurrency} />
              </p>
              <p className="mt-1.5 text-[12px] text-[#71717A]">Combined budgets</p>
            </Card>
          </StaggerItem>

          <StaggerItem>
            <Card hover padding="md" className="col-span-2 md:col-span-1">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-semibold uppercase tracking-[0.06em] text-[#71717A]">
                  Travelers
                </span>
                <Users className="h-4 w-4 text-[#71717A]" />
              </div>
              <p className="mt-2.5 text-[26px] font-semibold tracking-[-0.03em] text-[#18181B] font-display tabular-nums leading-none">
                <AnimatedCounter value={kpis.totalMembers} />
              </p>
              <p className="mt-1.5 text-[12px] text-[#71717A]">Across all trips</p>
            </Card>
          </StaggerItem>
        </StaggerContainer>

        {/* Current Planned / Unplanned Discovery Trip Card */}
        {(() => {
          const showUnplanned =
            Boolean(unplannedSummary) &&
            (activeTripMode === 'unplanned' || !onboardingSummary);

          if (showUnplanned && unplannedSummary) {
            const totalNights = unplannedSummary.stops.reduce(
              (sum, s) => sum + Math.max(1, s.nights),
              0
            );
            const selectedHotelsCount = Object.values(unplannedSummary.selectedHotels).filter(
              Boolean
            ).length;
            const selectedRestsCount = Object.values(unplannedSummary.selectedRestaurants).reduce(
              (sum, arr) => sum + arr.length,
              0
            );
            const localFoods = unplannedSummary.stops
              .flatMap((stop) =>
                getDestinationCatalogEntry(stop.destinationId || stop.name).localFoods.slice(0, 2)
              )
              .slice(0, 4);
            const linkedTrip = unplannedSummary.tripId
              ? trips.find((t) => t.id === unplannedSummary.tripId)
              : undefined;
            const cur = (unplannedSummary.currency || 'INR') as OnboardingCurrency;

            return (
              <Card
                padding="lg"
                className="border-l-[3px] border-l-[#B45309] bg-white"
              >
                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                  <div className="space-y-2.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge variant="accent">Unplanned Discovery</Badge>
                      <Badge
                        variant={
                          unplannedSummary.budgetBreakdown.isOverBudget ? 'warning' : 'success'
                        }
                      >
                        {unplannedSummary.budgetBreakdown.isOverBudget
                          ? 'Over Budget'
                          : 'Within Budget'}
                      </Badge>
                    </div>

                    <h3 className="text-[19px] font-semibold tracking-[-0.02em] text-[#18181B] font-display flex flex-wrap items-center gap-2">
                      <MapPin className="h-4.5 w-4.5 text-[#0F3D3E] shrink-0" />
                      <span>
                        {unplannedSummary.startingLocation} →{' '}
                        {unplannedSummary.stops.map((s) => s.name).join(' → ')}
                      </span>
                    </h3>

                    <div className="flex flex-wrap items-center gap-x-5 gap-y-1.5 text-xs text-slate-600">
                      <span className="inline-flex items-center gap-1.5">
                        <Calendar className="h-3.5 w-3.5 text-[#0F5C5C]" />
                        {totalNights} {totalNights === 1 ? 'Night' : 'Nights'} / {totalNights + 1}{' '}
                        Days
                      </span>
                      <span className="inline-flex items-center gap-1.5">
                        <Users className="h-3.5 w-3.5 text-slate-400" />
                        {unplannedSummary.adults + unplannedSummary.children} travelers (
                        {unplannedSummary.groupType})
                      </span>
                      <span className="inline-flex items-center gap-1.5">
                        <Wallet className="h-3.5 w-3.5 text-[#0F5C5C]" />
                        Budget:{' '}
                        <strong className="text-slate-900">
                          {formatOnboardingCurrency(unplannedSummary.overallBudget, cur)}
                        </strong>{' '}
                        · Est:{' '}
                        <strong
                          className={
                            unplannedSummary.budgetBreakdown.isOverBudget
                              ? 'text-rose-600'
                              : 'text-emerald-700'
                          }
                        >
                          {formatOnboardingCurrency(
                            unplannedSummary.budgetBreakdown.totalEstimated,
                            cur
                          )}
                        </strong>
                      </span>
                      <span className="inline-flex items-center gap-1.5">
                        <BedDouble className="h-3.5 w-3.5 text-slate-400" />
                        {selectedHotelsCount} hotel{selectedHotelsCount === 1 ? '' : 's'} ·{' '}
                        {selectedRestsCount} restaurant{selectedRestsCount === 1 ? '' : 's'}
                      </span>
                    </div>

                    {localFoods.length > 0 && (
                      <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                        <span className="text-[11px] font-medium text-slate-500">
                          Must-try foods:
                        </span>
                        {localFoods.map((food) => (
                          <span
                            key={food.name}
                            className="rounded-full bg-amber-50 border border-amber-200/80 px-2.5 py-0.5 text-[11px] font-medium text-amber-800"
                          >
                            {food.name}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    {linkedTrip && (
                      <Link to={`/trips/${linkedTrip.id}`}>
                        <Button rightIcon={<ArrowRight className="h-4 w-4" />}>
                          Open Trip Workspace
                        </Button>
                      </Link>
                    )}
                  </div>
                </div>
              </Card>
            );
          }

          if (!onboardingSummary) return null;

          const allocated = Object.values(onboardingSummary.budget.categories).reduce(
            (sum, val) => sum + (Number.isFinite(val) ? val : 0),
            0
          );
          const remaining = onboardingSummary.budget.totalBudget - allocated;
          const attractionsCount = onboardingSummary.selectedItems.filter((i) => !i.isHotel).length;
          const hotelsCount = onboardingSummary.selectedItems.filter((i) => i.isHotel).length;
          const linkedTrip = onboardingSummary.tripId
            ? trips.find((t) => t.id === onboardingSummary.tripId)
            : undefined;

          return (
            <Card
              padding="lg"
              className="border-l-[3px] border-l-[#0F3D3E] bg-white"
            >
              <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                <div className="space-y-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge variant="primary">Planned Trip</Badge>
                    <Badge variant="default">{onboardingSummary.groupType}</Badge>
                    {onboardingSummary.weatherPreview && (
                      <Badge variant="info">
                        <CloudSun className="h-3 w-3" />
                        {onboardingSummary.weatherPreview.temperature}°C ·{' '}
                        {onboardingSummary.weatherPreview.condition}
                      </Badge>
                    )}
                  </div>

                  <h3 className="text-[19px] font-semibold tracking-[-0.02em] text-[#18181B] font-display flex items-center gap-2">
                    <MapPin className="h-4.5 w-4.5 text-[#0F3D3E] shrink-0" />
                    <span>
                      {onboardingSummary.startingPlace} → {onboardingSummary.destination}
                    </span>
                  </h3>

                  <div className="flex flex-wrap items-center gap-x-5 gap-y-1.5 text-xs text-slate-600">
                    <span className="inline-flex items-center gap-1.5">
                      <Wallet className="h-3.5 w-3.5 text-[#0F5C5C]" />
                      Budget:{' '}
                      <strong className="text-slate-900">
                        {formatOnboardingCurrency(
                          onboardingSummary.budget.totalBudget,
                          onboardingSummary.budget.currency
                        )}
                      </strong>{' '}
                      (Remaining:{' '}
                      <strong className={remaining < 0 ? 'text-rose-600' : 'text-emerald-700'}>
                        {formatOnboardingCurrency(remaining, onboardingSummary.budget.currency)}
                      </strong>
                      )
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <Users className="h-3.5 w-3.5 text-slate-400" />
                      {onboardingSummary.adults} adult{onboardingSummary.adults === 1 ? '' : 's'}
                      {onboardingSummary.children > 0
                        ? `, ${onboardingSummary.children} child${
                            onboardingSummary.children === 1 ? '' : 'ren'
                          }`
                        : ''}
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <Compass className="h-3.5 w-3.5 text-slate-400" />
                      {attractionsCount} attraction{attractionsCount === 1 ? '' : 's'}
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <BedDouble className="h-3.5 w-3.5 text-slate-400" />
                      {hotelsCount} hotel{hotelsCount === 1 ? '' : 's'}
                    </span>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  {linkedTrip && (
                    <Link to={`/trips/${linkedTrip.id}`}>
                      <Button rightIcon={<ArrowRight className="h-4 w-4" />}>
                        Open Trip Workspace
                      </Button>
                    </Link>
                  )}
                </div>
              </div>
            </Card>
          );
        })()}

        {/* Recently Created Plans Strip */}
        {!loading && recentPlans.length > 0 && (
          <Card padding="md" className="space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Clock className="h-4 w-4 text-[#0F5C5C]" />
                <h3 className="text-sm font-semibold text-slate-900 font-display">
                  Recently Created Plans
                </h3>
              </div>
              <span className="text-xs text-slate-400">Quick resume</span>
            </div>
            <div className="grid md:grid-cols-3 gap-3">
              {recentPlans.map((plan) => {
                const stat = metrics[plan.id] ?? { memberCount: 1, spentTotal: 0 };
                const statusBadge = getStatusBadge(plan.status);
                return (
                  <Link
                    key={plan.id}
                    to={`/trips/${plan.id}`}
                    className="group flex items-center justify-between gap-3 rounded-xl border border-[#ECE9E1] bg-[#FAFAF8] px-3.5 py-2.5 hover:border-[#0D9488]/40 hover:bg-white transition-all"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <p className="text-sm font-semibold text-slate-900 truncate group-hover:text-[#0F5C5C]">
                          {plan.title}
                        </p>
                      </div>
                      <p className="mt-0.5 text-xs text-slate-500 truncate">
                        {plan.destination} • {plan.purpose} • {stat.memberCount} members
                      </p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <Badge variant={statusBadge.variant}>{statusBadge.label}</Badge>
                      <ArrowRight className="h-3.5 w-3.5 text-slate-400 group-hover:text-[#0F5C5C] group-hover:translate-x-0.5 transition-transform" />
                    </div>
                  </Link>
                );
              })}
            </div>
          </Card>
        )}

        {/* Filters & Search */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="inline-flex rounded-[10px] border border-[#E6E1D6] bg-[#F3EFE7] p-1 self-start">
            {(['all', 'planning', 'confirmed', 'completed'] as const).map((tab) => {
              const active = statusFilter === tab;
              return (
                <button
                  key={tab}
                  type="button"
                  onClick={() => setStatusFilter(tab)}
                  className={`relative rounded-lg px-3.5 py-1.5 text-[12.5px] font-medium capitalize cursor-pointer transition-colors ${
                    active ? 'text-[#18181B]' : 'text-[#52525B] hover:text-[#18181B]'
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId="dashboardFilterPill"
                      transition={
                        prefersReduced
                          ? { duration: 0 }
                          : { type: 'spring', stiffness: 420, damping: 32 }
                      }
                      className="absolute inset-0 rounded-lg bg-white shadow-[0_1px_2px_rgba(24,24,27,0.06)]"
                    />
                  )}
                  <span className="relative z-10">{tab}</span>
                </button>
              );
            })}
          </div>

          <div className="w-full md:w-72">
            <Input
              placeholder="Search trips, destinations, purposes..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              leftIcon={<Search className="h-4 w-4" />}
            />
          </div>
        </div>

        {/* Trip Cards Grid */}
        {loading ? (
          <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-5">
            <SkeletonCard lines={4} />
            <SkeletonCard lines={4} />
            <SkeletonCard lines={4} />
          </div>
        ) : filteredTrips.length === 0 ? (
          <EmptyState
            icon={<Compass className="h-6 w-6" />}
            title={trips.length === 0 ? 'No weekend trips yet' : 'No matching trips'}
            description={
              trips.length === 0
                ? 'Create your first weekend getaway or join an existing group trip with an invite code.'
                : 'Try adjusting your status filter or search query.'
            }
            action={
              trips.length === 0 ? (
                <div className="flex flex-wrap justify-center gap-2.5">
                  <Button onClick={() => setCreateOpen(true)} leftIcon={<Plus className="h-4 w-4" />}>
                    Create New Trip
                  </Button>
                  <Button
                    variant="outline"
                    onClick={() => setJoinOpen(true)}
                    leftIcon={<KeyRound className="h-4 w-4" />}
                  >
                    Join with Invite Code
                  </Button>
                </div>
              ) : (
                <Button
                  variant="outline"
                  onClick={() => {
                    setStatusFilter('all');
                    setSearchQuery('');
                  }}
                >
                  Clear Filters
                </Button>
              )
            }
          />
        ) : (
          <StaggerContainer
            key={`${statusFilter}-${filteredTrips.length}`}
            className="grid md:grid-cols-2 xl:grid-cols-3 gap-5"
            staggerDelay={0.06}
          >
            {filteredTrips.map((trip) => {
              const statusBadge = getStatusBadge(trip.status);
              const stat = metrics[trip.id] ?? { memberCount: 1, spentTotal: 0 };
              const pctUsed =
                trip.totalBudget > 0 ? (stat.spentTotal / trip.totalBudget) * 100 : 0;
              const barVariant =
                pctUsed > 100 ? 'danger' : pctUsed > 80 ? 'warning' : 'primary';

              return (
                <StaggerItem key={trip.id}>
                  <Link to={`/trips/${trip.id}`} className="block group h-full">
                    <Card interactive padding="lg" className="h-full flex flex-col justify-between">
                      <div>
                        <div className="flex items-start justify-between gap-3">
                          <div className="flex flex-wrap items-center gap-2">
                            <Badge variant={statusBadge.variant}>{statusBadge.label}</Badge>
                            <span className="text-[11.5px] font-medium text-[#71717A]">
                              {trip.purpose}
                            </span>
                          </div>
                          <span className="font-mono text-[11px] text-[#71717A] bg-[#FAF8F4] border border-[#E6E1D6] rounded-md px-2 py-0.5 shrink-0">
                            {trip.inviteCode}
                          </span>
                        </div>

                        <h3 className="mt-3 text-[17px] font-semibold tracking-[-0.015em] text-[#18181B] font-display group-hover:text-[#0F3D3E] transition-colors">
                          {trip.title}
                        </h3>

                        <div className="mt-2.5 space-y-1.5 text-[12.5px] text-[#52525B]">
                          <p className="flex items-center gap-1.5">
                            <MapPin className="h-3.5 w-3.5 text-[#0F5C5C] shrink-0" />
                            <span className="truncate">
                              {trip.startingPoint} → {trip.destination}
                            </span>
                          </p>
                          <p className="flex items-center gap-1.5">
                            <Calendar className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                            <span>{formatDateRange(trip.startDate, trip.endDate)}</span>
                          </p>
                          <p className="flex items-center gap-1.5">
                            <Users className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                            <span>
                              {stat.memberCount} {stat.memberCount === 1 ? 'member' : 'members'}
                            </span>
                          </p>
                        </div>
                      </div>

                      <div className="mt-5 pt-4 border-t border-[#EFEBE2] space-y-3">
                        <ProgressBar
                          value={stat.spentTotal}
                          max={trip.totalBudget || 1}
                          variant={barVariant}
                          size="sm"
                          label={`${formatCurrency(stat.spentTotal, trip.currency)} of ${formatCurrency(
                            trip.totalBudget,
                            trip.currency
                          )}`}
                          showValue
                        />
                        <div className="flex items-center justify-between text-[12.5px] font-medium text-[#0F3D3E]">
                          <span>Open Trip Workspace</span>
                          <ArrowRight className="h-3.5 w-3.5 group-hover:translate-x-1 transition-transform" />
                        </div>
                      </div>
                    </Card>
                  </Link>
                </StaggerItem>
              );
            })}
          </StaggerContainer>
        )}
      </PageTransition>

      {/* Create New Trip Modal with Module 4: 10-Option Purpose Selector */}
      <Modal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        title="Create New Weekend Trip"
        description="Set your route, dates, trip purpose, and target budget."
        size="lg"
        footer={
          <>
            <Button variant="outline" onClick={() => setCreateOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" form="new-trip-form" loading={creating}>
              Create Trip
            </Button>
          </>
        }
      >
        <form id="new-trip-form" onSubmit={handleCreateTrip} className="space-y-4">
          <Input
            label="Trip Title"
            placeholder="e.g., Darjeeling Weekend Trip – 2 Days"
            value={form.title}
            onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
            error={formErrors.title}
            required
          />

          <div className="grid sm:grid-cols-2 gap-4">
            <Input
              label="Starting Point"
              placeholder="e.g., Siliguri / NJP"
              value={form.startingPoint}
              onChange={(e) => setForm((f) => ({ ...f, startingPoint: e.target.value }))}
              error={formErrors.startingPoint}
              required
            />
            <Input
              label="Destination"
              placeholder="e.g., Darjeeling"
              value={form.destination}
              onChange={(e) => setForm((f) => ({ ...f, destination: e.target.value }))}
              error={formErrors.destination}
              required
            />
          </div>

          {/* Module 4: Purpose Selection (10 Categories) */}
          <div className="space-y-2">
            <label className="block text-sm font-medium text-slate-700">
              Trip Purpose <span className="text-xs font-normal text-slate-400">(Guides AI itinerary &amp; places)</span>
            </label>
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-2">
              {TRIP_PURPOSES.map((purpose) => {
                const Icon = PURPOSE_ICONS[purpose];
                const selected = form.purpose === purpose;
                return (
                  <button
                    key={purpose}
                    type="button"
                    onClick={() => setForm((f) => ({ ...f, purpose }))}
                    className={`flex flex-col items-center justify-center gap-1.5 rounded-[10px] border px-2.5 py-2.5 text-center text-xs font-medium cursor-pointer transition-all active:scale-[0.98] ${
                      selected
                        ? 'border-[#0F3D3E] bg-[#0F3D3E]/[0.06] text-[#0F3D3E] ring-1 ring-[#0F3D3E]/20'
                        : 'border-[#E6E1D6] bg-white text-[#52525B] hover:border-[#CFC7B8] hover:bg-[#FAF8F4]'
                    }`}
                  >
                    <Icon className={`h-4 w-4 ${selected ? 'text-[#0F3D3E]' : 'text-[#71717A]'}`} />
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
              value={form.startDate}
              onChange={(e) => setForm((f) => ({ ...f, startDate: e.target.value }))}
              error={formErrors.startDate}
              required
            />
            <Input
              label="End Date"
              type="date"
              value={form.endDate}
              min={form.startDate}
              onChange={(e) => setForm((f) => ({ ...f, endDate: e.target.value }))}
              error={formErrors.endDate}
              required
            />
          </div>

          <div className="grid sm:grid-cols-2 gap-4">
            <Input
              label="Total Group Budget"
              type="number"
              min="1"
              step="100"
              value={form.totalBudget}
              onChange={(e) => setForm((f) => ({ ...f, totalBudget: e.target.value }))}
              error={formErrors.totalBudget}
              required
            />
            <Select
              label="Currency"
              value={form.currency}
              onChange={(e) => setForm((f) => ({ ...f, currency: e.target.value }))}
              options={[
                { value: 'INR', label: 'INR (₹)' },
                { value: 'USD', label: 'USD ($)' },
                { value: 'EUR', label: 'EUR (€)' },
              ]}
            />
          </div>

          <Textarea
            label="Trip Notes (Optional)"
            placeholder="Packing reminders, departure timing, or group preferences..."
            value={form.notes}
            onChange={(e) => setForm((f) => ({ ...f, notes: e.target.value }))}
            rows={2}
          />
        </form>
      </Modal>

      {/* Join Trip Modal */}
      <Modal
        open={joinOpen}
        onClose={() => setJoinOpen(false)}
        title="Join a Shared Trip"
        description="Enter the invite code shared by your trip organizer."
        size="sm"
        footer={
          <>
            <Button variant="outline" onClick={() => setJoinOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" form="join-trip-form" loading={joining}>
              Join Trip
            </Button>
          </>
        }
      >
        <form id="join-trip-form" onSubmit={handleJoinTrip} className="space-y-4">
          {joinError && <AlertBanner variant="danger">{joinError}</AlertBanner>}
          <Input
            label="Invite Code"
            placeholder="e.g., DARJ26A"
            value={inviteCode}
            onChange={(e) => setInviteCode(e.target.value.toUpperCase())}
            hint="In Demo Mode, try DARJ26A or GANG26B."
            required
          />
        </form>
      </Modal>
    </AppLayout>
  );
};
