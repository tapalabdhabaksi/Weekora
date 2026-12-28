import React, { useCallback, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowRight,
  CalendarDays,
  Check,
  CheckCircle2,
  Crown,
  Download,
  FileText,
  Hotel,
  Loader2,
  MapPin,
  RotateCcw,
  TrendingUp,
  Users,
  Vote,
  Wallet,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  BUDGET_CATEGORY_LABELS,
  type BudgetCategory,
  type Expense,
  type SavedHotel,
  type SavedPlace,
  type Trip,
  type TripItinerary,
  type TripMember,
  type TripPoll,
  type TripStatus,
} from '../../types';
import {
  calculateBudgetSummary,
  calculateContributionSummary,
  calculateMemberBalances,
  calculateSettlements,
} from '../../lib/calculations';
import { generateTripReportPDF } from '../../lib/pdfGenerator';
import { AlertBanner, Badge, Button, Card, EmptyState } from '../ui';
import { AnimatedCounter, StaggerContainer, StaggerItem } from '../ui/motion';
import type { WorkspaceContext } from '../../services/workspaceAssistant';

export interface ReportTabProps {
  trip: Trip;
  members: TripMember[];
  budgetCategories: BudgetCategory[];
  expenses: Expense[];
  itinerary: TripItinerary | null;
  savedPlaces: SavedPlace[];
  savedHotels: SavedHotel[];
  polls: TripPoll[];
  workspaceContext?: WorkspaceContext;
  onUpdateTripStatus: (status: TripStatus) => Promise<void>;
}

const PIE_COLORS = ['#0F5C5C', '#D97706', '#0D9488', '#3B82F6', '#64748B'];

function formatCurrency(amount: number, currency = 'INR'): string {
  const safe = Number.isFinite(amount) ? amount : 0;
  try {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency,
      maximumFractionDigits: 2,
      minimumFractionDigits: safe % 1 === 0 ? 0 : 2,
    }).format(safe);
  } catch {
    return `${currency} ${safe.toLocaleString('en-IN', {
      maximumFractionDigits: 2,
    })}`;
  }
}

export const ReportTab: React.FC<ReportTabProps> = ({
  trip,
  members,
  budgetCategories,
  expenses,
  itinerary,
  savedPlaces,
  savedHotels,
  polls,
  workspaceContext,
  onUpdateTripStatus,
}) => {
  const currency = trip.currency || 'INR';
  const [pdfStatus, setPdfStatus] = useState<'idle' | 'generating' | 'downloaded'>('idle');
  const [pdfFeedback, setPdfFeedback] = useState<string | null>(null);
  const [updatingStatus, setUpdatingStatus] = useState(false);

  const formatCurr = useCallback(
    (val: number) => formatCurrency(Math.round(val), currency),
    [currency]
  );

  const budgetSummary = useMemo(
    () => calculateBudgetSummary(trip.totalBudget, budgetCategories, expenses),
    [trip.totalBudget, budgetCategories, expenses]
  );

  const contributionSummary = useMemo(
    () => calculateContributionSummary(members, trip.totalBudget),
    [members, trip.totalBudget]
  );

  const memberBalances = useMemo(
    () => calculateMemberBalances(members, expenses),
    [members, expenses]
  );

  const settlements = useMemo(
    () => calculateSettlements(memberBalances),
    [memberBalances]
  );

  const barChartData = useMemo(
    () =>
      budgetSummary.byCategory.map((row) => ({
        name: BUDGET_CATEGORY_LABELS[row.category],
        Planned: row.allocated,
        Actual: row.spent,
      })),
    [budgetSummary.byCategory]
  );

  const pieChartData = useMemo(
    () =>
      budgetSummary.byCategory
        .filter((row) => row.spent > 0)
        .map((row) => ({
          name: BUDGET_CATEGORY_LABELS[row.category],
          value: row.spent,
        })),
    [budgetSummary.byCategory]
  );

  const handleDownloadPDF = async () => {
    if (pdfStatus === 'generating') return;
    setPdfStatus('generating');
    setPdfFeedback(null);
    try {
      await new Promise((resolve) => setTimeout(resolve, 250));
      const filename = generateTripReportPDF({
        trip,
        members,
        budgetCategories,
        expenses,
        itinerary,
        savedPlaces,
        savedHotels,
        polls,
        workspaceContext,
      });
      setPdfStatus('downloaded');
      setPdfFeedback(`Downloaded ${filename}`);
      setTimeout(() => setPdfStatus('idle'), 2500);
      setTimeout(() => setPdfFeedback(null), 4000);
    } catch {
      setPdfStatus('idle');
    }
  };

  const handleToggleTripStatus = async () => {
    setUpdatingStatus(true);
    try {
      const nextStatus: TripStatus =
        trip.status === 'completed' ? 'planning' : 'completed';
      await onUpdateTripStatus(nextStatus);
    } finally {
      setUpdatingStatus(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Action Header */}
      <Card className="bg-gradient-to-r from-[#0F5C5C] via-[#0F6A6A] to-[#0B4646] text-white border-transparent">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <FileText className="h-5 w-5 text-amber-300" />
              <span className="text-xs font-semibold uppercase tracking-wider text-teal-100">
                Trip Summary & Export
              </span>
              <Badge
                variant={trip.status === 'completed' ? 'success' : 'accent'}
                className="capitalize"
              >
                {trip.status}
              </Badge>
              {workspaceContext && workspaceContext.journeyType !== 'standard' && (
                <Badge variant="primary" className="bg-white/15 text-amber-200 border-white/25">
                  {workspaceContext.journeyType === 'unplanned'
                    ? 'Unplanned AI Discovery Journey'
                    : 'Planned Trip Journey'}
                </Badge>
              )}
            </div>
            <h2 className="text-xl font-bold font-display">{trip.title}</h2>
            <p className="text-xs text-teal-100">
              {workspaceContext?.startingLocation || trip.startingPoint} →{' '}
              {workspaceContext && workspaceContext.destinations.length > 0
                ? workspaceContext.destinations.join(' → ')
                : trip.destination}{' '}
              • {trip.startDate} to {trip.endDate} •{' '}
              {workspaceContext?.travelersCount ?? members.length} travelers
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <Button
              variant="secondary"
              disabled={pdfStatus === 'generating'}
              onClick={handleDownloadPDF}
              className="min-w-[215px]"
            >
              <AnimatePresence mode="wait" initial={false}>
                {pdfStatus === 'generating' && (
                  <motion.span
                    key="generating"
                    initial={{ opacity: 0, y: 4 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -4 }}
                    transition={{ duration: 0.16 }}
                    className="inline-flex items-center gap-2"
                  >
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Generating PDF...
                  </motion.span>
                )}
                {pdfStatus === 'downloaded' && (
                  <motion.span
                    key="downloaded"
                    initial={{ opacity: 0, scale: 0.85 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.85 }}
                    transition={{ duration: 0.18 }}
                    className="inline-flex items-center gap-2"
                  >
                    <Check className="h-4 w-4" />
                    Downloaded!
                  </motion.span>
                )}
                {pdfStatus === 'idle' && (
                  <motion.span
                    key="idle"
                    initial={{ opacity: 0, y: 4 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -4 }}
                    transition={{ duration: 0.16 }}
                    className="inline-flex items-center gap-2"
                  >
                    <Download className="h-4 w-4" />
                    Download PDF Trip Report
                  </motion.span>
                )}
              </AnimatePresence>
            </Button>
            <Button
              variant="outline"
              loading={updatingStatus}
              onClick={handleToggleTripStatus}
              className="bg-white/10 text-white border-white/25 hover:bg-white/20 hover:border-white/40"
              leftIcon={
                trip.status === 'completed' ? (
                  <RotateCcw className="h-4 w-4" />
                ) : (
                  <CheckCircle2 className="h-4 w-4" />
                )
              }
            >
              {trip.status === 'completed' ? 'Reopen Planning' : 'Mark Trip Completed'}
            </Button>
          </div>
        </div>
      </Card>

      {pdfFeedback && (
        <AlertBanner variant="success" title="PDF Report Ready">
          {pdfFeedback} has been generated and saved to your downloads folder.
        </AlertBanner>
      )}

      {/* Onboarding Journey & Preferences Summary */}
      {workspaceContext && workspaceContext.journeyType !== 'standard' && (
        <Card className="border-[#0F5C5C]/25 bg-[#FAFAF8] space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-sm font-bold text-slate-900 font-display">
              Onboarding Preferences &amp; Journey Mode
            </h3>
            <Badge variant={workspaceContext.journeyType === 'unplanned' ? 'accent' : 'primary'}>
              {workspaceContext.journeyType === 'unplanned'
                ? 'Unplanned AI Discovery Journey'
                : 'Planned Trip Journey'}
            </Badge>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
            <div className="rounded-xl border border-[#ECE9E1] bg-white p-3">
              <p className="text-slate-500">Route</p>
              <p className="font-semibold text-slate-900 mt-0.5">
                {workspaceContext.startingLocation} → {workspaceContext.destinations.join(' → ')}
              </p>
            </div>
            <div className="rounded-xl border border-[#ECE9E1] bg-white p-3">
              <p className="text-slate-500">Travelers Breakdown</p>
              <p className="font-semibold text-slate-900 mt-0.5">
                {workspaceContext.groupType || 'Group'} • {workspaceContext.adults ?? workspaceContext.travelersCount} Adults
                {(workspaceContext.children ?? 0) > 0
                  ? `, ${workspaceContext.children} Children`
                  : ''}
              </p>
            </div>
            <div className="rounded-xl border border-[#ECE9E1] bg-white p-3">
              <p className="text-slate-500">Budget / Person</p>
              <p className="font-semibold text-[#0F5C5C] mt-0.5">
                {formatCurrency(workspaceContext.budgetPerPerson, currency)}
              </p>
            </div>
          </div>
          {workspaceContext.unplannedOnboarding && (
            <div className="flex flex-wrap items-center gap-4 text-xs pt-1">
              {workspaceContext.unplannedOnboarding.travelMethods.length > 0 && (
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="text-slate-500 font-medium">Travel Methods:</span>
                  {workspaceContext.unplannedOnboarding.travelMethods.map((m) => (
                    <Badge key={m} variant="accent">
                      {m}
                    </Badge>
                  ))}
                </div>
              )}
              {workspaceContext.unplannedOnboarding.interests.length > 0 && (
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="text-slate-500 font-medium">Interests:</span>
                  {workspaceContext.unplannedOnboarding.interests.map((i) => (
                    <Badge key={i} variant="primary">
                      {i}
                    </Badge>
                  ))}
                </div>
              )}
            </div>
          )}
        </Card>
      )}

      {/* Executive KPIs */}
      <StaggerContainer className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StaggerItem>
          <Card interactive className="h-full">
            <div className="flex items-center gap-2 text-xs font-medium uppercase tracking-wider text-slate-500">
              <Wallet className="h-4 w-4 text-[#0F5C5C]" />
              Total Budget
            </div>
            <p className="mt-2 text-2xl font-bold text-slate-900 font-display">
              <AnimatedCounter value={budgetSummary.totalBudget} formatter={formatCurr} />
            </p>
            <p className="mt-1 text-xs text-slate-500">
              Allocated: {formatCurrency(budgetSummary.allocatedTotal, currency)}
            </p>
          </Card>
        </StaggerItem>

        <StaggerItem>
          <Card interactive className="h-full">
            <div className="flex items-center gap-2 text-xs font-medium uppercase tracking-wider text-slate-500">
              <TrendingUp className="h-4 w-4 text-[#D97706]" />
              Actual Spent
            </div>
            <p className="mt-2 text-2xl font-bold text-slate-900 font-display">
              <AnimatedCounter value={budgetSummary.spentTotal} formatter={formatCurr} />
            </p>
            <p className="mt-1 text-xs text-slate-500">
              {Math.round(budgetSummary.percentUsed)}% of budget • {expenses.length} expenses
            </p>
          </Card>
        </StaggerItem>

        <StaggerItem>
          <Card interactive className="h-full">
            <div className="flex items-center gap-2 text-xs font-medium uppercase tracking-wider text-slate-500">
              <CheckCircle2 className="h-4 w-4 text-emerald-600" />
              Budget Variance
            </div>
            <p
              className={`mt-2 text-2xl font-bold font-display ${
                budgetSummary.remaining < 0 ? 'text-rose-600' : 'text-emerald-700'
              }`}
            >
              {budgetSummary.remaining < 0 ? '-' : '+'}
              <AnimatedCounter
                value={Math.abs(budgetSummary.remaining)}
                formatter={formatCurr}
              />
            </p>
            <p className="mt-1 text-xs text-slate-500">
              {budgetSummary.remaining < 0 ? 'Over planned budget' : 'Under planned budget'}
            </p>
          </Card>
        </StaggerItem>

        <StaggerItem>
          <Card interactive className="h-full">
            <div className="flex items-center gap-2 text-xs font-medium uppercase tracking-wider text-slate-500">
              <Users className="h-4 w-4 text-[#0F5C5C]" />
              Contributions Paid
            </div>
            <p className="mt-2 text-2xl font-bold text-slate-900 font-display">
              <AnimatedCounter value={contributionSummary.totalPaid} formatter={formatCurr} />
            </p>
            <p className="mt-1 text-xs text-slate-500">
              of {formatCurrency(contributionSummary.totalPledged, currency)} pledged (
              {Math.round(contributionSummary.collectionPercent)}%)
            </p>
          </Card>
        </StaggerItem>
      </StaggerContainer>

      {/* Charts: BarChart (Budget vs Actual) + PieChart (Spending Distribution) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <Card className="lg:col-span-7">
          <h3 className="text-base font-semibold text-slate-900 font-display">
            Budget vs Actual by Category
          </h3>
          <p className="text-xs text-slate-500 mt-0.5 mb-4">
            Planned category allocations compared to recorded expenses.
          </p>
          <div className="h-[270px] w-full">
            <ResponsiveContainer width="100%" height={270}>
              <BarChart
                data={barChartData}
                margin={{ top: 10, right: 10, left: 0, bottom: 5 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#ECE9E1" vertical={false} />
                <XAxis
                  dataKey="name"
                  tick={{ fontSize: 11, fill: '#64748B' }}
                  axisLine={{ stroke: '#E2DFD7' }}
                  tickLine={false}
                />
                <YAxis
                  tick={{ fontSize: 11, fill: '#64748B' }}
                  axisLine={false}
                  tickLine={false}
                  width={56}
                />
                <Tooltip
                  formatter={(value: number) => formatCurrency(value, currency)}
                  contentStyle={{
                    borderRadius: '12px',
                    borderColor: '#E7E5E0',
                    fontSize: '12px',
                  }}
                />
                <Legend wrapperStyle={{ fontSize: '12px', paddingTop: '8px' }} />
                <Bar dataKey="Planned" fill="#0F5C5C" radius={[6, 6, 0, 0]} maxBarSize={32} />
                <Bar dataKey="Actual" fill="#D97706" radius={[6, 6, 0, 0]} maxBarSize={32} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card className="lg:col-span-5 flex flex-col">
          <h3 className="text-base font-semibold text-slate-900 font-display">
            Spending Breakdown
          </h3>
          <p className="text-xs text-slate-500 mt-0.5 mb-4">
            Share of actual expenses by category.
          </p>

          {pieChartData.length === 0 ? (
            <div className="flex-1 flex items-center justify-center rounded-xl border border-dashed border-[#D8D4CA] bg-[#FAFAF8] p-6 text-center">
              <p className="text-sm text-slate-500">
                Record expenses to visualize category spending distribution.
              </p>
            </div>
          ) : (
            <div className="h-[270px] w-full">
              <ResponsiveContainer width="100%" height={270}>
                <PieChart>
                  <Pie
                    data={pieChartData}
                    dataKey="value"
                    nameKey="name"
                    cx="50%"
                    cy="48%"
                    innerRadius={52}
                    outerRadius={88}
                    paddingAngle={3}
                  >
                    {pieChartData.map((entry, idx) => (
                      <Cell
                        key={entry.name}
                        fill={PIE_COLORS[idx % PIE_COLORS.length]}
                      />
                    ))}
                  </Pie>
                  <Tooltip
                    formatter={(value: number) => formatCurrency(value, currency)}
                    contentStyle={{
                      borderRadius: '12px',
                      borderColor: '#E7E5E0',
                      fontSize: '12px',
                    }}
                  />
                  <Legend wrapperStyle={{ fontSize: '12px' }} />
                </PieChart>
              </ResponsiveContainer>
            </div>
          )}
        </Card>
      </div>

      {/* Member Balances & Settlements Summary */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <Card className="lg:col-span-7">
          <h3 className="text-base font-semibold text-slate-900 font-display mb-3">
            Member Financial Summary
          </h3>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#ECE9E1] text-xs font-semibold uppercase tracking-wider text-slate-500">
                  <th className="py-2.5 pr-3">Member</th>
                  <th className="py-2.5 px-3 text-right">Paid</th>
                  <th className="py-2.5 px-3 text-right">Share</th>
                  <th className="py-2.5 pl-3 text-right">Net Balance</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F1EFE9] text-sm">
                {memberBalances.map((bal) => (
                  <tr key={bal.memberId}>
                    <td className="py-2.5 pr-3 font-medium text-slate-900">
                      {bal.memberName}
                    </td>
                    <td className="py-2.5 px-3 text-right text-slate-700">
                      {formatCurrency(bal.totalPaid, currency)}
                    </td>
                    <td className="py-2.5 px-3 text-right text-slate-700">
                      {formatCurrency(bal.totalShare, currency)}
                    </td>
                    <td className="py-2.5 pl-3 text-right">
                      {bal.netBalance > 0.005 ? (
                        <Badge variant="success">
                          +{formatCurrency(bal.netBalance, currency)}
                        </Badge>
                      ) : bal.netBalance < -0.005 ? (
                        <Badge variant="danger">
                          -{formatCurrency(Math.abs(bal.netBalance), currency)}
                        </Badge>
                      ) : (
                        <Badge variant="default">Settled</Badge>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>

        <Card className="lg:col-span-5">
          <h3 className="text-base font-semibold text-slate-900 font-display mb-3">
            Settlement Plan
          </h3>
          {settlements.length === 0 ? (
            <div className="rounded-xl border border-dashed border-[#D8D4CA] bg-[#FAFAF8] p-6 text-center">
              <CheckCircle2 className="h-7 w-7 text-emerald-600 mx-auto mb-1.5" />
              <p className="text-sm font-medium text-slate-800">All balances settled</p>
              <p className="text-xs text-slate-500 mt-0.5">No pending group transfers.</p>
            </div>
          ) : (
            <div className="space-y-2.5">
              {settlements.map((s, idx) => (
                <div
                  key={`${s.fromMemberId}-${s.toMemberId}-${idx}`}
                  className="flex items-center justify-between gap-2 rounded-xl border border-[#ECE9E1] bg-[#FAFAF8] px-3.5 py-2.5 text-sm"
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="font-semibold text-rose-700 truncate">{s.fromName}</span>
                    <ArrowRight className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                    <span className="font-semibold text-emerald-700 truncate">{s.toName}</span>
                  </div>
                  <span className="font-bold text-[#0F5C5C] shrink-0">
                    {formatCurrency(s.amount, currency)}
                  </span>
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>

      {/* Itinerary Overview + Poll Decisions */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <Card className="lg:col-span-7">
          <div className="flex items-center justify-between gap-2 mb-4">
            <div className="flex items-center gap-2">
              <CalendarDays className="h-4 w-4 text-[#0F5C5C]" />
              <h3 className="text-base font-semibold text-slate-900 font-display">
                Itinerary Overview
              </h3>
            </div>
            {itinerary && (
              <Badge variant={itinerary.status === 'confirmed' ? 'success' : 'warning'}>
                {itinerary.status === 'confirmed' ? 'Confirmed' : 'Draft'}
              </Badge>
            )}
          </div>

          {!itinerary || itinerary.days.length === 0 ? (
            <EmptyState
              icon={<CalendarDays className="h-5 w-5" />}
              title="No itinerary generated yet"
              description="Generate and confirm an AI itinerary in the Itinerary tab to include it in your trip summary."
            />
          ) : (
            <div className="space-y-3">
              {itinerary.days.map((day) => (
                <div
                  key={day.dayNumber}
                  className="rounded-xl border border-[#ECE9E1] bg-[#FAFAF8] p-3.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-sm font-semibold text-slate-900">
                      Day {day.dayNumber}: {day.theme}
                    </p>
                    <span className="text-xs text-slate-500">{day.date}</span>
                  </div>
                  <ul className="mt-2 space-y-1">
                    {day.activities.map((act) => (
                      <li
                        key={act.id}
                        className="flex items-center justify-between gap-2 text-xs text-slate-600"
                      >
                        <span className="truncate">
                          <strong className="text-slate-700">{act.time}</strong> — {act.title}
                        </span>
                        <span className="shrink-0 font-medium text-slate-700">
                          {formatCurrency(act.estimatedCost, currency)}
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          )}

          {/* Shortlisted Places & Hotels Quick Count */}
          <div className="mt-4 pt-3 border-t border-[#ECE9E1] flex flex-wrap items-center gap-4 text-xs text-slate-600">
            <span className="inline-flex items-center gap-1.5">
              <Hotel className="h-3.5 w-3.5 text-[#0F5C5C]" />
              <strong>{savedHotels.length}</strong> shortlisted{' '}
              {savedHotels.length === 1 ? 'hotel' : 'hotels'}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <MapPin className="h-3.5 w-3.5 text-[#D97706]" />
              <strong>{savedPlaces.length}</strong> saved{' '}
              {savedPlaces.length === 1 ? 'place' : 'places'}
            </span>
          </div>
        </Card>

        <Card className="lg:col-span-5">
          <div className="flex items-center gap-2 mb-4">
            <Vote className="h-4 w-4 text-[#0F5C5C]" />
            <h3 className="text-base font-semibold text-slate-900 font-display">
              Poll Decisions Summary
            </h3>
          </div>

          {polls.length === 0 ? (
            <EmptyState
              icon={<Vote className="h-5 w-5" />}
              title="No polls created"
              description="Group voting results will appear here once polls are created."
            />
          ) : (
            <div className="space-y-3">
              {polls.map((poll) => {
                const totalVotes = poll.options.reduce((s, o) => s + o.votes.length, 0);
                const sorted = [...poll.options].sort(
                  (a, b) => b.votes.length - a.votes.length
                );
                const winner = sorted[0];

                return (
                  <div
                    key={poll.id}
                    className="rounded-xl border border-[#ECE9E1] bg-[#FAFAF8] p-3.5 space-y-1.5"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <p className="text-sm font-semibold text-slate-900">{poll.title}</p>
                      <Badge variant={poll.status === 'open' ? 'success' : 'default'}>
                        {poll.status}
                      </Badge>
                    </div>
                    {winner && winner.votes.length > 0 ? (
                      <p className="text-xs text-slate-600 flex items-center gap-1.5">
                        <Crown className="h-3.5 w-3.5 text-amber-600 shrink-0" />
                        <span>
                          Leading: <strong className="text-slate-900">{winner.label}</strong> (
                          {winner.votes.length}/{totalVotes} votes)
                        </span>
                      </p>
                    ) : (
                      <p className="text-xs text-slate-400">No votes cast yet</p>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </Card>
      </div>
    </div>
  );
};
